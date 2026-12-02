import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  LayoutDashboard,
  Menu,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Partner, StudentLead } from '../types';
import { LeadTable } from './LeadTable';

export type BdeSection = 'dashboard' | 'my-leads' | 'my-partners';

interface BdeWorkspaceProps {
  leads: StudentLead[];
  partners: Partner[];
  bdeUserId: string;
  bdeName: string;
  activeSection?: BdeSection;
  onSectionChange?: (section: BdeSection) => void;
  onSelectLead: (lead: StudentLead) => void;
  onSelectPartner: (partner: Partner) => void;
  onOpenNewPartner: () => void;
}

const navigationItems: Array<{ id: BdeSection; label: string; icon: React.ElementType }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'my-leads', label: 'My Leads', icon: BriefcaseBusiness },
  { id: 'my-partners', label: 'My Partners', icon: Building2 },
];

export const toneClasses = {
  blue: 'bg-blue-100 text-blue-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  purple: 'bg-purple-100 text-purple-700',
  amber: 'bg-amber-100 text-amber-700',
};

export const BdeWorkspace: React.FC<BdeWorkspaceProps> = ({
  leads,
  partners,
  bdeUserId,
  bdeName,
  activeSection: controlledSection,
  onSectionChange,
  onSelectLead,
  onSelectPartner,
  onOpenNewPartner,
}) => {
  const [internalSection, setInternalSection] = useState<BdeSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const activeSection = controlledSection ?? internalSection;

  const myPartners = useMemo(
    () => partners.filter((partner) => partner.bdeUserId === bdeUserId),
    [bdeUserId, partners],
  );
  const myPartnerCodes = useMemo(() => new Set(myPartners.map((partner) => partner.partnerCode)), [myPartners]);
  const myLeads = useMemo(
    () => leads.filter((lead) => lead.partnerCode && myPartnerCodes.has(lead.partnerCode)),
    [leads, myPartnerCodes],
  );

  const partnerPerformance = useMemo(
    () => myPartners
      .map((partner, index) => {
        const partnerLeads = myLeads.filter((lead) => lead.partnerCode === partner.partnerCode);
        const converted = partner.leadsConverted || partnerLeads.filter((lead) => lead.qualificationStatus === 'Qualified').length;
        const received = partner.totalLeadsGenerated || partnerLeads.length;
        const conversion = received ? Math.round((converted / received) * 100) : 0;
        // Stable mock earnings until product-sale and commission data are connected.
        const earnings = 18000 + index * 7250 + converted * 1250;
        return { partner, received, converted, conversion, earnings };
      })
      .sort((a, b) => b.conversion - a.conversion || b.converted - a.converted),
    [myLeads, myPartners],
  );

  const metrics = {
    totalPartners: myPartners.filter((partner) => partner.status !== 'Draft').length,
    myDrafts: myPartners.filter((partner) => partner.status === 'Draft').length,
    totalLeadsReceived: myLeads.length,
    conversionPercentage: myLeads.length
      ? Math.round((myLeads.filter((lead) => lead.qualificationStatus === 'Qualified').length / myLeads.length) * 100)
      : 0,
    totalEarnings: partnerPerformance.reduce((sum, item) => sum + item.earnings, 0),
  };

  const selectSection = (section: BdeSection) => {
    setInternalSection(section);
    onSectionChange?.(section);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-[calc(100vh-105px)] -mx-3 -my-4 flex bg-[#f8fafc]">
      <button
        type="button"
        aria-label="Open BDE navigation"
        onClick={() => setMobileNavOpen(true)}
        className="fixed bottom-5 left-5 z-30 rounded-full bg-slate-900 p-3 text-white shadow-lg lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close BDE navigation overlay"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white px-4 py-5 transition-transform lg:static lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">BDE Workspace</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Partner growth</p>
          </div>
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="text-slate-400 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="BDE workspace navigation" className="space-y-1">
          {navigationItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => selectSection(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${activeSection === id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-5 left-4 right-4 rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">B</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">{bdeName}</p>
              <p className="text-[11px] text-slate-500">Business Development Executive</p>
            </div>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
                <span>BDE Workspace</span><ChevronRight className="h-3.5 w-3.5" /><span className="text-slate-600">{navigationItems.find((item) => item.id === activeSection)?.label}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{navigationItems.find((item) => item.id === activeSection)?.label}</h1>
              <p className="mt-1 text-sm text-slate-500">{sectionDescription(activeSection)}</p>
            </div>
            {activeSection === 'dashboard' && (
              <button onClick={onOpenNewPartner} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                <UserPlus className="h-4 w-4" /> Onboard New Partner
              </button>
            )}
          </div>

          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <MetricCard label="TOTAL PARTNERS" value={metrics.totalPartners} detail="Partners owned by you" tone="blue" />
                <MetricCard label="MY DRAFTS" value={metrics.myDrafts} detail="Drafts you created" tone="blue" />
                <MetricCard label="TOTAL LEADS RECEIVED" value={metrics.totalLeadsReceived} detail="Leads from your partners" tone="emerald" />
                <MetricCard label="LEADS CONVERSION %" value={`${metrics.conversionPercentage}%`} detail="Qualified leads received" tone="purple" />
                <MetricCard label="PARTNER EARNINGS" value={`₹${metrics.totalEarnings.toLocaleString()}`} detail="Mock earnings for now" tone="amber" />
              </div>

              <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">Top Performing Partners</h2>
                    <p className="mt-0.5 text-[11px] text-slate-600">Ranked by conversion percentage and converted leads</p>
                  </div>
                  <BarChart3 className="h-5 w-5 text-slate-400" />
                </div>
                <div className="divide-y divide-slate-100">
                  {partnerPerformance.slice(0, 5).map(({ partner, received, converted, conversion, earnings }, index) => (
                    <button key={partner.id} onClick={() => onSelectPartner(partner)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-slate-50">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{partner.businessName}</span>
                        <span className="text-xs text-slate-500">{received} leads · {converted} converted</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-bold text-emerald-700">{conversion}%</span>
                        <span className="text-[11px] text-slate-500">₹{earnings.toLocaleString()}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeSection === 'my-leads' && (
            <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <div className="mb-3 border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">My Leads</h2>
                <p className="mt-0.5 text-[11px] text-slate-600">View lead details and progress from your partner network. Editing is disabled for BDE.</p>
              </div>
              <LeadTable leads={myLeads} onSelectLead={onSelectLead} enableColumnFilter={false} showClaimOwnership />
            </section>
          )}

          {activeSection === 'my-partners' && (
            <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <div className="mb-3 border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">My Partners</h2>
                <p className="mt-0.5 text-[11px] text-slate-600">View partner details. Use Request Edit to ask for changes instead of editing directly.</p>
              </div>
              <LeadTable
                leads={[]}
                mode="partner"
                partners={myPartners}
                onSelectPartner={onSelectPartner}
                onSelectLead={() => undefined}
                enableColumnFilter={false}
              />
            </section>
          )}
        </div>
      </section>
    </div>
  );
};

export const MetricCard: React.FC<{ label: string; value: string | number; detail: string; tone: keyof typeof toneClasses }> = ({ label, value, detail, tone }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
    <div className={`mb-3 inline-block rounded-full px-2 py-1 text-xs font-bold ${toneClasses[tone]}`}>{label}</div>
    <div className="text-3xl font-bold text-slate-900">{value}</div>
    <p className="mt-2 text-xs text-slate-600">{detail}</p>
  </div>
);

const sectionDescription = (section: BdeSection) => {
  if (section === 'my-leads') return 'Review your partner-generated leads and their progress.';
  if (section === 'my-partners') return 'Review your partner network and request updates when needed.';
  return 'Track your partner network, lead flow, conversion, and mock earnings.';
};
