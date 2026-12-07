import { CommissionRecord, Invoice } from '../types/earnings';

// Demo earnings so the Earnings tab, the invoices and the Finance workspace are not empty.
// Months are relative to today so there is always a completed month to invoice.
const monthStart = (offset: number) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - offset, 10, 10, 0, 0));
};
const iso = (offset: number, day = 10) => { const d = monthStart(offset); d.setUTCDate(day); return d.toISOString(); };
const key = (offset: number) => monthStart(offset).toISOString().slice(0, 7);

const rec = (id: string, partnerId: string, partnerCode: string, leadId: string, student: string, product: string, description: string, base: number, commission: number, offset: number, by = 'Manager Virendra'): CommissionRecord => ({
  id, partnerId, partnerCode, leadId, studentName: student, product, description, baseAmount: base, currency: '$', commissionAmount: commission, approvedAt: iso(offset), approvedBy: by,
});

export const SEED_COMMISSION_RECORDS: CommissionRecord[] = [
  rec('cr_s1', 'partner_active_001', 'CP_IND_ST_001', 'L1001', 'Aarav Shah', 'Education Loan', 'Tranche 1', 25000, 300, 2),
  rec('cr_s2', 'partner_active_001', 'CP_IND_ST_001', 'L1002', 'Meera Kapoor', 'Education Loan', 'Tranche 1', 20000, 240, 2),
  rec('cr_s3', 'partner_active_001', 'CP_IND_ST_001', 'L1001', 'Aarav Shah', 'Education Loan', 'Tranche 2', 20000, 240, 1),
  rec('cr_s4', 'partner_active_001', 'CP_IND_ST_001', 'L1003', 'Rohan Iyer', 'Accommodation', 'Product sold', 0, 500, 1, 'Head User'),
  rec('cr_s5', 'partner_active_002', 'CP_IND_ST_002', 'L1004', 'Sara Khan', 'Bank Account', 'Product sold', 0, 300, 2),
  rec('cr_s6', 'partner_active_002', 'CP_IND_ST_002', 'L1005', 'Dev Patel', 'Credit Card', 'Product sold', 0, 750, 1),
  rec('cr_s7', 'partner_active_003', 'CP_IND_ST_003', 'L1006', 'Isha Menon', 'Insurance', 'Product sold', 1200, 96, 2),
  rec('cr_s8', 'partner_active_003', 'CP_IND_ST_003', 'L1007', 'Karan Joshi', 'Education Loan', 'Tranche 1', 30000, 450, 1),
];

export const SEED_INVOICES: Invoice[] = [
  { id: 'inv_s1', invoiceNo: `INV-CP_IND_ST_001-${key(2).replace('-', '')}-01`, partnerId: 'partner_active_001', partnerCode: 'CP_IND_ST_001', partnerName: 'Pune Overseas Advisors LLP', month: key(2), amount: 540, currency: '$', recordIds: ['cr_s1', 'cr_s2'], status: 'Paid', raisedAt: iso(1, 3), raisedBy: 'Sneha Kulkarni', statusUpdatedAt: iso(1, 20), statusUpdatedBy: 'Finance Team' },
  { id: 'inv_s2', invoiceNo: `INV-CP_IND_ST_002-${key(2).replace('-', '')}-01`, partnerId: 'partner_active_002', partnerCode: 'CP_IND_ST_002', partnerName: 'Hyderabad Fintech Partners', month: key(2), amount: 300, currency: '$', recordIds: ['cr_s5'], status: 'Raised', raisedAt: iso(1, 5), raisedBy: 'Lakshmi Reddy' },
  { id: 'inv_s3', invoiceNo: `INV-CP_IND_ST_003-${key(2).replace('-', '')}-01`, partnerId: 'partner_active_003', partnerCode: 'CP_IND_ST_003', partnerName: 'Chennai Study Links', month: key(2), amount: 96, currency: '$', recordIds: ['cr_s7'], status: 'Rejected', raisedAt: iso(1, 4), raisedBy: 'Divya Krishnan', statusUpdatedAt: iso(1, 12), statusUpdatedBy: 'Finance Team', note: 'Bank details mismatch. Please raise again.' },
];
