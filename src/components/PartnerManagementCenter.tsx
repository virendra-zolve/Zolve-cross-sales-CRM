import React, { useMemo, useState } from 'react';
import { Building2, ChevronRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { Partner } from '../types';
import { MetricCard } from './BdeWorkspace';
import { PartnerManagementPage } from './PartnerManagementPage';
import {
  PerformanceRow,
  calculateBdePerformance,
  calculateManagerPerformance,
  calculatePartnerDashboardMetrics,
} from '../utils/partnerDashboardMetrics';

export type PartnerCenterSection = 'dashboard' | 'my-partners';
export type PartnerCenterRole = 'rm' | 'manager' | 'head';

interface PartnerManagementCenterProps {
  role: PartnerCenterRole;
  partners: Partner[];
  activeSection?: PartnerCenterSection;
  onSectionChange?: (section: PartnerCenterSection) => void;
  currentUserId?: string;
  onSelectPartner?: (partner: Partner) => void;
  onEditPartner?: (partner: Partner) => void;
  onApprovePartner?: (partnerId: string) => void;
  onRejectPartner?: (partnerId: string, reason: string) => void;
  onOpenPartnerOnboarding?: () => void;
}

const ALL_NAV: Array<{ id: PartnerCenterSection; label: string; icon: React.ElementType }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'my-partners', label: 'My Partners', icon: Building2 },
];

const ROLE_LABEL: Record<PartnerCenterRole, string> = {
  rm: 'Relationship Manager',
  manager: 'Manager',
  head: 'Head',
};

export const PartnerManagementCenter: React.FC<PartnerManagementCenterProps> = ({
  role,
  partners,
  activeSection: controlledSection,
  onSectionChange,
  currentUserId = 'U1001',
  onSelectPartner,
  onEditPartner,
  onApprovePartner,
  onRejectPartner,
  onOpenPartnerOnboarding,
}) => {
  const [internalSection, setInternalSection] = useState<PartnerCenterSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState<string | null>(null);

  // My Partners is not available in the RM view (BDEs have it in their own workspace).
  const navigationItems = role === 'rm' ? ALL_NAV.filter((item) => item.id === 'dashboard') : ALL_NAV;
  const requested = controlledSection ?? internalSection;
  const activeSection: PartnerCenterSection = navigationItems.some((item) => item.id === requested) ? requested : 'dashboard';

  const metrics = useMemo(() => calculatePartnerDashboardMetrics(partners), [partners]);
  const managerRows = useMemo(() => calculateManagerPerformance(partners), [partners]);
  const bdeRows = useMemo(
    () => calculateBdePerformance(partners, role === 'head' ? selectedManagerId ?? undefined : undefined),
    [partners, role, selectedManagerId],
  );

  const selectSection = (section: PartnerCenterSection) => {
    setInternalSection(section);
    onSectionChange?.(section);
    setMobileNavOpen(false);
  };

  const activeLabel = navigationItems.find((item) => item.id === activeSection)?.label;
  const selectedManagerName = managerRows.find((row) => row.id === selectedManagerId)?.name;

  return (
    <div className="min-h-[calc(100vh-105px)] -mx-3 -my-4 flex bg-[#f8fafc]">
      <button
        type="button"
        aria-label="Open Partner Management navigation"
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
            <p className="text-lg font-bold tracking-tight text-slate-900">Partner Management</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Partner network</p>
          </div>
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="text-slate-400 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Partner Management navigation" className="space-y-1">
          {navigationItems.map(({ id, label, icon: Icon }) => (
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
        </nav>

        <div className="absolute bottom-5 left-4 right-4 rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Current workspace</p>
          <p className="mt-1 truncate text-xs font-semibold text-slate-800">{ROLE_LABEL[role]}</p>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>Partner Management</span><ChevronRight className="h-3.5 w-3.5" /><span className="text-slate-600">{activeLabel}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{activeLabel}</h1>
          </div>

          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <MetricCard label="APPROVED PARTNERS" value={metrics.approvedPartners} detail="Active partners" tone="emerald" />
                <MetricCard label="AWAITING APPROVAL" value={metrics.awaitingApproval} detail="Pending Manager or Head" tone="amber" />
                <MetricCard label="DRAFTS" value={metrics.drafts} detail="Not yet submitted" tone="blue" />
                <MetricCard label="TOTAL LEADS RECEIVED" value={metrics.totalLeadsReceived} detail="From all partners" tone="purple" />
                <MetricCard label="CONVERSION" value={`${metrics.conversionPercentage}%`} detail={`${metrics.totalConverted} converted`} tone="emerald" />
              </div>

              {role === 'head' && (
                <PerformanceTable
                  title="Manager Performance"
                  subtitle="Click a manager to see the BDEs reporting to them"
                  nameHeader="Manager Name"
                  rows={managerRows}
                  selectedId={selectedManagerId}
                  onSelect={(id) => setSelectedManagerId((current) => (current === id ? null : id))}
                />
              )}

              {role !== 'rm' && (
                <PerformanceTable
                  title="Team Performance"
                  subtitle={role === 'head' && selectedManagerName ? `BDEs under ${selectedManagerName}` : 'Approved partners only'}
                  nameHeader="BDE Name"
                  rows={bdeRows}
                  onClear={role === 'head' && selectedManagerId ? () => setSelectedManagerId(null) : undefined}
                />
              )}
            </div>
          )}

          {activeSection === 'my-partners' && (
            <PartnerManagementPage
              partners={partners}
              currentUserId={currentUserId}
              isHead={role === 'head'}
              onSelectPartner={onSelectPartner}
              onEditPartner={onEditPartner}
              onApprovePartner={onApprovePartner}
              onRejectPartner={onRejectPartner}
              onOpenPartnerOnboarding={onOpenPartnerOnboarding}
            />
          )}
        </div>
      </section>
    </div>
  );
};

interface PerformanceTableProps {
  title: string;
  subtitle: string;
  nameHeader: string;
  rows: PerformanceRow[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onClear?: () => void;
}

const PerformanceTable: React.FC<PerformanceTableProps> = ({ title, subtitle, nameHeader, rows, selectedId, onSelect, onClear }) => (
  <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
    <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
      <div>
        <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-600">{subtitle}</p>
      </div>
      {onClear && (
        <button type="button" onClick={onClear} className="text-xs font-semibold text-blue-600 hover:underline">Show all BDEs</button>
      )}
    </div>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200/70 bg-slate-50/50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th className="min-w-[200px] px-4 py-3">{nameHeader}</th>
            <th className="px-4 py-3 text-center">Total Partners</th>
            <th className="px-4 py-3 text-center">Leads Received</th>
            <th className="px-4 py-3 text-center">Conversion</th>
            <th className="px-4 py-3 text-center">Commission</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr><td colSpan={5} className="py-10 text-center text-slate-400">No data available</td></tr>
          ) : rows.map((row) => (
            <tr
              key={row.id}
              onClick={onSelect ? () => onSelect(row.id) : undefined}
              className={`transition-colors ${onSelect ? 'cursor-pointer hover:bg-slate-50/70' : ''} ${selectedId === row.id ? 'bg-blue-50/60' : ''}`}
            >
              <td className="px-4 py-3 text-sm font-medium text-slate-900">{row.name}</td>
              <td className="px-4 py-3 text-center font-semibold text-slate-900">{row.totalPartners}</td>
              <td className="px-4 py-3 text-center font-semibold text-slate-900">{row.leadsReceived}</td>
              <td className="px-4 py-3 text-center font-semibold text-slate-900">{row.conversionPercentage}%</td>
              <td className="px-4 py-3 text-center text-slate-400">—</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
