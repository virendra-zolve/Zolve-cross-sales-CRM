import { describe, it, expect } from 'vitest';
import { applyDecision, collectApprovals, verifyApprovalOtp } from '../../utils/approvals';

const tranche = (over: any = {}) => ({ id: 't4', trancheNumber: 4, description: '', amount: '$10,000', targetDate: '', status: 'Pending Approval', beneficiary: 'Credila', lender: 'Credila', submittedBy: 'Vikas', submittedAt: '2026-10-01T10:00:00.000Z', ...over });
const lead = (over: any = {}): any => ({
  id: 'L1', studentName: 'Aarav Sharma', activities: [],
  loanProfile: { sanctionedAmount: '$40,000', disbursedAmount: '$30,000', loanStage: 'Partially Disbursed', tranches: [tranche({ id: 't1', trancheNumber: 1, amount: '$30,000', status: 'Disbursed', submittedBy: undefined }), tranche()] },
  productOpportunities: [
    { id: 'o1', product: 'Education Loan', status: 'In Progress' },
    { id: 'o2', product: 'eSIM', status: 'Completed / Sold', amount: '$45', saleApproval: { status: 'Pending', submittedBy: 'Virendra (You)', submittedAt: '2026-10-02T10:00:00.000Z' } },
  ],
  ...over,
});
const manager = { name: 'Manager Virendra', role: 'manager' as const };

describe('payment approvals', () => {
  it('lists sales and submitted tranches, newest first, skipping seeded history', () => {
    const list = collectApprovals([lead()]);
    expect(list.map((r) => r.reason)).toEqual(['eSIM sale', 'Disbursement · 4th tranche (Credila)']);
    expect(list.every((r) => r.status === 'Pending')).toBe(true);
  });
  it('approving a tranche disburses it, updates totals and marks the loan sold', () => {
    const request = collectApprovals([lead()]).find((r) => r.kind === 'tranche')!;
    const { lead: next, approvedTranche } = applyDecision(lead(), request, 'approve', manager);
    expect(approvedTranche?.status).toBe('Disbursed');
    expect(next.loanProfile.disbursedAmount).toBe('$40,000');
    expect(next.loanProfile.loanStage).toBe('Fully Disbursed');
    expect(next.productOpportunities[0].status).toBe('Completed / Sold');
  });
  it('review sends the request back with the note; reject keeps the reason', () => {
    const sale = collectApprovals([lead()]).find((r) => r.kind === 'sale')!;
    const sentBack = applyDecision(lead(), sale, 'review', manager, 'Attach the invoice').lead;
    expect(sentBack.productOpportunities[1].saleApproval).toMatchObject({ status: 'Sent Back', reviewNote: 'Attach the invoice', reviewedBy: 'Manager Virendra' });
    const tr = collectApprovals([lead()]).find((r) => r.kind === 'tranche')!;
    const rejected = applyDecision(lead(), tr, 'reject', manager, 'Wrong amount').lead;
    expect(rejected.loanProfile.tranches[1]).toMatchObject({ status: 'Rejected', rejectionReason: 'Wrong amount' });
    expect(collectApprovals([rejected]).find((r) => r.kind === 'tranche')?.status).toBe('Rejected');
  });
  it('ignores a decision on a request that is no longer pending', () => {
    const sale = collectApprovals([lead()]).find((r) => r.kind === 'sale')!;
    const once = applyDecision(lead(), sale, 'approve', manager).lead;
    const twice = applyDecision(once, sale, 'reject', manager, 'x');
    expect(twice.lead).toBe(once);
  });
  it('checks the demo OTP', () => {
    expect(verifyApprovalOtp('123456')).toBe(true);
    expect(verifyApprovalOtp('000000')).toBe(false);
  });
});
