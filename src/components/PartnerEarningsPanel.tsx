import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, FileText } from 'lucide-react';
import { Partner } from '../types';
import { CommissionRecord, Invoice } from '../types/earnings';
import { invoiceNumber, monthLabel, monthlyEarnings } from '../utils/earnings';
import { formatMoney } from '../utils/money';
import { InvoiceView, MenuItem } from './InvoiceDocument';

export const InvoiceStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const style = status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'Approved' ? 'bg-teal-50 text-teal-700 border-teal-200'
    : status === 'Raised' ? 'bg-blue-50 text-blue-700 border-blue-200'
    : status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style}`}>{status}</span>;
};

interface Props {
  partner: Partner;
  records: CommissionRecord[];
  invoices: Invoice[];
  /** Present only in the partner portal. Other views are read-only. */
  onRaiseInvoice?: (month: string) => string | undefined;
}

/** Month-wise earnings. A month opens as a full page of what was paid for, and from there the invoice. */
export const PartnerEarningsPanel: React.FC<Props> = ({ partner, records, invoices, onRaiseInvoice }) => {
  const rows = monthlyEarnings(records, invoices, partner.id);
  const [month, setMonth] = useState<string | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const totalEarned = rows.reduce((sum, row) => sum + row.total, 0);
  const currency = rows[0]?.currency || '$';
  const paid = rows.filter((r) => r.status === 'Paid').reduce((sum, r) => sum + r.total, 0);
  const row = rows.find((item) => item.month === month);

  if (row && month) {
    const invoice = row.invoice;
    const sequence = invoices.filter((i) => i.partnerId === partner.id && i.month === month).length + (invoice && invoice.status !== 'Rejected' ? 0 : 1);
    const lines = invoice && invoice.status !== 'Rejected' ? invoice.recordIds.map((id) => records.find((r) => r.id === id)).filter(Boolean) as CommissionRecord[] : row.records;
    const back = (
      <button type="button" onClick={() => { if (showInvoice) setShowInvoice(false); else { setMonth(null); setMessage(null); } }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> {showInvoice ? `Back to ${monthLabel(month)} earnings` : 'Back to earnings'}</button>
    );
    if (showInvoice) {
      return (
        <div className="space-y-4">
          {back}
          <div className="flex items-center gap-2 text-sm"><span className="font-bold text-slate-900">Invoice for {monthLabel(month)}</span><InvoiceStatusBadge status={row.status} /></div>
          {message && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{message}</p>}
          {invoice?.status === 'Rejected' && invoice.note && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">Rejected: {invoice.note}</p>}
          <InvoiceView
            invoiceNo={invoice && invoice.status !== 'Rejected' ? invoice.invoiceNo : invoiceNumber(partner.partnerCode, month, sequence)}
            invoiceDate={invoice && invoice.status !== 'Rejected' ? invoice.raisedAt : new Date().toISOString()}
            month={month} partner={partner} lines={lines} currency={row.currency}
            menu={onRaiseInvoice ? ([
              { label: 'Raise Invoice', onClick: () => setMessage(onRaiseInvoice(month) || null), disabled: !row.canRaise, hint: row.canRaise ? undefined : 'Not available' },
              { label: 'Dispute', onClick: () => undefined, disabled: true, hint: 'Coming soon' },
            ] as MenuItem[]) : undefined}
          />
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {back}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold text-slate-900">{monthLabel(month)} earnings</h2></div>
          <div className="flex items-center gap-3"><InvoiceStatusBadge status={row.status} /><button type="button" onClick={() => setShowInvoice(true)} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"><FileText className="h-3.5 w-3.5" /> View invoice</button></div>
        </div>
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600"><tr><th className="p-3">Student</th><th className="p-3">Product</th><th className="p-3">Event</th><th className="p-3 text-right">Base amount</th><th className="p-3 text-right">Commission</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {row.records.map((r) => <tr key={r.id}><td className="p-3 font-medium text-slate-800">{r.studentName}<span className="block font-mono text-[11px] text-slate-400">{r.leadId}</span></td><td className="p-3">{r.product}</td><td className="p-3">{r.description}</td><td className="p-3 text-right font-mono">{r.baseAmount ? formatMoney(r.baseAmount, r.currency) : '-'}</td><td className="p-3 text-right font-mono font-semibold">{formatMoney(r.commissionAmount, r.currency)}</td></tr>)}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50"><tr><td colSpan={4} className="p-3 text-right font-semibold">Total</td><td className="p-3 text-right font-mono font-bold">{formatMoney(row.total, row.currency)}</td></tr></tfoot>
          </table>
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">No approved earnings yet. Commission appears here once a disbursement or product sale is approved.</p>;
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[['Total earned', formatMoney(totalEarned, currency)], ['Paid', formatMoney(paid, currency)], ['Not yet paid', formatMoney(totalEarned - paid, currency)]].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[11px] font-medium text-slate-500">{label}</p><p className="mt-1 text-lg font-bold text-slate-900">{value}</p></div>
        ))}
      </div>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600"><tr><th className="p-3">Month</th><th className="p-3">Items</th><th className="p-3 text-right">Commission</th><th className="p-3">Invoice</th><th className="p-3" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.month} onClick={() => { setMonth(r.month); setShowInvoice(false); setMessage(null); }} className="cursor-pointer hover:bg-slate-50">
                <td className="p-3 font-semibold text-slate-800">{monthLabel(r.month)}</td>
                <td className="p-3">{r.records.length} {r.records.length === 1 ? 'item' : 'items'}</td>
                <td className="p-3 text-right font-mono font-bold text-slate-900">{formatMoney(r.total, r.currency)}</td>
                <td className="p-3"><InvoiceStatusBadge status={r.status} /></td>
                <td className="p-3 text-right text-slate-400"><ChevronRight className="inline h-4 w-4" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
