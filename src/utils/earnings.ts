import { Partner } from '../types';
import { CommissionRecord, Invoice, InvoiceStatus } from '../types/earnings';
import { formatMoney } from './money';

export const INVOICE_STATUSES: InvoiceStatus[] = ['Raised', 'Approved', 'Paid', 'Rejected'];

export const monthKey = (iso: string) => iso.slice(0, 7);
export const monthLabel = (key: string) => {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, 1)).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};
export const isCompletedMonth = (key: string, now = new Date()) => key < now.toISOString().slice(0, 7);

/** Commission for one approved event, from the partner's commission terms for that product. */
export function commissionFor(partner: Pick<Partner, 'commissions' | 'commissionSlabs'>, product: string, baseAmount: number): number {
  const slab = partner.commissionSlabs?.find((item) => item.product === product);
  const flat = partner.commissions?.find((item) => item.product === product);
  const type = slab ? slab.commissionType : flat?.type;
  const value = slab ? slab.slabs[0]?.value ?? 0 : flat?.value ?? 0;
  if (!type) return 0;
  const amount = type === 'Percentage' ? (baseAmount * value) / 100 : value;
  return Math.round(amount * 100) / 100;
}

export interface MonthlyEarnings {
  month: string;
  records: CommissionRecord[];
  total: number;
  currency: string;
  invoice?: Invoice;
  /** Not invoiced, or the status of the latest invoice for the month. */
  status: 'Not invoiced' | InvoiceStatus;
  canRaise: boolean;
}

/** The latest invoice for a partner month. */
export const invoiceForMonth = (invoices: Invoice[], partnerId: string, month: string) =>
  invoices.filter((invoice) => invoice.partnerId === partnerId && invoice.month === month).sort((a, b) => b.raisedAt.localeCompare(a.raisedAt))[0];

export function monthlyEarnings(records: CommissionRecord[], invoices: Invoice[], partnerId: string, now = new Date()): MonthlyEarnings[] {
  const mine = records.filter((record) => record.partnerId === partnerId);
  const months = Array.from(new Set(mine.map((record) => monthKey(record.approvedAt)))).sort().reverse();
  return months.map((month) => {
    const monthRecords = mine.filter((record) => monthKey(record.approvedAt) === month);
    const invoice = invoiceForMonth(invoices, partnerId, month);
    return {
      month,
      records: monthRecords,
      total: monthRecords.reduce((sum, record) => sum + record.commissionAmount, 0),
      currency: monthRecords[0]?.currency || '$',
      invoice,
      status: invoice ? invoice.status : 'Not invoiced',
      canRaise: isCompletedMonth(month, now) && (!invoice || invoice.status === 'Rejected'),
    };
  });
}

export const invoiceNumber = (partnerCode: string | undefined, month: string, sequence: number) =>
  `INV-${partnerCode}-${month.replace('-', '')}-${String(sequence).padStart(2, '0')}`;

export const IGST_RATE = 0.18;
/** Sub total is the commission; tax is added on top, as on the Zolve tax invoice format. */
export function invoiceAmounts(subTotal: number) {
  const tax = Math.round(subTotal * IGST_RATE * 100) / 100;
  return { subTotal, tax, total: Math.round((subTotal + tax) * 100) / 100 };
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const below1000 = (n: number): string => {
  const parts: string[] = [];
  if (n >= 100) { parts.push(`${ONES[Math.floor(n / 100)]} Hundred`); n %= 100; }
  if (n >= 20) { parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')); } else if (n > 0) parts.push(ONES[n]);
  return parts.join(' ');
};
const intWords = (n: number): string => {
  if (n === 0) return 'Zero';
  const groups: Array<[number, string]> = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']];
  const out: string[] = [];
  groups.forEach(([size, label]) => { if (n >= size) { out.push(`${below1000(Math.floor(n / size))} ${label}`); n %= size; } });
  if (n > 0) out.push(below1000(n));
  return out.join(' ');
};
/** e.g. "Indian Rupee Fourteen Thousand One Hundred Sixty-Two and Thirty-Six Paise Only" */
export function amountInWords(amount: number, currency: string): string {
  const unit = currency === '₹' ? ['Indian Rupee', 'Paise'] : currency === '$' ? ['US Dollar', 'Cents'] : ['', 'Minor units'];
  const whole = Math.floor(amount);
  const minor = Math.round((amount - whole) * 100);
  return `${unit[0]} ${intWords(whole)}${minor ? ` and ${below1000(minor)} ${unit[1]}` : ''} Only`.trim();
}

let invoiceCounter = 0;
export function raiseInvoice(
  records: CommissionRecord[], invoices: Invoice[], partner: Pick<Partner, 'id' | 'partnerCode' | 'businessName'>,
  month: string, actor: string, now = new Date(),
): { invoice: Invoice } | { error: string } {
  if (!isCompletedMonth(month, now)) return { error: 'An invoice can be raised only after the month has ended.' };
  const existing = invoiceForMonth(invoices, partner.id, month);
  if (existing && existing.status !== 'Rejected') return { error: `An invoice for ${monthLabel(month)} has already been raised.` };
  const monthRecords = records.filter((record) => record.partnerId === partner.id && monthKey(record.approvedAt) === month);
  if (monthRecords.length === 0) return { error: `No approved earnings for ${monthLabel(month)}.` };
  const sequence = invoices.filter((invoice) => invoice.partnerId === partner.id && invoice.month === month).length + 1;
  invoiceCounter += 1;
  return {
    invoice: {
      id: `inv_${partner.id}_${month}_${sequence}_${invoiceCounter}`,
      invoiceNo: invoiceNumber(partner.partnerCode, month, sequence),
      partnerId: partner.id, partnerCode: partner.partnerCode, partnerName: partner.businessName,
      month,
      amount: Math.round(monthRecords.reduce((sum, record) => sum + record.commissionAmount, 0) * 100) / 100,
      currency: monthRecords[0].currency,
      recordIds: monthRecords.map((record) => record.id),
      status: 'Raised',
      raisedAt: now.toISOString(), raisedBy: actor,
    },
  };
}

/** Finance moves a Raised invoice to Approved or Rejected, and an Approved invoice to Paid. */
const NEXT_STATUSES: Record<InvoiceStatus, InvoiceStatus[]> = { Raised: ['Approved', 'Rejected'], Approved: ['Paid'], Paid: [], Rejected: [] };
export function setInvoiceStatus(invoices: Invoice[], invoiceId: string, status: Exclude<InvoiceStatus, 'Raised'>, actor: string, note?: string, now = new Date()): { invoices: Invoice[] } | { error: string } {
  const target = invoices.find((invoice) => invoice.id === invoiceId);
  if (!target) return { error: 'Invoice not found.' };
  if (!NEXT_STATUSES[target.status].includes(status)) return { error: `A ${target.status} invoice cannot be marked ${status}.` };
  return { invoices: invoices.map((invoice) => (invoice.id === invoiceId ? { ...invoice, status, note: note || invoice.note, statusUpdatedAt: now.toISOString(), statusUpdatedBy: actor } : invoice)) };
}

export function invoiceTotals(invoices: Invoice[]) {
  const sum = (status: InvoiceStatus) => invoices.filter((invoice) => invoice.status === status).reduce((total, invoice) => total + invoice.amount, 0);
  return {
    pendingPayment: sum('Raised') + sum('Approved'), paid: sum('Paid'),
    raisedCount: invoices.filter((invoice) => invoice.status === 'Raised').length,
    approvedCount: invoices.filter((invoice) => invoice.status === 'Approved').length,
    paidCount: invoices.filter((invoice) => invoice.status === 'Paid').length,
    rejectedCount: invoices.filter((invoice) => invoice.status === 'Rejected').length,
    currency: invoices[0]?.currency || '$',
  };
}

const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

/** Placeholder invoice layout (final format is decided later): one row per commission line. */
export function invoiceCsv(invoices: Invoice[], records: CommissionRecord[]): string {
  const rows = [['Invoice No', 'Partner', 'Partner Code', 'Month', 'Status', 'Student', 'Lead ID', 'Product', 'Event', 'Base Amount', 'Commission', 'Approved By', 'Approved On']];
  invoices.forEach((invoice) => {
    invoice.recordIds.map((id) => records.find((record) => record.id === id)).filter(Boolean).forEach((record) => {
      const r = record as CommissionRecord;
      rows.push([invoice.invoiceNo, invoice.partnerName, invoice.partnerCode, monthLabel(invoice.month), invoice.status, r.studentName, r.leadId, r.product, r.description, formatMoney(r.baseAmount, r.currency), formatMoney(r.commissionAmount, r.currency), r.approvedBy, r.approvedAt.slice(0, 10)]);
    });
  });
  return rows.map((row) => row.map(csvCell).join(',')).join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv') {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement('a');
  link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
  URL.revokeObjectURL(url);
}
