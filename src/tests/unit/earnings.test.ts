import { describe, it, expect } from 'vitest';
import { amountInWords, invoiceAmounts, commissionFor, monthlyEarnings, raiseInvoice, setInvoiceStatus, invoiceTotals, monthKey } from '../../utils/earnings';
import { changeLenderStatus, reopenLender, validateTranche, nextTrancheNumber, ordinal, canReview, disbursementTotals } from '../../utils/disbursement';
import { parseAmount, currencyOf } from '../../utils/money';
import { CommissionRecord } from '../../types/earnings';
import { EducationLoanProfile } from '../../types';

const now = new Date('2026-10-15T10:00:00Z');
const partner = { id: 'p1', partnerCode: 'PC1', businessName: 'Acme' };
const rec = (id: string, at: string, amount: number): CommissionRecord => ({ id, partnerId: 'p1', partnerCode: 'PC1', leadId: 'L1', studentName: 'A', product: 'Education Loan', description: 'Tranche 1', baseAmount: 1000, currency: '$', commissionAmount: amount, approvedAt: at, approvedBy: 'Head User' });

describe('money', () => {
  it('parses amounts', () => {
    expect(parseAmount('$25,000')).toBe(25000);
    expect(parseAmount('₹18,50,000 / year')).toBe(1850000);
    expect(currencyOf('₹5')).toBe('₹');
  });
});

describe('earnings and invoices', () => {
  const records = [rec('a', '2026-09-10T00:00:00Z', 100), rec('b', '2026-09-20T00:00:00Z', 50), rec('c', '2026-10-02T00:00:00Z', 70)];

  it('groups earnings by approval month and only completed months can be invoiced', () => {
    const rows = monthlyEarnings(records, [], 'p1', now);
    expect(rows.map((r) => r.month)).toEqual(['2026-10', '2026-09']);
    expect(rows[1].total).toBe(150);
    expect(rows[0].canRaise).toBe(false);
    expect(rows[1].canRaise).toBe(true);
  });

  it('raises one invoice per month and allows a new one after rejection', () => {
    const first = raiseInvoice(records, [], partner, '2026-09', 'Partner', now);
    expect('invoice' in first).toBe(true);
    const invoice = (first as { invoice: any }).invoice;
    expect(invoice.amount).toBe(150);
    expect('error' in raiseInvoice(records, [invoice], partner, '2026-09', 'Partner', now)).toBe(true);
    const rejected = setInvoiceStatus([invoice], invoice.id, 'Rejected', 'Finance', 'Mismatch', now) as { invoices: any[] };
    const again = raiseInvoice(records, rejected.invoices, partner, '2026-09', 'Partner', now);
    expect('invoice' in again).toBe(true);
    expect((again as any).invoice.invoiceNo.endsWith('-02')).toBe(true);
  });

  it('refuses to invoice the current month', () => {
    expect('error' in raiseInvoice(records, [], partner, '2026-10', 'Partner', now)).toBe(true);
  });

  it('finance approves a Raised invoice, then marks it Paid', () => {
    const invoice = (raiseInvoice(records, [], partner, '2026-09', 'P', now) as any).invoice;
    expect('error' in setInvoiceStatus([invoice], invoice.id, 'Paid', 'Finance', undefined, now)).toBe(true);
    const approved = (setInvoiceStatus([invoice], invoice.id, 'Approved', 'Finance', undefined, now) as any).invoices;
    expect(invoiceTotals(approved).pendingPayment).toBe(150);
    const paid = (setInvoiceStatus(approved, invoice.id, 'Paid', 'Finance', undefined, now) as any).invoices;
    expect('error' in setInvoiceStatus(paid, invoice.id, 'Rejected', 'Finance')).toBe(true);
    expect(invoiceTotals(paid).paid).toBe(150);
  });
  it('adds 18% tax and writes the total in words', () => {
    expect(invoiceAmounts(12002)).toEqual({ subTotal: 12002, tax: 2160.36, total: 14162.36 });
    expect(amountInWords(14162.36, '₹')).toBe('Indian Rupee Fourteen Thousand One Hundred Sixty-Two and Thirty-Six Paise Only');
  });

  it('computes commission from percentage or flat terms', () => {
    expect(commissionFor({ commissions: [{ product: 'Education Loan', type: 'Percentage', value: 1.5 }] } as any, 'Education Loan', 20000)).toBe(300);
    expect(commissionFor({ commissions: [{ product: 'eSIM', type: 'Fixed', value: 120 }] } as any, 'eSIM', 0)).toBe(120);
    expect(commissionFor({ commissions: [] } as any, 'eSIM', 0)).toBe(0);
    expect(monthKey('2026-09-10T00:00:00Z')).toBe('2026-09');
  });
});

describe('lender statuses', () => {
  const base = { lendersAppliedTo: ['Credila', 'InCred', 'SBI'], lenderStatusMap: { Credila: 'Sanctioned', InCred: 'Logged In', SBI: 'Doc Pending' } } as unknown as EducationLoanProfile;

  it('shares status before sanction without closing anyone', () => {
    const next = changeLenderStatus(base, 'InCred', 'Sanctioned', 'RM');
    expect(next.lenderStatusMap?.Credila).toBe('Sanctioned');
    expect(next.lenderStatusMap?.SBI).toBe('Doc Pending');
  });

  it('PF Paid closes every other lender and logs each change', () => {
    const next = changeLenderStatus(base, 'Credila', 'PF Paid', 'RM');
    expect(next.lenderStatusMap).toMatchObject({ Credila: 'PF Paid', InCred: 'Closed', SBI: 'Closed' });
    expect(next.lenderTransitions?.filter((t) => t.to === 'Closed').length).toBe(2);
  });

  it('Rejected closes only that lender, survives another lender closing the rest, and reopens to its old status', () => {
    const rejected = changeLenderStatus(base, 'InCred', 'Rejected', 'RM');
    expect(rejected.lenderStatusMap).toMatchObject({ InCred: 'Rejected', Credila: base.lenderStatusMap?.Credila });
    const closedOthers = changeLenderStatus(rejected, 'Credila', 'PF Paid', 'RM');
    expect(closedOthers.lenderStatusMap?.InCred).toBe('Rejected');
    const reopened = reopenLender(closedOthers, 'InCred', 'Manager');
    expect(reopened.lenderStatusMap?.InCred).toBe(base.lenderStatusMap?.InCred ?? 'Doc Pending');
  });

  it('reopening restores the previous status and is logged', () => {
    const closed = changeLenderStatus(base, 'Credila', 'Disbursed', 'RM');
    const reopened = reopenLender(closed, 'InCred', 'Manager');
    expect(reopened.lenderStatusMap?.InCred).toBe('Logged In');
    expect(reopened.lenderTransitions?.at(-1)).toMatchObject({ from: 'Closed', to: 'Logged In', by: 'Manager' });
  });
});

describe('disbursement', () => {
  const tranche = (n: number, amount: string, status: any) => ({ id: `t${n}`, trancheNumber: n, description: '', amount, targetDate: '', status, beneficiary: '' });
  const profile = { sanctionedAmount: '$50,000', tranches: [tranche(1, '$25,000', 'Disbursed'), tranche(2, '$10,000', 'Pending Approval'), tranche(3, '$5,000', 'Rejected')] };

  it('totals count only approved as disbursed', () => {
    expect(disbursementTotals(profile as any)).toMatchObject({ sanctioned: 50000, disbursed: 25000, pending: 10000, remaining: 15000 });
  });

  it('blocks a tranche that would exceed the sanctioned amount', () => {
    expect(validateTranche(profile as any, 15000)).toBeNull();
    expect(validateTranche(profile as any, 15001)).not.toBeNull();
    expect(validateTranche(profile as any, 0)).not.toBeNull();
  });

  it('numbers tranches without reusing rejected numbers', () => {
    expect(nextTrancheNumber(profile.tranches as any)).toBe(4);
    expect([1, 2, 3, 4, 11, 21].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '21st']);
  });

  it('only a Manager other than the submitter, or the Head, can review', () => {
    expect(canReview({ name: 'Head User', role: 'head' }, 'Head User')).toBe(true);
    expect(canReview({ name: 'Manager Virendra', role: 'manager' }, 'Manager Virendra')).toBe(false);
    expect(canReview({ name: 'Manager Virendra', role: 'manager' }, 'RM')).toBe(true);
    expect(canReview({ name: 'RM', role: 'rm' }, 'X')).toBe(false);
  });
});
