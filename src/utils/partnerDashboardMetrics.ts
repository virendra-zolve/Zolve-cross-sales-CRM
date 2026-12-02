// Pure calculators for the Partner Management dashboards (RM / Manager / Head).
// Cards and performance tables share these helpers so totals always reconcile.

import { Partner } from '../types';

export interface PartnerDashboardMetrics {
  approvedPartners: number;
  awaitingApproval: number;
  drafts: number;
  totalLeadsReceived: number;
  totalConverted: number;
  conversionPercentage: number;
}

export interface PerformanceRow {
  id: string;
  name: string;
  /** Approved (Active) partners only. */
  totalPartners: number;
  leadsReceived: number;
  converted: number;
  conversionPercentage: number;
  /** Placeholder until commission calculation is connected. */
  commission: null;
}

export interface ManagerPerformanceRow extends PerformanceRow {
  bdeCount: number;
}

const conversionOf = (converted: number, received: number) =>
  received > 0 ? Math.round((converted / received) * 100) : 0;

export function calculatePartnerDashboardMetrics(partners: Partner[]): PartnerDashboardMetrics {
  const totalLeadsReceived = partners.reduce((sum, p) => sum + (p.totalLeadsGenerated || 0), 0);
  const totalConverted = partners.reduce((sum, p) => sum + (p.leadsConverted || 0), 0);
  return {
    approvedPartners: partners.filter((p) => p.status === 'Active').length,
    awaitingApproval: partners.filter((p) => p.status === 'Pending Manager' || p.status === 'Pending Head').length,
    drafts: partners.filter((p) => p.status === 'Draft').length,
    totalLeadsReceived,
    totalConverted,
    conversionPercentage: conversionOf(totalConverted, totalLeadsReceived),
  };
}

function groupRows(partners: Partner[], keyOf: (p: Partner) => string, nameOf: (p: Partner) => string): PerformanceRow[] {
  const groups = new Map<string, { name: string; list: Partner[] }>();
  for (const partner of partners) {
    const key = keyOf(partner);
    if (!key) continue;
    const group = groups.get(key) ?? { name: nameOf(partner), list: [] };
    group.list.push(partner);
    groups.set(key, group);
  }
  return Array.from(groups.entries())
    .map(([id, { name, list }]) => {
      const leadsReceived = list.reduce((sum, p) => sum + (p.totalLeadsGenerated || 0), 0);
      const converted = list.reduce((sum, p) => sum + (p.leadsConverted || 0), 0);
      return {
        id,
        name,
        totalPartners: list.filter((p) => p.status === 'Active').length,
        leadsReceived,
        converted,
        conversionPercentage: conversionOf(converted, leadsReceived),
        commission: null,
      } as PerformanceRow;
    })
    .sort((a, b) => b.leadsReceived - a.leadsReceived || a.name.localeCompare(b.name));
}

/** One row per BDE. Optionally limited to a single manager's BDEs. */
export function calculateBdePerformance(partners: Partner[], managerId?: string): PerformanceRow[] {
  const scoped = managerId ? partners.filter((p) => p.managerId === managerId) : partners;
  return groupRows(scoped, (p) => p.bdeUserId, (p) => p.bdeName || p.bdeUserId);
}

/** One row per manager, with the number of BDEs reporting to them. */
export function calculateManagerPerformance(partners: Partner[]): ManagerPerformanceRow[] {
  return groupRows(partners, (p) => p.managerId, (p) => p.managerName || p.managerId).map((row) => ({
    ...row,
    bdeCount: new Set(partners.filter((p) => p.managerId === row.id).map((p) => p.bdeUserId)).size,
  }));
}
