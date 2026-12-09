import React, { useState, useMemo } from 'react';
import { Save, Phone, ChevronDown, CheckCircle2, XCircle, Clock, UserRound, MessageCircle } from 'lucide-react';
import { StudentLead, MasterProduct, ProductOpportunity, ProductOpportunityStatus, ActivityItem, QualificationStatus } from '../types';
import { Actor } from '../utils/disbursement';

type DisqualificationReason = 'Not Interested' | 'Invalid Number' | 'Wrong Lead' | 'Other';
const DISQUALIFICATION_REASONS: DisqualificationReason[] = ['Not Interested', 'Invalid Number', 'Wrong Lead', 'Other'];
const CURRENT_USER = 'Virendra';
import { CURRENT_RM } from '../utils/monetizationHelpers';
import { LeadProfileSection } from './sections/LeadProfileSection';
import { LeadAcademicSection } from './sections/LeadAcademicSection';
import { LeadFinancialSection } from './sections/LeadFinancialSection';
import { LeadDocumentsSection } from './sections/LeadDocumentsSection';
import { LeadProductsSection } from './sections/LeadProductsSection';

interface LeadDetailViewRefactoredProps {
  lead: StudentLead;
  onBack: () => void;
  onUpdateLead: (updatedLead: StudentLead) => void;
  onClaimLead?: (lead: StudentLead) => { success: boolean; error?: string };
  onOpenEducationLoan?: (lead: StudentLead) => void;
  onOpenZChat?: () => void;
  detailContext?: 'qualification' | 'monetization';
  readOnly?: boolean;
  /** Current user for maker-checker; defaults to the RM. */
  actor?: Actor;
  /** Called after a checker approves a sale so the partner's commission can be recorded. */
  onSaleApproved?: (lead: StudentLead, opportunity: ProductOpportunity, approvedBy: string) => void;
}

type MenuSection = 'profile' | 'academic' | 'financial' | 'documents' | 'activity' | 'products' | 'notes';

export const LeadDetailViewRefactored: React.FC<LeadDetailViewRefactoredProps> = ({
  lead,
  onBack,
  onUpdateLead,
  onClaimLead,
  onOpenEducationLoan,
  onOpenZChat,
  detailContext = 'qualification',
  readOnly = false,
  actor = { name: CURRENT_RM, role: 'rm' },
  onSaleApproved,
}) => {
  const [draftLead, setDraftLead] = useState<StudentLead>(JSON.parse(JSON.stringify(lead)));
  const [currentSection, setCurrentSection] = useState<MenuSection>('products');
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [isCallStatusModalOpen, setIsCallStatusModalOpen] = useState(false);
  const [selectedCallStatus, setSelectedCallStatus] = useState<string>(draftLead.callingStatus || 'Not Attempted');
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTime, setRescheduleTime] = useState<string>('');
  const [callNotes, setCallNotes] = useState<string>('');

  // Qualification banner state
  const [qualifyDecision, setQualifyDecision] = useState<'' | 'Qualified' | 'Not Qualified'>('');
  const [disqualifyReason, setDisqualifyReason] = useState<DisqualificationReason | ''>('');
  const [qualificationNotesDraft, setQualificationNotesDraft] = useState('');
  const [qualificationAction, setQualificationAction] = useState<'' | 'submit' | 'submit-and-claim'>('');
  const [isChangingQualification, setIsChangingQualification] = useState(false);

  const isPendingQualification =
    !readOnly && (draftLead.qualificationStatus === 'Pending' || isChangingQualification);

  const handleSubmitQualification = (action: 'submit' | 'submit-and-claim') => {
    if (!qualifyDecision) return;
    if (qualifyDecision === 'Not Qualified' && !disqualifyReason) return;
    if (action === 'submit-and-claim' && qualifyDecision !== 'Qualified') return;

    const now = new Date().toISOString();
    const shouldClaim = action === 'submit-and-claim';
    const descriptionParts: string[] = [
      `Marked as ${qualifyDecision}`,
      shouldClaim ? `Submitted and claimed by ${CURRENT_RM}` : 'Submitted to the next queue',
    ];
    if (qualifyDecision === 'Not Qualified' && disqualifyReason) {
      descriptionParts.push(`Reason: ${disqualifyReason}`);
    }
    if (qualificationNotesDraft.trim()) {
      descriptionParts.push(`Notes: ${qualificationNotesDraft.trim()}`);
    }

    const activity: ActivityItem = {
      id: `act_${Date.now()}`,
      timestamp: now,
      actor: `${CURRENT_USER} (RM)`,
      type: 'qualification',
      title: `Qualification submitted: ${qualifyDecision}`,
      description: descriptionParts.join(' • '),
    };

    const lifecycle = draftLead.acquireLifecycle ?? {
      portalState: 'Qualification Queue' as const,
      qualificationHistory: [],
      signup: { status: 'Not Started' as const },
      handoff: { status: 'Not Eligible' as const },
    };
    const updatedLead: StudentLead = {
      ...draftLead,
      acquireLifecycle: {
        ...lifecycle,
        portalState: qualifyDecision === 'Qualified' ? 'Signup Pending' : 'Acquire History',
        owner: shouldClaim ? CURRENT_RM : undefined,
        ownerAssignedAt: shouldClaim ? now : undefined,
        qualificationOwner: shouldClaim ? CURRENT_RM : undefined,
        qualificationOwnerAssignedAt: shouldClaim ? now : undefined,
      },
      claimStatus: shouldClaim ? 'Claimed' : 'Not Claimed',
      qualificationStatus: qualifyDecision as QualificationStatus,
      qualifiedBy: CURRENT_USER,
      qualificationCompletedAt: now,
      qualificationNotes: qualificationNotesDraft.trim() || draftLead.qualificationNotes,
      leadStatus:
        qualifyDecision === 'Not Qualified' ? 'Closed' : draftLead.leadStatus,
      closureReason:
        qualifyDecision === 'Not Qualified'
          ? (disqualifyReason === 'Invalid Number'
              ? 'Invalid Contact'
              : disqualifyReason === 'Wrong Lead'
              ? 'Wrong Number'
              : disqualifyReason === 'Not Interested'
              ? 'Not Interested'
              : 'Other')
          : draftLead.closureReason,
      lastActionAt: now,
      lastActionBy: CURRENT_USER,
      activities: [activity, ...draftLead.activities],
    };

    setDraftLead(updatedLead);
    onUpdateLead(updatedLead);
    setSaveSuccessMessage(
      shouldClaim
        ? 'Lead qualified, submitted, and claimed ✓'
        : `Lead ${qualifyDecision === 'Qualified' ? 'submitted to Signup Pending' : 'disqualified'} ✓`,
    );
    setTimeout(() => setSaveSuccessMessage(null), 2500);

    setQualifyDecision('');
    setQualificationAction('');
    setDisqualifyReason('');
    setQualificationNotesDraft('');
    setIsChangingQualification(false);
  };

  const isDirty = useMemo(() => {
    return JSON.stringify(draftLead) !== JSON.stringify(lead);
  }, [draftLead, lead]);

  const handleUpdateDraftField = <K extends keyof StudentLead>(field: K, value: StudentLead[K]) => {
    setDraftLead(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveChanges = () => {
    const changesList: string[] = [];
    
    // Track what changed
    if (draftLead.studentName !== lead.studentName) changesList.push(`Name: ${draftLead.studentName}`);
    if (draftLead.mobileNumber !== lead.mobileNumber) changesList.push(`Mobile: ${draftLead.mobileNumber}`);
    if (draftLead.email !== lead.email) changesList.push(`Email: ${draftLead.email}`);
    if (draftLead.journeyStage !== lead.journeyStage) changesList.push(`Journey Stage: ${draftLead.journeyStage}`);
    if (draftLead.fundingPlan !== lead.fundingPlan) changesList.push(`Funding: ${draftLead.fundingPlan}`);
    if (JSON.stringify(draftLead.universitiesOfInterest) !== JSON.stringify(lead.universitiesOfInterest)) {
      changesList.push(`Universities updated`);
    }

    const now = new Date().toISOString();
    const updatedLead: StudentLead = {
      ...draftLead,
      lastActionAt: now,
      lastActionBy: 'Virendra',
      activities: [
        {
          id: `act_${Date.now()}`,
          timestamp: now,
          actor: 'Virendra (Manager)',
          type: 'system',
          title: 'Lead Profile Updated',
          description: changesList.join(' • ') || 'Profile updated',
        },
        ...draftLead.activities,
      ],
    };

    onUpdateLead(updatedLead);
    setSaveSuccessMessage('Changes saved! ✓');
    setTimeout(() => setSaveSuccessMessage(null), 2500);
  };

  const handleDiscardChanges = () => {
    setDraftLead(JSON.parse(JSON.stringify(lead)));
    setSaveSuccessMessage(null);
  };

  const handleProductToggle = (product: MasterProduct, isActive: boolean) => {
    setDraftLead(prev => {
      const masterProducts = { ...prev.masterProducts, [product]: isActive };
      let productOpportunities = [...prev.productOpportunities];

      if (!isActive) {
        productOpportunities = productOpportunities.filter(p => p.product !== product);
      } else if (!productOpportunities.find(p => p.product === product)) {
        productOpportunities.push({
          id: `p_${Date.now()}`,
          product,
          status: 'Interested',
          createdAt: new Date().toISOString(),
          details: 'Opportunity initiated',
          amount: product === 'Education Loan' ? '$50,000' : undefined,
          partner: product === 'Education Loan' ? 'Avanse' : undefined,
        });
      }

      return { ...prev, masterProducts, productOpportunities };
    });
  };

  const handleProductStatusChange = (product: MasterProduct, newStatus: ProductOpportunityStatus) => {
    setDraftLead(prev => {
      const now = new Date().toISOString();
      const updatedOpps = prev.productOpportunities.map(opp => {
        if (opp.product !== product) return opp;
        const updated: ProductOpportunity = { ...opp, status: newStatus, completedSoldAt: newStatus === 'Completed / Sold' ? now : opp.completedSoldAt };
        // Marking a product sold is a maker action: a Manager or the Head has to approve it.
        if (newStatus === 'Completed / Sold' && product !== 'Education Loan' && opp.saleApproval?.status !== 'Approved') {
          updated.saleApproval = { status: 'Pending', submittedBy: actor.name, submittedAt: now };
        } else if (newStatus !== 'Completed / Sold' && opp.saleApproval?.status !== 'Approved') {
          delete updated.saleApproval;
        }
        return updated;
      });
      return { ...prev, productOpportunities: updatedOpps };
    });
  };
  // A checker's decision is saved straight away; it does not wait for the RM's Save.
  const handleReviewSale = (product: MasterProduct, approve: boolean, reason?: string) => {
    const now = new Date().toISOString();
    const base = (lead.productOpportunities.find(opp => opp.product === product)?.saleApproval ? lead : draftLead);
    const opportunity = base.productOpportunities.find(opp => opp.product === product);
    if (!opportunity?.saleApproval) return;
    const reviewed: ProductOpportunity = {
      ...opportunity,
      saleApproval: { ...opportunity.saleApproval, status: approve ? 'Approved' : 'Rejected', reviewedBy: actor.name, reviewedAt: now, rejectionReason: approve ? undefined : reason },
    };
    const updatedLead: StudentLead = {
      ...base,
      productOpportunities: base.productOpportunities.map(opp => (opp.product === product ? reviewed : opp)),
      lastActionAt: now,
      lastActionBy: actor.name,
      activities: [{
        id: `act_${Date.now()}`, timestamp: now, actor: actor.name, type: 'system',
        title: approve ? `${product} sale approved` : `${product} sale rejected`,
        description: `${product} marked sold by ${opportunity.saleApproval.submittedBy}; ${approve ? 'approved' : 'rejected'} by ${actor.name}.${reason ? ` Reason: ${reason}` : ''}`,
      }, ...base.activities],
    };
    setDraftLead(updatedLead);
    onUpdateLead(updatedLead);
    if (approve) onSaleApproved?.(updatedLead, reviewed, actor.name);
  };
  const activeProducts = draftLead.productOpportunities
    .filter((product) => draftLead.masterProducts?.[product.product])
    .map((product) => product.product);
  const displayIdentifier = detailContext === 'monetization'
    ? (draftLead.customerId && draftLead.customerId !== 'na' ? draftLead.customerId : `CUST-${draftLead.id}`)
    : draftLead.id;
  const identifierLabel = detailContext === 'monetization' ? 'User ID' : 'Lead ID';
  const isUnclaimed = draftLead.claimStatus !== 'Claimed' && !draftLead.acquireLifecycle?.owner;

  const menuItems = [
    { id: 'products' as MenuSection, label: 'Products' },
    { id: 'profile' as MenuSection, label: 'Study Plan' },
    { id: 'academic' as MenuSection, label: 'Academic' },
    { id: 'financial' as MenuSection, label: 'Financial' },
    { id: 'documents' as MenuSection, label: 'Documents' },
    { id: 'activity' as MenuSection, label: 'Activity' },
    { id: 'notes' as MenuSection, label: 'Notes' },
  ];

  return (
    <div className="space-y-4 text-slate-900">
      {/* Lead header card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <UserRound className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900">{draftLead.studentName}</h1>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {identifierLabel}: <span className="font-mono text-slate-700">{displayIdentifier}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                <span className="text-[11px] font-semibold uppercase text-slate-500">Lead Status</span>
                <select
                  value={draftLead.leadStatus}
                  disabled={readOnly}
                  onChange={(e) => handleUpdateDraftField('leadStatus', e.target.value as StudentLead['leadStatus'])}
                  className={`cursor-pointer bg-transparent text-xs font-semibold focus:outline-none ${
                    draftLead.leadStatus === 'Active'
                      ? 'text-emerald-700'
                      : draftLead.leadStatus === 'Closed'
                      ? 'text-rose-700'
                      : 'text-slate-700'
                  }`}
                >
                  <option value="Active">Active</option>
                  <option value="Closed">Closed</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              {onOpenZChat && (
                <button
                  type="button"
                  onClick={onOpenZChat}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <MessageCircle className="h-4 w-4" />
                  Open ZChat
                </button>
              )}
              {!readOnly && isUnclaimed && onClaimLead && (
                <button
                  type="button"
                  onClick={() => {
                    const result = onClaimLead(draftLead);
                    if (result.success) {
                      setDraftLead((previous) => ({
                        ...previous,
                        claimStatus: 'Claimed',
                        acquireLifecycle: previous.acquireLifecycle
                          ? { ...previous.acquireLifecycle, owner: CURRENT_RM }
                          : previous.acquireLifecycle,
                      }));
                    }
                  }}
                  className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Claim
                </button>
              )}
              {!readOnly && isDirty && (
                <div className="ml-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5">
                  <span className="text-xs font-semibold text-amber-800">⚠ Unsaved</span>
                  <button onClick={handleDiscardChanges} className="cursor-pointer text-xs font-medium text-slate-600 hover:underline">Discard</button>
                  <button onClick={handleSaveChanges} className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#2563EB] px-3 py-1 text-xs font-bold text-white hover:bg-[#1E40AF]">
                    <Save className="h-3.5 w-3.5" />
                    Save
                  </button>
                </div>
              )}
              {saveSuccessMessage && (
                <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{saveSuccessMessage}</span>
              )}
            </div>
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Email</p>
              <p className="mt-1 truncate text-slate-800">{draftLead.email || 'Not set'}</p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Phone</p>
              <p className="mt-1 font-mono text-slate-800">{draftLead.mobileCountryCode} {draftLead.mobileNumber}</p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Study plan</p>
              <p className="mt-1 text-slate-800">{draftLead.destinationCountry || 'Not set'} · {draftLead.intake || 'No intake'}</p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Active products</p>
              <p className="mt-1 text-slate-800">{activeProducts.length ? activeProducts.join(', ') : 'None'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Qualification Banner: full editor for Pending, compact pill once decided */}
      {detailContext === 'monetization' ? null : isPendingQualification ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              <Clock className="w-4 h-4" />
              <span>Yet to be Qualified — set the qualification status for this lead</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <label className="text-[11px] font-semibold text-slate-600">Status</label>
              <select
                value={qualifyDecision}
                onChange={(e) => {
                  const v = e.target.value as '' | 'Qualified' | 'Not Qualified';
                  setQualifyDecision(v);
                  setQualificationAction('');
                  if (v !== 'Not Qualified') setDisqualifyReason('');
                }}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:border-slate-400"
              >
                <option value="">Select…</option>
                <option value="Qualified">Qualified</option>
                <option value="Not Qualified">Not Qualified</option>
              </select>

              {qualifyDecision === 'Not Qualified' && (
                <>
                  <label className="text-[11px] font-semibold text-slate-600">Reason</label>
                  <select
                    value={disqualifyReason}
                    onChange={(e) => setDisqualifyReason(e.target.value as DisqualificationReason)}
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:border-slate-400"
                  >
                    <option value="">Select reason…</option>
                    {DISQUALIFICATION_REASONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </>
              )}

              <input
                type="text"
                value={qualificationNotesDraft}
                onChange={(e) => setQualificationNotesDraft(e.target.value)}
                placeholder="Notes (optional)"
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:border-slate-400 w-56"
              />

              <label className="text-[11px] font-semibold text-slate-600">Action</label>
              <select
                value={qualificationAction}
                onChange={(e) => {
                  const action = e.target.value as '' | 'submit' | 'submit-and-claim';
                  setQualificationAction(action);
                  if (action) handleSubmitQualification(action);
                }}
                disabled={!qualifyDecision || (qualifyDecision === 'Not Qualified' && !disqualifyReason)}
                className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-md bg-white focus:outline-none focus:border-slate-400 disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">Select action…</option>
                <option value="submit">Submit</option>
                <option value="submit-and-claim" disabled={qualifyDecision !== 'Qualified'}>
                  Submit and Claim
                </option>
              </select>

              {isChangingQualification && (
                <button
                  onClick={() => {
                    setIsChangingQualification(false);
                    setQualifyDecision('');
                    setQualificationAction('');
                    setDisqualifyReason('');
                    setQualificationNotesDraft('');
                  }}
                  className="text-xs text-slate-600 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold ${
                draftLead.qualificationStatus === 'Qualified'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : draftLead.qualificationStatus === 'Not Qualified'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {draftLead.qualificationStatus === 'Qualified' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : draftLead.qualificationStatus === 'Not Qualified' ? (
                <XCircle className="w-3.5 h-3.5" />
              ) : null}
              {draftLead.qualificationStatus}
            </span>
            {draftLead.qualifiedBy && (
              <span className="text-slate-600">
                by <span className="font-semibold text-slate-900">{draftLead.qualifiedBy}</span>
              </span>
            )}
            {draftLead.qualificationCompletedAt && (
              <span className="text-slate-500">
                {new Date(draftLead.qualificationCompletedAt).toLocaleString('en-US', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })}
              </span>
            )}
            {draftLead.qualificationStatus === 'Not Qualified' && draftLead.closureReason && (
              <span className="text-slate-600">
                Reason: <span className="font-semibold text-slate-900">{draftLead.closureReason}</span>
              </span>
            )}
            {!readOnly && (
              <button
                onClick={() => {
                  setIsChangingQualification(true);
                  setQualifyDecision('');
                  setQualificationAction('');
                  setDisqualifyReason('');
                  setQualificationNotesDraft('');
                }}
                className="ml-auto text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Change
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Layout - Horizontal Tabs + Content */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Horizontal Tab Bar */}
        <div className="bg-white border-b border-slate-200 px-2 overflow-x-auto">
          <div className="flex gap-0">
            {menuItems.map(item => (
              <button
                key={item.id}
                onClick={() => setCurrentSection(item.id)}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  currentSection === item.id
                    ? 'border-[#2563EB] text-[#2563EB]'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className={`p-5 ${readOnly ? 'pointer-events-none' : ''}`}>
          {currentSection === 'profile' && (
            <LeadProfileSection
              lead={draftLead}
              onUpdate={handleUpdateDraftField}
              isDirty={isDirty}
            />
          )}

          {currentSection === 'academic' && (
            <LeadAcademicSection
              lead={draftLead}
              onUpdate={handleUpdateDraftField}
              isDirty={isDirty}
            />
          )}

          {currentSection === 'financial' && (
            <LeadFinancialSection
              lead={draftLead}
              onUpdate={handleUpdateDraftField}
              isDirty={isDirty}
            />
          )}

          {currentSection === 'documents' && (
            <LeadDocumentsSection
              documents={[]}
              onUpload={(file, category) => console.log('Upload:', file.name, category)}
              onShare={(docId) => console.log('Share:', docId)}
              onDelete={(docId) => console.log('Delete:', docId)}
            />
          )}

          {currentSection === 'activity' && (
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Activity Timeline</h2>
              
              {draftLead.activities && draftLead.activities.length > 0 ? (
                <div className="space-y-3">
                  {draftLead.activities.map((activity, idx) => (
                    <div key={idx} className="flex gap-3 pb-3 border-b border-slate-100 last:border-0">
                      <div className="text-xs font-semibold text-slate-600 whitespace-nowrap pt-0.5">
                        {new Date(activity.timestamp).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-slate-900">{activity.title}</div>
                        {activity.description && (
                          <div className="text-xs text-slate-600 mt-1 break-words">{activity.description}</div>
                        )}
                        <div className="text-[11px] text-slate-500 mt-1.5">By {activity.actor}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-slate-400 text-sm">No activities yet</div>
                </div>
              )}
            </div>
          )}

          {currentSection === 'products' && (
            <LeadProductsSection
              lead={draftLead}
              onProductToggle={handleProductToggle}
              onProductStatusChange={handleProductStatusChange}
              onOpenEducationLoan={() => onOpenEducationLoan?.(draftLead)}
              actor={actor}
              onReviewSale={handleReviewSale}
            />
          )}

          {currentSection === 'notes' && (
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col h-96">
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex-shrink-0">Notes & Comments</h2>
              
              {/* Chat Messages Area */}
              <div className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-0 pr-2">
                {draftLead.notes.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                    No notes yet. Start adding notes below.
                  </div>
                ) : (
                  draftLead.notes.map((note, idx) => (
                    <div key={idx} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="text-blue-900 break-words text-sm">{note}</div>
                      <div className="text-blue-600 text-[10px] mt-2">Virendra • Just now</div>
                    </div>
                  ))
                )}
              </div>

              {/* Input Area */}
              <div className="flex gap-2 flex-shrink-0 border-t border-slate-200 pt-3">
                <textarea
                  placeholder="Add a note... (Enter to send, Shift+Enter for new line)"
                  className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-hidden focus:border-slate-400 resize-none"
                  rows={2}
                  onChange={(e) => {
                    const notes = e.currentTarget.value;
                    setDraftLead(prev => ({ ...prev, _newNote: notes }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      const newNote = (e.currentTarget.value || '').trim();
                      if (newNote) {
                        setDraftLead(prev => ({
                          ...prev,
                          notes: [newNote, ...prev.notes],
                          _newNote: ''
                        }));
                        e.currentTarget.value = '';
                      }
                    }
                  }}
                  value={(draftLead as any)._newNote || ''}
                />
                <button
                  onClick={() => {
                    const textarea = document.querySelector('[placeholder="Add a note..."]') as HTMLTextAreaElement;
                    const newNote = (textarea?.value || '').trim();
                    if (newNote) {
                      setDraftLead(prev => ({
                        ...prev,
                        notes: [newNote, ...prev.notes],
                        _newNote: ''
                      }));
                      if (textarea) textarea.value = '';
                    }
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] cursor-pointer flex-shrink-0 h-fit"
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Call Status Modal */}
      {isCallStatusModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Update Call Status</h2>

            <div className="space-y-4">
              {/* Call Status Dropdown */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-2">Call Status</label>
                <select
                  value={selectedCallStatus}
                  onChange={(e) => setSelectedCallStatus(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-emerald-500 focus:outline-none bg-white"
                >
                  <option value="Not Attempted">Not Attempted</option>
                  <option value="Connected">Connected</option>
                  <option value="RNR">RNR (Ring No Response)</option>
                  <option value="Switch Off">Switch Off</option>
                  <option value="Busy">Busy</option>
                  <option value="Callback Scheduled">Callback Scheduled</option>
                  <option value="Not Interested">Not Interested</option>
                  <option value="Invalid Number">Invalid Number</option>
                </select>
              </div>

              {/* Reschedule Date/Time - Only if Callback Scheduled */}
              {selectedCallStatus === 'Callback Scheduled' && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-2">Reschedule Date</label>
                    <input
                      type="date"
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-2">Reschedule Time</label>
                    <input
                      type="time"
                      value={rescheduleTime}
                      onChange={(e) => setRescheduleTime(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-2">Notes (optional)</label>
                <textarea
                  value={callNotes}
                  onChange={(e) => setCallNotes(e.target.value)}
                  placeholder="Add call notes here..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-emerald-500 focus:outline-none resize-none"
                  rows={3}
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-2 pt-4 border-t border-slate-200">
                <button
                  onClick={() => setIsCallStatusModalOpen(false)}
                  className="flex-1 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (selectedCallStatus === 'Callback Scheduled') {
                      if (!rescheduleDate || !rescheduleTime) {
                        alert('Please select both date and time for rescheduled call');
                        return;
                      }
                      const scheduledTime = new Date(`${rescheduleDate}T${rescheduleTime}`).toISOString();
                      const newActivity: ActivityItem = {
                        id: `act_${Date.now()}`,
                        timestamp: new Date().toISOString(),
                        actor: 'You',
                        type: 'system',
                        title: 'Call Status Updated',
                        description: `Status: ${selectedCallStatus}. Rescheduled for ${new Date(scheduledTime).toLocaleString()}${callNotes ? `. Notes: ${callNotes}` : ''}`,
                      };
                      setDraftLead(prev => ({
                        ...prev,
                        callingStatus: selectedCallStatus as any,
                        nextCallAt: scheduledTime,
                        lastActionAt: new Date().toISOString(),
                        lastActionBy: 'You',
                        notes: callNotes ? [callNotes, ...prev.notes] : prev.notes,
                        activities: [newActivity, ...prev.activities],
                      }));
                    } else {
                      const newActivity: ActivityItem = {
                        id: `act_${Date.now()}`,
                        timestamp: new Date().toISOString(),
                        actor: 'You',
                        type: 'system',
                        title: 'Call Status Updated',
                        description: `Status changed to: ${selectedCallStatus}${callNotes ? `. Notes: ${callNotes}` : ''}`,
                      };
                      setDraftLead(prev => ({
                        ...prev,
                        callingStatus: selectedCallStatus as any,
                        lastActionAt: new Date().toISOString(),
                        lastActionBy: 'You',
                        notes: callNotes ? [callNotes, ...prev.notes] : prev.notes,
                        activities: [newActivity, ...prev.activities],
                      }));
                    }
                    setRescheduleDate('');
                    setRescheduleTime('');
                    setCallNotes('');
                    setIsCallStatusModalOpen(false);
                  }}
                  className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
