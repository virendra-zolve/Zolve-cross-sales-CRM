import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { Partner } from '../types';
import { CommissionRecord, Invoice, InvoiceStatus } from '../types/earnings';
import { downloadTextFile, invoiceCsv, invoiceTotals, monthLabel } from '../utils/earnings';
import { formatMoney } from '../utils/money';
import { InvoiceStatusBadge } from './PartnerEarningsPanel';
import { InvoiceView, MenuItem } from './InvoiceDocument';

interface Props {
  invoices: Invoice[];
  records: CommissionRecord[];
  partners: Partner[];
  financeName: string;
  onUpdateStatus: (invoiceId: string, status: Exclude<InvoiceStatus, 'Raised'>, note?: string) => string | undefined;
}

/** Finance view in Partner Management: invoices raised by partners, opened as a full page to approve, reject or download. */
export const FinanceWorkspace: React.FC<Props> = ({ invoices, records, partners, financeName, onUpdateStatus }) => {
  const [filter, setFilter] = useState<'All' | InvoiceStatus>('All');
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const totals = invoiceTotals(invoices);
  const shown = useMemo(() => invoices.filter((i) => filter === 'All' || i.status === filter).sort((a, b) => b.raisedAt.localeCompare(a.raisedAt)), [invoices, filter]);
  const open = invoices.find((i) => i.id === openId);
  const partner = open ? partners.find((p) => p.id === open.partnerId) : undefined;

  const update = (id: string, status: 'Approved' | 'Paid' | 'Rejected', n?: string) => {
    const err = onUpdateStatus(id, status, n);
    setError(err || null);
    if (!err) { setRejecting(false); setNote(''); }
  };

  if (open && partner) {
    const lines = open.recordIds.map((id) => records.find((r) => r.id === id)).filter(Boolean) as CommissionRecord[];
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => { setOpenId(null); setError(null); setRejecting(false); }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> Back to invoices</button>
        <div className="flex items-center gap-2"><h1 className="text-lg font-bold text-slate-900">{open.invoiceNo}</h1><InvoiceStatusBadge status={open.status} /><span className="text-xs text-slate-500">{open.partnerName} · {monthLabel(open.month)} · raised by {open.raisedBy}</span></div>
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        {open.note && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">Note: {open.note}</p>}
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600"><tr><th className="p-3">Student</th><th className="p-3">Lead</th><th className="p-3">Product</th><th className="p-3">Event</th><th className="p-3 text-right">Base amount</th><th className="p-3 text-right">Commission</th><th className="p-3">Approved by</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{lines.map((r) => <tr key={r.id}><td className="p-3">{r.studentName}</td><td className="p-3 font-mono">{r.leadId}</td><td className="p-3">{r.product}</td><td className="p-3">{r.description}</td><td className="p-3 text-right font-mono">{r.baseAmount ? formatMoney(r.baseAmount, r.currency) : '-'}</td><td className="p-3 text-right font-mono font-semibold">{formatMoney(r.commissionAmount, r.currency)}</td><td className="p-3">{r.approvedBy}</td></tr>)}</tbody>
          </table>
        </div>
        <InvoiceView
          invoiceNo={open.invoiceNo} invoiceDate={open.raisedAt} month={open.month} partner={partner} lines={lines} currency={open.currency}
          menu={
            open.status === 'Raised' ? ([
              { label: 'Approve', onClick: () => update(open.id, 'Approved') },
              { label: 'Reject', onClick: () => setRejecting(true), danger: true },
            ] as MenuItem[]) : open.status === 'Approved' ? ([{ label: 'Mark as paid', onClick: () => update(open.id, 'Paid') }] as MenuItem[]) : undefined
          }
          extra={rejecting && open.status === 'Raised' ? (
            <span className="flex items-center gap-1"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for rejecting" className="w-52 rounded-lg border border-slate-200 px-2 py-1.5 text-xs" /><button type="button" disabled={!note.trim()} onClick={() => update(open.id, 'Rejected', note.trim())} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Confirm reject</button><button type="button" onClick={() => setRejecting(false)} className="px-2 text-xs text-slate-500">Cancel</button></span>
          ) : undefined}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Finance</h1><p className="mt-1 text-sm text-slate-500">Partner invoices and payments. Signed in as {financeName}.</p></div>
        <button type="button" disabled={invoices.length === 0} onClick={() => downloadTextFile('partner-invoices.csv', invoiceCsv(invoices, records))} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"><Download className="h-4 w-4" /> Download all invoices</button>
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        {[['Pending payment', formatMoney(totals.pendingPayment, totals.currency)], ['Awaiting approval', String(totals.raisedCount)], ['Approved, to pay', String(totals.approvedCount)], ['Paid', `${totals.paidCount} · ${formatMoney(totals.paid, totals.currency)}`], ['Rejected', String(totals.rejectedCount)]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"><p className="text-xs font-medium text-slate-500">{l}</p><p className="mt-1 text-xl font-bold text-slate-900">{v}</p></div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 p-3">
          {(['All', 'Raised', 'Approved', 'Paid', 'Rejected'] as const).map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{f}</button>)}
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600"><tr><th className="p-3">Invoice</th><th className="p-3">Partner</th><th className="p-3">Month</th><th className="p-3 text-right">Amount</th><th className="p-3">Raised</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {shown.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-400">No invoices.</td></tr>}
            {shown.map((i) => (
              <tr key={i.id} onClick={() => setOpenId(i.id)} className="cursor-pointer hover:bg-slate-50">
                <td className="p-3 font-mono font-semibold text-blue-600">{i.invoiceNo}</td>
                <td className="p-3">{i.partnerName}<span className="block font-mono text-[11px] text-slate-400">{i.partnerCode}</span></td>
                <td className="p-3">{monthLabel(i.month)}</td>
                <td className="p-3 text-right font-mono font-bold">{formatMoney(i.amount, i.currency)}</td>
                <td className="p-3 text-slate-500">{i.raisedAt.slice(0, 10)}<span className="block text-[11px]">{i.raisedBy}</span></td>
                <td className="p-3"><InvoiceStatusBadge status={i.status} />{i.statusUpdatedBy && <span className="block text-[11px] text-slate-400">by {i.statusUpdatedBy}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
