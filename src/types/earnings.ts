// Partner earnings: commission records (created when a checker approves a disbursement or a product sale)
// and the monthly invoices partners raise from them.

export type InvoiceStatus = 'Raised' | 'Approved' | 'Paid' | 'Rejected';

export interface CommissionRecord {
  id: string;
  partnerId: string;
  partnerCode: string;
  leadId: string;
  studentName: string;
  product: string;
  /** What earned the commission, e.g. "Tranche 2" or "Product sold". */
  description: string;
  baseAmount: number;
  currency: string;
  commissionAmount: number;
  /** Approval time. Earnings are grouped by the month of approval, not the month of sale. */
  approvedAt: string;
  approvedBy: string;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  partnerId: string;
  partnerCode: string;
  partnerName: string;
  /** YYYY-MM of the commission approval month this invoice covers. */
  month: string;
  amount: number;
  currency: string;
  recordIds: string[];
  status: InvoiceStatus;
  raisedAt: string;
  raisedBy: string;
  statusUpdatedAt?: string;
  statusUpdatedBy?: string;
  note?: string;
}
