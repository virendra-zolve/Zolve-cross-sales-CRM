import React, { useState, useMemo } from 'react';
import { 
  ArrowLeft, 
  GraduationCap, 
  DollarSign, 
  Building, 
  UserCheck, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  FileText, 
  FileCheck, 
  Download, 
  Edit3, 
  Save, 
  Plus, 
  Check, 
  Calendar, 
  Send, 
  CreditCard,
  Shield,
  Mail,
  ChevronRight
} from 'lucide-react';
import { 
  StudentLead, 
  EducationLoanProfile, 
  LoanStage, 
  LoanTranche, 
  LoanDocument,
  LenderName,
  LenderStageStatus,
  ActivityItem,
} from '../types';
import { LenderStatusCards } from './LenderStatusCards';
import { ApplicationDetails, ApplicationDocuments, CoApplicants, defaultApplication, documentGroups } from './LoanApplicationForm';
import { LoanApplicationData } from '../types';
import { DisbursementSummary, LenderTranches } from './DisbursementPanel';
import { Actor, changeLenderStatus, reopenLender, validateTranche, nextTrancheNumber, ordinal } from '../utils/disbursement';
import { currencyOf, formatMoney } from '../utils/money';

interface EducationLoanDetailViewProps {
  lead: StudentLead;
  onBack: () => void;
  onUpdateLead: (updatedLead: StudentLead) => void;
  onInitiateCall?: (lead: StudentLead) => void;
  actor?: Actor;
  /** Called when a checker approves a tranche, so the partner system can record the commission. */
  onDisbursementApproved?: (lead: StudentLead, tranche: LoanTranche, approvedBy: string) => void;
}

const DEFAULT_ACTOR: Actor = { name: 'Virendra (You)', role: 'rm' };

const DEFAULT_DOCUMENTS: LoanDocument[] = [
  { id: 'doc-1', category: 'Student KYC', name: 'Student Passport (First & Last Page)', status: 'Verified', required: true },
  { id: 'doc-2', category: 'Student KYC', name: 'PAN Card & Aadhaar Card', status: 'Verified', required: true },
  { id: 'doc-3', category: 'Academic', name: 'Degree Certificate & All Sem Marksheets', status: 'Verified', required: true },
  { id: 'doc-4', category: 'Academic', name: 'English Test Scorecard (IELTS/TOEFL/GRE)', status: 'Verified', required: true },
  { id: 'doc-5', category: 'University & Visa', name: 'Official Admit Letter / I-20 Form', status: 'Verified', required: true },
  { id: 'doc-6', category: 'Financials / ITR', name: 'Co-Applicant 3 Years ITR with Computation', status: 'Verified', required: true },
  { id: 'doc-7', category: 'Financials / ITR', name: 'Co-Applicant 6 Months Bank Statement', status: 'Verified', required: true },
  { id: 'doc-8', category: 'Financials / ITR', name: 'Co-Applicant Last 3 Months Salary Slips', status: 'Submitted', required: false },
];

const DEFAULT_TRANCHES: LoanTranche[] = [
  {
    id: 'tr-1',
    trancheNumber: 1,
    description: 'Fall 2026 Tuition Fee (Direct to University)',
    amount: '$25,000',
    targetDate: '15/08/2026',
    status: 'Disbursed',
    disbursedDate: '20/08/2026',
    lender: 'Credila',
    beneficiary: 'Arizona State University Student Accounts',
  },
  {
    id: 'tr-2',
    trancheNumber: 2,
    description: 'Spring 2027 Tuition Fee (Semester 2)',
    amount: '$20,000',
    targetDate: '10/01/2027',
    status: 'Scheduled',
    lender: 'Credila',
    beneficiary: 'Arizona State University Student Accounts',
  },
  {
    id: 'tr-3',
    trancheNumber: 3,
    description: 'Living Expenses & Health Insurance',
    amount: '$5,000',
    targetDate: '25/08/2026',
    status: 'Disbursed',
    disbursedDate: '25/08/2026',
    lender: 'Credila',
    beneficiary: 'Student Zolve US Checking Account',
  },
];

const LOAN_STAGES: LoanStage[] = [
  'Draft / Ingestion',
  'Profile & KYC',
  'Credit Underwriting',
  'Sanctioned',
  'Agreement Executed',
  'Partially Disbursed',
  'Fully Disbursed',
];

/** The demo loan file used until a lead's loan profile has been saved. */
export function defaultLoanProfile(lead: StudentLead): EducationLoanProfile {
  const loanOpportunity = lead.productOpportunities.find(p => p.product === 'Education Loan');

  return {
    loanFileId: `LN-${lead.id}`,
    lender: loanOpportunity?.partner || 'Avanse Financial Services',
    lenderBranch: 'Mumbai Central Education Desk',
    lenderRmName: 'Kunal Deshmukh',
    lenderRmContact: '+91 98201 55432',
    loanType: 'Unsecured (No Collateral)',
    loanStage: lead.qualificationStatus === 'Qualified' ? 'Partially Disbursed' : 'Sanctioned',
    requestedAmount: '$55,000',
    sanctionedAmount: loanOpportunity?.amount || '$50,000',
    disbursedAmount: '$25,000',
    interestRate: '10.25% p.a.',
    interestType: 'Floating',
    tenureYears: 10,
    moratoriumPeriod: 'Course Duration (24 mos) + 6 mos grace',
    repaymentType: 'Simple Interest',
    processingFee: '1.0% + GST',
    marginMoney: '$5,000 (Self funded from savings)',

    // Co-Applicant
    coApplicantName: 'Rajesh Sharma',
    coApplicantRelation: 'Father',
    coApplicantIncomeAnnual: '₹18,50,000 / year',
    coApplicantCreditScore: 785,
    coApplicantOccupation: 'Salaried • Senior Manager at Tech Corp',

    // University Costs
    tuitionFee: '$42,000',
    livingExpenses: '$13,000',
    totalCostOfAttendance: '$55,000',

    documents: DEFAULT_DOCUMENTS,
    tranches: DEFAULT_TRANCHES,
    lendersAppliedTo: ['Credila', 'Avanse', 'Auxilo', 'ICICI'] as unknown as LenderName[],
    lenderStatusMap: { Credila: 'Disbursed', Avanse: 'Closed', Auxilo: 'Closed', ICICI: 'Closed' } as unknown as Partial<Record<LenderName, LenderStageStatus>>,
    lenderClosedFrom: { Avanse: 'Sanctioned', Auxilo: 'Logged In', ICICI: 'Doc Pending' } as unknown as EducationLoanProfile['lenderClosedFrom'],
    lenderTransitions: [],
    lenderContacts: { Credila: { rmName: 'Kunal Deshmukh', phone: '+91 98201 55432' } } as unknown as EducationLoanProfile['lenderContacts'],
    lenderNotes: [
      'Sanction letter approved by Avanse credit committee at 10.25% floating ROI.',
      'First tranche of $25,000 wire transferred directly to University fee portal.',
      'Living expense tranche ($5,000) credited to student Zolve US checking account.',
    ],
    sanctionLetterIssuedDate: '15/08/2026',
    expectedDisbursalDate: '20/08/2026',
  };
}

export const EducationLoanDetailView: React.FC<EducationLoanDetailViewProps> = ({
  lead,
  onBack,
  onUpdateLead,
  onInitiateCall,
  actor = DEFAULT_ACTOR,
  onDisbursementApproved,
}) => {
  // Existing loan opportunity or fallback
  const loanOpportunity = lead.productOpportunities.find(p => p.product === 'Education Loan');

  // Initialize loan profile state
  const initialProfile: EducationLoanProfile = useMemo(() => {
    const withApplication = (profile: EducationLoanProfile): EducationLoanProfile =>
      profile.application ? profile : { ...profile, application: defaultApplication(lead, profile) };
    if (lead.loanProfile) return withApplication(lead.loanProfile);
    return withApplication(defaultLoanProfile(lead));
  }, [lead, loanOpportunity]);

  // Draft state for staging edits before explicit save
  const [draftProfile, setDraftProfile] = useState<EducationLoanProfile>(() => JSON.parse(JSON.stringify(initialProfile)));
  const [newNoteText, setNewNoteText] = useState('');
  const [activeTab, setActiveTab] = useState<'lenders' | 'details' | 'notes' | 'documents' | 'coapplicant'>('lenders');
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Check if dirty
  const isDirty = useMemo(() => {
    return JSON.stringify(draftProfile) !== JSON.stringify(initialProfile);
  }, [draftProfile, initialProfile]);

  const handleFieldChange = <K extends keyof EducationLoanProfile>(field: K, value: EducationLoanProfile[K]) => {
    setDraftProfile(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDocumentStatusToggle = (docId: string) => {
    setDraftProfile(prev => ({
      ...prev,
      documents: prev.documents.map(d => {
        if (d.id === docId) {
          const nextStatus = d.status === 'Verified' ? 'Submitted' : d.status === 'Submitted' ? 'Pending' : 'Verified';
          return { ...d, status: nextStatus, verifiedAt: nextStatus === 'Verified' ? new Date().toLocaleDateString() : undefined };
        }
        return d;
      })
    }));
  };

  const handleAddLenderNote = () => {
    if (!newNoteText.trim()) return;
    setDraftProfile(prev => ({
      ...prev,
      lenderNotes: [newNoteText.trim(), ...(prev.lenderNotes || [])]
    }));
    setNewNoteText('');
  };

  const handleDiscardChanges = () => {
    setDraftProfile(JSON.parse(JSON.stringify(initialProfile)));
  };

  const handleSaveLoanProfile = () => {
    const now = new Date().toISOString();
    const updatedOpportunities = lead.productOpportunities.map(p => {
      if (p.product === 'Education Loan') {
        return {
          ...p,
          amount: draftProfile.sanctionedAmount || p.amount,
          partner: draftProfile.lender || p.partner,
          status: draftProfile.tranches.some(t => t.status === 'Disbursed')
            ? ('Completed / Sold' as const)
            : ('In Progress' as const),
          details: `Loan stage: ${draftProfile.loanStage}. Disbursed: ${draftProfile.disbursedAmount} of ${draftProfile.sanctionedAmount}.`,
        };
      }
      return p;
    });

    const newTransitions = (draftProfile.lenderTransitions || []).slice((initialProfile.lenderTransitions || []).length);
    const lenderActivities: ActivityItem[] = newTransitions.map((t, i) => ({
      id: `act_${Date.now()}_lt${i}`,
      timestamp: t.at,
      actor: t.by,
      type: 'system',
      title: `${t.lender}: ${t.from ?? 'New'} → ${t.to}`,
      description: t.reason,
    }));

    const updatedLead: StudentLead = {
      ...lead,
      loanProfile: draftProfile,
      productOpportunities: updatedOpportunities,
      lastActionAt: now,
      lastActionBy: actor.name,
      activities: [
        ...lenderActivities,
        {
          id: `act_${Date.now()}`,
          timestamp: now,
          actor: actor.name,
          type: 'system',
          title: 'Education Loan File Updated',
          description: `Loan File ${draftProfile.loanFileId} (${draftProfile.lender}): Stage updated to "${draftProfile.loanStage}", Sanction: ${draftProfile.sanctionedAmount}, Disbursed: ${draftProfile.disbursedAmount}.`,
        },
        ...lead.activities,
      ],
    };

    onUpdateLead(updatedLead);
    setSaveSuccessMessage('Education loan details committed successfully!');
    setTimeout(() => setSaveSuccessMessage(null), 2500);
  };

  const handleLenderStatus = (lender: LenderName, status: LenderStageStatus) =>
    setDraftProfile(prev => changeLenderStatus(prev, lender, status, actor.name));
  const handleLenderReopen = (lender: LenderName) =>
    setDraftProfile(prev => reopenLender(prev, lender, actor.name));
  const handleApplicationChange = (patch: Partial<LoanApplicationData>) =>
    setDraftProfile(prev => ({ ...prev, application: { ...(prev.application as LoanApplicationData), ...patch } }));
  const application = draftProfile.application as LoanApplicationData;
  const docKeys = documentGroups(application).flatMap(g => g.sections.flatMap(sec => sec.documents.map(doc => g.prefix + doc.key)));
  const docsVerified = docKeys.filter(key => application.uploaded_documents[key] === 'Verified').length;

  const handleLenderContact = (lender: LenderName, contact: { rmName?: string; phone?: string }) =>
    setDraftProfile(prev => ({ ...prev, lenderContacts: { ...(prev.lenderContacts || {}), [lender]: contact } }));
  const handlePfAmount = (lender: LenderName, amount: string) =>
    setDraftProfile(prev => ({ ...prev, lenderPfAmounts: { ...(prev.lenderPfAmounts || {}), [lender]: amount } }));

  // Tranche submit and review are committed straight away, not tied to the draft "Save" button.
  const commitTranches = (tranches: LoanTranche[], extra: Partial<EducationLoanProfile> = {}, opportunityDone = false, activity?: { title: string; description: string }) => {
    const now = new Date().toISOString();
    const nextProfile: EducationLoanProfile = { ...draftProfile, ...extra, tranches };
    const updatedLead: StudentLead = {
      ...lead,
      loanProfile: nextProfile,
      productOpportunities: opportunityDone
        ? lead.productOpportunities.map(p => p.product === 'Education Loan' ? { ...p, status: 'Completed / Sold' as const } : p)
        : lead.productOpportunities,
      lastActionAt: now,
      lastActionBy: actor.name,
      activities: activity
        ? [{ id: `act_${Date.now()}`, timestamp: now, actor: actor.name, type: 'system', title: activity.title, description: activity.description } as ActivityItem, ...lead.activities]
        : lead.activities,
    };
    setDraftProfile(nextProfile);
    onUpdateLead(updatedLead);
    return updatedLead;
  };

  const handleSubmitTranche = ({ amount, lender }: { amount: number; lender: LenderName }): string | undefined => {
    const error = validateTranche(draftProfile, amount);
    if (error) return error;
    const number = nextTrancheNumber(draftProfile.tranches);
    const now = new Date().toISOString();
    const formatted = formatMoney(amount, currencyOf(draftProfile.sanctionedAmount));
    const tranche: LoanTranche = {
      id: `tr-${Date.now()}`,
      trancheNumber: number,
      description: `Disbursed ${ordinal(number)} tranche, ${formatted}`,
      amount: formatted,
      targetDate: new Date(now).toLocaleDateString('en-GB'),
      status: 'Pending Approval',
      beneficiary: lender,
      lender,
      submittedBy: actor.name,
      submittedAt: now,
    };
    commitTranches([...draftProfile.tranches, tranche], {}, false, {
      title: `Disbursement submitted for approval`,
      description: `${lender}: ${ordinal(number)} tranche, ${formatted}, submitted by ${actor.name}.`,
    });
    return undefined;
  };

  // The RM resubmits a tranche a checker sent back; approval itself happens in Payment Approvals.
  const handleResubmitTranche = (trancheId: string): string | undefined => {
    const target = draftProfile.tranches.find(t => t.id === trancheId);
    if (!target || target.status !== 'Sent Back') return undefined;
    const others = { ...draftProfile, tranches: draftProfile.tranches.filter(t => t.id !== trancheId) };
    const error = validateTranche(others, parseFloat(target.amount.replace(/[^0-9.]/g, '')) || 0);
    if (error) return error;
    const now = new Date().toISOString();
    const tranches = draftProfile.tranches.map(t => t.id !== trancheId ? t : { ...t, status: 'Pending Approval' as const, submittedBy: actor.name, submittedAt: now, reviewedBy: undefined, reviewedAt: undefined, reviewNote: undefined });
    commitTranches(tranches, {}, false, { title: 'Disbursement resubmitted', description: `${ordinal(target.trancheNumber)} tranche, ${target.amount}, resubmitted for approval by ${actor.name}.` });
    return undefined;
  };

  const getStageColor = (stage: LoanStage) => {
    switch (stage) {
      case 'Fully Disbursed':
      case 'Partially Disbursed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Sanctioned':
      case 'Agreement Executed':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Credit Underwriting':
      case 'Profile & KYC':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div id="education-loan-detail-view" className="space-y-4 pb-12">
      {/* 1. Sticky Header Bar with Lead Back Button and Commit Controls */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 sticky top-16 z-30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            id="back-to-lead-btn"
            title={`Back to ${lead.studentName}`}
            aria-label={`Back to ${lead.studentName}`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
            <div className="w-7 h-7 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center font-bold">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-slate-900">
                  {draftProfile.loanFileId}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-sm font-bold text-slate-800">
                  {draftProfile.lender}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${getStageColor(draftProfile.loanStage)}`}>
                  {draftProfile.loanStage}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Student: <span className="font-semibold text-slate-800">{lead.studentName}</span> (ID: {lead.id}) • {lead.finalUniversity || lead.destinationCountry} • {lead.course}
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Save / Discard Controls */}
        <div className="flex items-center gap-2.5">
          {saveSuccessMessage && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg animate-in fade-in flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              {saveSuccessMessage}
            </span>
          )}


          {/* Quick Stage Selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <span className="text-slate-500 text-[11px] px-1 font-medium">Stage:</span>
            <select
              value={draftProfile.loanStage}
              onChange={e => handleFieldChange('loanStage', e.target.value as LoanStage)}
              className="bg-white border border-slate-200 rounded px-2 py-1 font-semibold text-slate-800 text-xs focus:outline-hidden"
            >
              {LOAN_STAGES.map(stg => (
                <option key={stg} value={stg}>{stg}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. Top Metric Cards Strip - REMOVED, fields now in form */}

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-[14px] border border-[#E5E7EB] bg-white p-[5px]">
        <button
          onClick={() => setActiveTab('lenders')}
          className={`whitespace-nowrap rounded-[9px] px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'lenders'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#6B7280] hover:bg-[#F5F7FA]'
          }`}
        >
          Lenders & Disbursement
        </button>
        <button
          onClick={() => setActiveTab('details')}
          className={`whitespace-nowrap rounded-[9px] px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'details'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#6B7280] hover:bg-[#F5F7FA]'
          }`}
        >
          Application Details
        </button>
        <button
          onClick={() => setActiveTab('notes')}
          className={`whitespace-nowrap rounded-[9px] px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'notes'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#6B7280] hover:bg-[#F5F7FA]'
          }`}
        >
          Lender Notes ({draftProfile.lenderNotes?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`whitespace-nowrap rounded-[9px] px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'documents'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#6B7280] hover:bg-[#F5F7FA]'
          }`}
        >
          Documents & KYC ({docsVerified}/{docKeys.length})
        </button>
        <button
          onClick={() => setActiveTab('coapplicant')}
          className={`whitespace-nowrap rounded-[9px] px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'coapplicant'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#6B7280] hover:bg-[#F5F7FA]'
          }`}
        >
          Co-Applicants ({application.has_coapplicant === 'no' ? 0 : application.coapplicants.length})
        </button>
      </div>

      {/* 4. Tab Contents */}

      {/* TAB 1: SELECTED LENDERS & DISBURSEMENT */}
      {activeTab === 'lenders' && (
        <div className="space-y-3">
          <DisbursementSummary profile={draftProfile} />
          <div>
            <LenderStatusCards
              lenders={(draftProfile.lendersAppliedTo || []) as LenderName[]}
              statusMap={draftProfile.lenderStatusMap || {}}
              pfAmounts={draftProfile.lenderPfAmounts || {}}
              transitions={draftProfile.lenderTransitions || []}
              contacts={draftProfile.lenderContacts || {}}
              onContactChange={handleLenderContact}
              onChangeStatus={handleLenderStatus}
              onPfAmountChange={handlePfAmount}
              onReopen={handleLenderReopen}
              onAddLender={lender => handleFieldChange('lendersAppliedTo', [...(draftProfile.lendersAppliedTo || []), lender])}
              renderDetail={(lender, status) => {
                const has = draftProfile.tranches.some(t => t.lender === lender);
                if (status !== 'Disbursed' && !has) return null;
                return <LenderTranches profile={draftProfile} lender={lender} actor={actor} canAdd={status === 'Disbursed'} onSubmitTranche={handleSubmitTranche} onResubmit={handleResubmitTranche} />;
              }}
            />
          </div>

        </div>
      )}

      {/* TAB: LENDER NOTES */}
      {activeTab === 'notes' && (
        <div className="max-w-3xl">
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <span>Lender Notes & Credit Updates</span>
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">
                  {draftProfile.lenderNotes?.length || 0} updates
                </span>
              </div>

              {/* Add Note Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={e => setNewNoteText(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleAddLenderNote();
                  }}
                  placeholder="Record lender status / disbursal note..."
                  className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-hidden"
                />
                <button
                  onClick={handleAddLenderNote}
                  disabled={!newNoteText.trim()}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-900 disabled:opacity-50 cursor-pointer"
                >
                  Add
                </button>
              </div>

              {/* Notes list */}
              <div className="space-y-2 pt-1 max-h-60 overflow-y-auto">
                {draftProfile.lenderNotes?.map((note, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200/70 text-xs text-slate-800 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>
                    <p className="flex-1 leading-relaxed">{note}</p>
                  </div>
                ))}
              </div>
            </div>
        </div>
      )}

      {/* TAB 2: APPLICATION DETAILS */}
      {activeTab === 'details' && (
        <ApplicationDetails
          app={application}
          onChange={handleApplicationChange}
          loanAmount={draftProfile.loanAmount}
          onLoanAmount={v => handleFieldChange('loanAmount', v)}
          universityNames={[...(lead.finalUniversity ? [lead.finalUniversity] : []), ...(lead.universitiesOfInterest || [])]}
          costs={
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4 space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">University Cost Breakdown (I-20 / CAS)</h3>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {lead.destinationCountry}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="text-[11px] text-slate-500 font-medium block">Admitted University</label>
                <input
                  type="text"
                  value={lead.finalUniversity || lead.universitiesOfInterest[0] || 'Arizona State University'}
                  disabled
                  className="w-full mt-1 p-2 bg-slate-100 border border-slate-200 rounded-lg font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-500 font-medium block">Tuition & Academic Fees</label>
                <input
                  type="text"
                  value={draftProfile.tuitionFee || '$42,000'}
                  onChange={e => handleFieldChange('tuitionFee', e.target.value)}
                  className="w-full mt-1 p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-800 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-500 font-medium block">Living & Housing Estimates</label>
                <input
                  type="text"
                  value={draftProfile.livingExpenses || '$13,000'}
                  onChange={e => handleFieldChange('livingExpenses', e.target.value)}
                  className="w-full mt-1 p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-800 focus:bg-white"
                />
              </div>

              <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block">Total Certified Cost of Attendance</span>
                  <span className="text-base font-extrabold text-slate-900 font-mono">
                    {draftProfile.totalCostOfAttendance || '$55,000'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Sanction Coverage</span>
                  <span className="text-sm font-bold text-emerald-700">91% Covered</span>
                </div>
              </div>
            </div>
          </div>
          }
        />
      )}

      {/* TAB 3: DOCUMENTS & KYC */}
      {activeTab === 'documents' && (
        <ApplicationDocuments app={application} onChange={handleApplicationChange} />
      )}

      {/* TAB: CO-APPLICANTS */}
      {activeTab === 'coapplicant' && (
        <CoApplicants app={application} onChange={handleApplicationChange} />
      )}
      <div role="status" aria-hidden={!isDirty} className={`fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3.5 rounded-[14px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-[13px] font-semibold text-[#92400E] shadow-[0_12px_32px_rgba(17,24,39,0.15)] transition-all duration-200 ${isDirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-5 opacity-0'}`}>
        <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#F59E0B]"></span>Unsaved loan edits</span>
        <button onClick={handleDiscardChanges} tabIndex={isDirty ? 0 : -1} className="font-medium text-[#6B7280] underline hover:text-[#111827] cursor-pointer">Discard</button>
        <button onClick={handleSaveLoanProfile} tabIndex={isDirty ? 0 : -1} id="save-loan-profile-btn" className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#2563EB] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer">
          <Save className="h-3.5 w-3.5" /> Save Loan Changes
        </button>
      </div>
    </div>
  );
};
