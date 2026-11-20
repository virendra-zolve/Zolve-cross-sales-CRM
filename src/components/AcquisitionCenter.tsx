import React, { useState } from 'react';
import {
  LayoutDashboard,
  ListChecks,
  Menu,
  MessageCircle,
  UserPlus,
  Users,
  Building2,
  UserRound,
  Clock,
  X,
} from 'lucide-react';
import { StudentLead, Partner } from '../types';
import { AcquisitionSection, QualificationDashboard } from './QualificationDashboard';
import { ZChatLayout } from './ZChatLayout';

interface AcquisitionCenterProps {
  leads: StudentLead[];
  onSelectLead: (lead: StudentLead) => void;
  activeSection?: AcquisitionSection;
  onSectionChange?: (section: AcquisitionSection) => void;
  qualificationOwner?: string;
  role?: 'rm' | 'manager' | 'head';
  partners?: Partner[];
  onClaimLead?: (lead: StudentLead) => { success: boolean; error?: string };
  onReleaseLead?: (lead: StudentLead) => { success: boolean; error?: string };
  onMarkSignup?: (lead: StudentLead) => void;
  onUpdateLead?: (lead: StudentLead) => void;
  onOpenEducationLoan?: (lead: StudentLead) => void;
  onOpenTeamManagement?: () => void;
  onOpenPartnerManagement?: () => void;
  showLegacyClaimedLeads?: boolean;
  onOpenNewLead: () => void;
}

const navigationItems: Array<{
  id: AcquisitionSection;
  label: string;
  icon: React.ElementType;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'qualification-queue', label: 'Qualification Queue', icon: ListChecks },
  { id: 'signup-pending', label: 'Pending Signup Queue', icon: Clock },
  { id: 'zchat', label: 'My Leads', icon: MessageCircle },
  { id: 'my-claimed-leads', label: 'My Claimed Leads', icon: UserRound },
];

export const AcquisitionCenter: React.FC<AcquisitionCenterProps> = ({
  leads,
  onSelectLead,
  activeSection: controlledSection,
  onSectionChange,
  qualificationOwner = 'Qualification Agent',
  role = 'rm',
  partners = [],
  onClaimLead,
  onReleaseLead,
  onMarkSignup,
  onUpdateLead,
  onOpenEducationLoan,
  onOpenTeamManagement,
  onOpenPartnerManagement,
  showLegacyClaimedLeads = false,
  onOpenNewLead,
}) => {
  const [internalSection, setInternalSection] = useState<AcquisitionSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const activeSection = controlledSection ?? internalSection;
  const visibleNavigationItems = navigationItems
    .filter((item) => {
      if (item.id === 'my-claimed-leads') return showLegacyClaimedLeads;
      if (item.id === 'zchat') return !showLegacyClaimedLeads;
      return true;
    })
    .map((item) => item.id === 'my-claimed-leads' && showLegacyClaimedLeads ? { ...item, label: "My Team's Leads" } : item);
  const renderedSection: AcquisitionSection = showLegacyClaimedLeads && activeSection === 'zchat'
    ? 'my-claimed-leads'
    : !showLegacyClaimedLeads && activeSection === 'my-claimed-leads'
    ? 'zchat'
    : activeSection;

  const selectSection = (section: AcquisitionSection) => {
    if (section === 'team-management') {
      onOpenTeamManagement?.();
      return;
    }
    if (section === 'partner-management') {
      onOpenPartnerManagement?.();
      return;
    }
    setInternalSection(section);
    onSectionChange?.(section);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-[calc(100vh-105px)] -mx-3 -my-4 flex bg-[#f8fafc]">
      <button
        type="button"
        aria-label="Open Qualification Center navigation"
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

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white px-4 py-5 transition-transform lg:static lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="mb-8 flex items-center justify-between px-2">
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">Qualification Center</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Qualification workspace</p>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="text-slate-400 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Qualification Center navigation" className="space-y-1">
          {visibleNavigationItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={activeSection === id ? 'page' : undefined}
              onClick={() => selectSection(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${activeSection === id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
          {role !== 'rm' && (
            <>
              <button type="button" onClick={() => selectSection('team-management')} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${activeSection === 'team-management' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                <Users className="h-4 w-4 shrink-0" />Team Management
              </button>
              <button type="button" onClick={() => selectSection('partner-management')} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${activeSection === 'partner-management' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                <Building2 className="h-4 w-4 shrink-0" />Partner Management
              </button>
            </>
          )}
        </nav>

        <button
          type="button"
          onClick={onOpenNewLead}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E40AF]"
        >
          <UserPlus className="h-4 w-4" />
          Add Lead
        </button>

        <div className="absolute bottom-5 left-4 right-4 rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Current workspace</p>
          <p className="mt-1 truncate text-xs font-semibold text-slate-800">Relationship Manager</p>
          <p className="text-[11px] text-slate-500">{qualificationOwner}</p>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {visibleNavigationItems.find((item) => item.id === renderedSection)?.label}
          </h1>
        </div>

        {renderedSection === 'team-management' ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Opening Team Management…</div>
        ) : renderedSection === 'partner-management' ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Opening Partner Management…</div>
        ) : renderedSection === 'zchat' ? (
          <ZChatLayout
            leads={leads}
            onSelectLead={onSelectLead}
            onReleaseLead={onReleaseLead || (() => ({ success: false, error: 'Release is unavailable.' }))}
            onMarkSignup={onMarkSignup}
            onUpdateLead={onUpdateLead}
            onOpenEducationLoan={onOpenEducationLoan}
          />
        ) : (
          <div className="mx-auto max-w-[1500px]">
            <QualificationDashboard
              leads={leads}
              onSelectLead={onSelectLead}
              activeSection={renderedSection}
              qualificationOwner={qualificationOwner}
              role={role}
              partners={partners}
              onClaimLead={onClaimLead}
              onReleaseLead={onReleaseLead}
              onMarkSignup={onMarkSignup}
              embedded
            />
          </div>
        )}
      </section>
    </div>
  );
};
