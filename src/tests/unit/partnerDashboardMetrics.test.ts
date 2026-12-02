import { describe, it, expect } from 'vitest';
import {
  calculatePartnerDashboardMetrics,
  calculateBdePerformance,
  calculateManagerPerformance,
} from '../../utils/partnerDashboardMetrics';
import { Partner } from '../../types';

const p = (o: Partial<Partner>): Partner => ({
  id: 'x', status: 'Active', bdeUserId: 'b1', bdeName: 'B1', managerId: 'm1', managerName: 'M1',
  totalLeadsGenerated: 0, leadsConverted: 0, ...o,
} as Partner);

const data = [
  p({ id: '1', totalLeadsGenerated: 10, leadsConverted: 4 }),
  p({ id: '2', bdeUserId: 'b2', bdeName: 'B2', totalLeadsGenerated: 10, leadsConverted: 1 }),
  p({ id: '3', status: 'Pending Head' }),
  p({ id: '4', status: 'Draft' }),
  p({ id: '5', managerId: 'm2', managerName: 'M2', bdeUserId: 'b3', bdeName: 'B3', totalLeadsGenerated: 5, leadsConverted: 5 }),
];

describe('partner dashboard metrics', () => {
  it('counts statuses and conversion', () => {
    const m = calculatePartnerDashboardMetrics(data);
    expect(m.approvedPartners).toBe(3);
    expect(m.awaitingApproval).toBe(1);
    expect(m.drafts).toBe(1);
    expect(m.totalLeadsReceived).toBe(25);
    expect(m.conversionPercentage).toBe(40);
  });
  it('returns 0% conversion with no leads', () => {
    expect(calculatePartnerDashboardMetrics([p({})]).conversionPercentage).toBe(0);
  });
  it('BDE rows sum to card totals and count approved partners only', () => {
    const rows = calculateBdePerformance(data);
    expect(rows.reduce((s, r) => s + r.leadsReceived, 0)).toBe(25);
    expect(rows.find((r) => r.id === 'b1')?.totalPartners).toBe(1);
  });
  it('manager rows roll up BDEs and can scope BDE rows by manager', () => {
    const managers = calculateManagerPerformance(data);
    expect(managers.find((r) => r.id === 'm1')?.bdeCount).toBe(2);
    expect(calculateBdePerformance(data, 'm2').map((r) => r.id)).toEqual(['b3']);
  });
});
