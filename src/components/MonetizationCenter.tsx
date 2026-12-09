import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  BriefcaseBusiness,
  CreditCard,
  Inbox,
  Landmark,
  LayoutDashboard,
  Menu,
  MessageCircle,
  PackageOpen,
  Users,
  X,
} from 'lucide-react';
import { MasterProduct, StudentLead } from '../types';
import { LeadTable } from './LeadTable';
import { ZChatLayout } from './ZChatLayout';
import { RmDashboard } from './RmDashboard';
import { HeadDashboard } from './HeadDashboard';
import {
  CURRENT_RM,
  MONETIZATION_PRODUCTS,
  getAvailableLeads,
  getLeadClaimOwner,
  getOwnedLeads,
} from '../utils/monetizationHelpers';
import { isMonetizationEligible } from '../utils/acquireHelpers';
import { PaymentApprovals } from './PaymentApprovals';
import { ApprovalDecision, ApprovalRequest, collectApprovals } from '../utils/approvals';
import type { Actor } from '../utils/disbursement';

export type MonetizationSection = 'dashboard' | 'lead-pool' | 'my-leads' | 'zchat' | 'team-management' | 'partner-management' | 'payment-approvals' | MasterProduct;

interface MonetizationCenterProps {
  leads: StudentLead[];
  activeSection?: MonetizationSection;
  onSectionChange?: (section: MonetizationSection) => void;
  onSelectLead: (lead: StudentLead) => void;
  onClaimLead: (lead: StudentLead) => { success: boolean; error?: string };
  onReleaseLead: (lead: StudentLead) => { success: boolean; error?: string };
  onMarkSignup?: (lead: StudentLead) => void;
  onUpdateLead?: (lead: StudentLead) => void;
  onOpenEducationLoan?: (lead: StudentLead) => void;
  onOpenNewLead: () => void;
  onOpenBulkUpload: () => void;
  onViewAllLeads: (filter?: string) => void;
  onOpenTeamManagement?: () => void;
  onOpenPartnerManagement?: () => void;
  partners?: import('../types').Partner[];
  teamMembers?: import('../types').TeamMember[];
  roleLevel?: 'rm' | 'manager' | 'head';
  /** Checker (Manager / Head) for Payment Approvals. */
  actor?: Actor;
  onApprovalDecision?: (request: ApprovalRequest, decision: ApprovalDecision, note?: string) => void;
}

const primaryItems: Array<{ id: MonetizationSection; label: string; icon: React.ElementType }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'lead-pool', label: 'Lead Pool', icon: Inbox },
  { id: 'my-leads', label: 'My Leads', icon: BriefcaseBusiness },
  { id: 'zchat', label: 'ZChat', icon: MessageCircle },
];

const productIcons: Record<string, React.ElementType> = {
  'Education Loan': Landmark,
  'Credit Card': CreditCard,
};

const pageTitles: Record<string, string> = {
  dashboard: 'Dashboard',
  'lead-pool': 'Lead Pool',
  'my-leads': 'My Leads',
  zchat: 'ZChat',
  'payment-approvals': 'Payment Approvals',
  'Education Loan': 'Education Loan',
  'Credit Card': 'Credit Card',
};

export const MonetizationCenter: React.FC<MonetizationCenterProps> = ({
  leads,
  activeSection: controlledSection,
  onSectionChange,
  onSelectLead,
  onClaimLead,
  onReleaseLead,
  onMarkSignup,
  onUpdateLead,
  onOpenEducationLoan,
  onOpenNewLead,
  onOpenBulkUpload,
  onViewAllLeads,
  onOpenTeamManagement,
  onOpenPartnerManagement,
  partners = [],
  teamMembers = [],
  roleLevel = 'rm',
  actor,
  onApprovalDecision,
}) => {
  const [internalSection, setInternalSection] = useState<MonetizationSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestedSection = controlledSection ?? internalSection;
  const activeSection: MonetizationSection = (roleLevel !== 'rm' && requestedSection === 'zchat') || (roleLevel === 'rm' && requestedSection === 'payment-approvals') ? 'dashboard' : requestedSection;
  const pendingApprovals = useMemo(() => collectApprovals(leads).filter((r) => r.status === 'Pending').length, [leads]);
  const workspaceItems = primaryItems
    .filter(({ id }) => roleLevel === 'rm' ? id !== 'my-leads' : id !== 'zchat')
    .map((item) => item.id === 'zchat' && roleLevel === 'rm' ? { ...item, label: 'My Leads' } : item);
  const sectionTitle = activeSection === 'my-leads' && roleLevel !== 'rm'
    ? "My Team's Leads"
    : activeSection === 'zchat' && roleLevel === 'rm'
    ? 'My Leads'
    : pageTitles[activeSection];


  const availableLeads = useMemo(() => getAvailableLeads(leads), [leads]);
  const myLeads = useMemo(
    () => roleLevel === 'rm' ? getOwnedLeads(leads, CURRENT_RM) : leads.filter((lead) => Boolean(getLeadClaimOwner(lead))),
    [leads, roleLevel],
  );
  const productLeads = useMemo(
    () => getOwnedLeads(leads, CURRENT_RM, activeSection as MasterProduct),
    [activeSection, leads],
  );

  const selectSection = (section: MonetizationSection) => {
    setInternalSection(section);
    onSectionChange?.(section);
    setError(null);
    setMobileNavOpen(false);
  };

  const runAction = (action: { success: boolean; error?: string }, fallback: string) => {
    setError(action.success ? null : action.error || fallback);
  };

  return (
    <div className="min-h-[calc(100vh-105px)] -mx-3 -my-4 flex bg-[#f8fafc]">
      <button
        type="button"
        aria-label="Open Monetization Center navigation"
        onClick={() => setMobileNavOpen(true)}
        className="fixed bottom-5 left-5 z-30 rounded-full bg-slate-900 p-3 text-white shadow-lg lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white px-4 py-5 transition-transform lg:static lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">Monetization</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">RM workspace</p>
          </div>
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="text-slate-400 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Monetization Center navigation" className="space-y-6">
          <div>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
            <div className="space-y-1">
              {workspaceItems.map(({ id, label, icon: Icon }) => (
                <NavButton key={id} active={activeSection === id} icon={Icon} label={label} onClick={() => selectSection(id)} />
              ))}
              {roleLevel !== 'rm' && (
                <>
                  <NavButton active={activeSection === 'payment-approvals'} icon={BadgeCheck} label="Payment Approvals" badge={pendingApprovals || undefined} onClick={() => selectSection('payment-approvals')} />
                  <NavButton active={false} icon={Users} label="Team Management" onClick={() => onOpenTeamManagement?.()} />
                </>
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Products</p>
            <div className="space-y-1">
              {MONETIZATION_PRODUCTS.map((product) => {
                const Icon = productIcons[product] || PackageOpen;
                return <NavButton key={product} active={activeSection === product} icon={Icon} label={product} onClick={() => selectSection(product)} />;
              })}
            </div>
          </div>
        </nav>

        <div className="absolute bottom-5 left-4 right-4 rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">V</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">{CURRENT_RM}</p>
              <p className="text-[11px] text-slate-500">Relationship Manager</p>
            </div>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{sectionTitle}</h1>
          </div>

          {error && (
            <div role="alert" className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span>{error}</span><button type="button" onClick={() => setError(null)} className="font-semibold">Dismiss</button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            roleLevel === 'rm' ? (
              <RmDashboard
                leads={leads.filter(isMonetizationEligible)}
                onSelectLead={onSelectLead}
                onClaimLead={(lead) => runAction(onClaimLead(lead), 'This lead could not be claimed.')}
                onOpenNewLead={onOpenNewLead}
                onOpenBulkUpload={onOpenBulkUpload}
                onViewAllLeads={onViewAllLeads}
                showLeadTable={false}
              />
            ) : (
              <HeadDashboard
                leads={leads.filter(isMonetizationEligible)}
                partners={partners}
                teamMembers={teamMembers}
                onViewAllLeads={() => onViewAllLeads('all')}
                onViewTeamManagement={onOpenTeamManagement}
              />
            )
          )}
          {activeSection === 'payment-approvals' && actor && onApprovalDecision && (
            <PaymentApprovals leads={leads} actor={actor} onDecision={onApprovalDecision} onOpenLead={onSelectLead} />
          )}
          {activeSection === 'zchat' && (
            <ZChatLayout
              leads={leads}
              onSelectLead={onSelectLead}
              onReleaseLead={onReleaseLead}
              onMarkSignup={onMarkSignup}
              onUpdateLead={onUpdateLead}
              onOpenEducationLoan={onOpenEducationLoan}
            />
          )}
          {activeSection === 'lead-pool' && (
            <LeadTable
              leads={availableLeads}
              onSelectLead={onSelectLead}
              onClaimLead={(lead) => runAction(onClaimLead(lead), 'This lead could not be claimed.')}
              showClaimButton
              showClaimOwnership
            />
          )}
          {activeSection === 'my-leads' && (
            <LeadTable
              leads={myLeads}
              onSelectLead={onSelectLead}
              onReleaseLead={(lead) => runAction(onReleaseLead(lead), 'This lead could not be released.')}
              showReleaseButton
              showClaimOwnership
            />
          )}
          {MONETIZATION_PRODUCTS.includes(activeSection as MasterProduct) && (
            <LeadTable
              leads={productLeads}
              onSelectLead={onSelectLead}
              onReleaseLead={(lead) => runAction(onReleaseLead(lead), 'This lead could not be released.')}
              showReleaseButton
              showClaimOwnership
            />
          )}
        </div>
      </section>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; icon: React.ElementType; label: string; onClick: () => void; disabled?: boolean; badge?: number }> = ({ active, icon: Icon, label, onClick, disabled = false, badge }) => (
  <button type="button" disabled={disabled} onClick={onClick} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${disabled ? 'cursor-not-allowed text-slate-400 opacity-70' : active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
    <Icon className="h-4 w-4 shrink-0" />{label}{badge ? <span className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-white text-slate-900' : 'bg-amber-100 text-amber-800'}`}>{badge}</span> : null}
  </button>
);