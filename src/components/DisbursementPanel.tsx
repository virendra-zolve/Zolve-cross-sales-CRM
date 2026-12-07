import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Plus, Send, XCircle } from 'lucide-react';
import { EducationLoanProfile, LenderName, LenderStageStatus } from '../types';
import { Actor, canReview, disbursementTotals, nextTrancheNumber, ordinal } from '../utils/disbursement';
import { currencyOf, formatMoney } from '../utils/money';

interface DisbursementPanelProps {
  profile: EducationLoanProfile;
  actor: Actor;
  /** Returns an error message, or undefined when the tranche was submitted. */
  onSubmitTranche: (input: { amount: number; lender: LenderName }) => string | undefined;
  onReview: (trancheId: string, approve: boolean, reason?: string) => void;
  startAdding?: boolean;
}

const SANCTIONED_OR_LATER: LenderStageStatus[] = ['Sanctioned', 'PF Paid', 'Disbursed'];
const STATUS_TONE: Record<string, string> = {
  Disbursed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const DisbursementPanel: React.FC<DisbursementPanelProps> = ({ profile, actor, onSubmitTranche, onReview, startAdding }) => {
  const currency = currencyOf(profile.sanctionedAmount);
  const totals = useMemo(() => disbursementTotals(profile), [profile]);
  const lenders = profile.lendersAppliedTo || [];
  const statusMap = profile.lenderStatusMap || {};
  const disbursedLenders = lenders.filter((lender) => statusMap[lender] === 'Disbursed');
  const applicationsSanctioned = lenders.filter((lender) => {
    const status = statusMap[lender] ?? 'Doc Pending';
    return SANCTIONED_OR_LATER.includes(status) || (status === 'Closed' && SANCTIONED_OR_LATER.includes(profile.lenderClosedFrom?.[lender] as LenderStageStatus));
  }).length;
  const number = nextTrancheNumber(profile.tranches);

  const [adding, setAdding] = useState(!!startAdding);
  const [amount, setAmount] = useState('');
  const [lender, setLender] = useState<LenderName | ''>('');
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const chosenLender = (lender || disbursedLenders[0] || '') as LenderName | '';
  const percent = totals.sanctioned ? Math.min(100, Math.round((totals.disbursed / totals.sanctioned) * 100)) : 0;

  const submit = () => {
    if (!chosenLender) { setError('Mark a lender as Disbursed first.'); return; }
    const message = onSubmitTranche({ amount: parseFloat(amount), lender: chosenLender });
    if (message) { setError(message); return; }
    setAmount(''); setError(''); setAdding(false);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card label="Total sanctioned" value={formatMoney(totals.sanctioned, currency)} detail={`${applicationsSanctioned} application${applicationsSanctioned === 1 ? '' : 's'} sanctioned`} />
        <Card label="Total disbursed" value={formatMoney(totals.disbursed, currency)} detail={`${percent}% of sanctioned`}>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }} /></div>
        </Card>
        <Card label="Pending approval" value={formatMoney(totals.pending, currency)} detail={`${profile.tranches.filter((t) => t.status === 'Pending Approval').length} tranche(s) with a checker`} />
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Lender status</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lenders.length === 0 && <span className="text-xs text-slate-400">No lenders yet</span>}
            {lenders.map((name) => {
              const status = statusMap[name] ?? 'Doc Pending';
              return <span key={name} className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${status === 'Closed' ? 'border-slate-200 bg-slate-100 text-slate-500' : status === 'Disbursed' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-blue-200 bg-blue-50 text-blue-700'}`}>{name}: {status}</span>;
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900"><Send className="h-4 w-4 text-[#2563EB]" /> Disbursement tranches</h3>
            <p className="mt-0.5 text-xs text-slate-500">The RM adds a tranche; a Manager or the Head approves it before it counts as disbursed.</p>
          </div>
          {!adding && (
            <button type="button" onClick={() => setAdding(true)} disabled={disbursedLenders.length === 0} title={disbursedLenders.length === 0 ? 'Mark a lender as Disbursed first' : undefined} className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-slate-300">
              <Plus className="h-3.5 w-3.5" /> Add tranche
            </button>
          )}
        </div>

        {adding && (
          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
            <p className="text-sm font-bold text-slate-900">{ordinal(number)} tranche</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
              <select value={chosenLender} onChange={(e) => setLender(e.target.value as LenderName)} className="rounded-lg border border-slate-200 bg-white p-2 text-xs">
                {disbursedLenders.length === 0 && <option value="">No lender marked Disbursed</option>}
                {disbursedLenders.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
              <input type="number" min={0} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} placeholder={`Tranche amount (${currency})`} className="rounded-lg border border-slate-200 bg-white p-2 text-xs" />
              <button type="button" onClick={submit} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">Submit for approval</button>
              <button type="button" onClick={() => { setAdding(false); setError(''); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">Cancel</button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">Remaining you can disburse: {formatMoney(totals.remaining, currency)}</p>
            {error && <p className="mt-1 text-xs font-semibold text-rose-600">{error}</p>}
          </div>
        )}

        <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-100 font-bold text-slate-700">
              <tr>
                <th className="p-3">Tranche</th><th className="p-3">Lender</th><th className="p-3 text-right">Amount</th>
                <th className="p-3">Status</th><th className="p-3">Submitted</th><th className="p-3">Reviewed</th><th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {[...profile.tranches].sort((a, b) => a.trancheNumber - b.trancheNumber).map((tranche) => (
                <tr key={tranche.id} className="hover:bg-slate-50">
                  <td className="p-3"><div className="font-bold text-slate-900">{ordinal(tranche.trancheNumber)}</div><div className="max-w-[220px] truncate text-[11px] text-slate-500">{tranche.description}</div></td>
                  <td className="p-3 text-slate-700">{tranche.lender || profile.lender}</td>
                  <td className="p-3 text-right font-mono font-bold text-slate-900">{tranche.amount}</td>
                  <td className="p-3"><span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[tranche.status]}`}>{tranche.status === 'Pending Approval' ? <Clock className="h-3 w-3" /> : tranche.status === 'Disbursed' ? <CheckCircle2 className="h-3 w-3" /> : tranche.status === 'Rejected' ? <XCircle className="h-3 w-3" /> : null}{tranche.status}</span></td>
                  <td className="p-3 text-slate-600">{tranche.submittedBy ? <>{tranche.submittedBy}<div className="text-[10px] text-slate-400">{tranche.submittedAt ? new Date(tranche.submittedAt).toLocaleDateString() : ''}</div></> : '—'}</td>
                  <td className="p-3 text-slate-600">{tranche.reviewedBy ? <>{tranche.reviewedBy}<div className="text-[10px] text-slate-400">{tranche.rejectionReason || (tranche.reviewedAt ? new Date(tranche.reviewedAt).toLocaleDateString() : '')}</div></> : tranche.disbursedDate || '—'}</td>
                  <td className="p-3 text-right">
                    {tranche.status === 'Pending Approval' && (
                      canReview(actor, tranche.submittedBy) ? (
                        rejecting === tranche.id ? (
                          <div className="flex items-center justify-end gap-1">
                            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" className="w-28 rounded border border-slate-200 px-2 py-1 text-xs" />
                            <button type="button" disabled={!reason.trim()} onClick={() => { onReview(tranche.id, false, reason.trim()); setRejecting(null); setReason(''); }} className="rounded bg-rose-600 px-2 py-1 font-semibold text-white disabled:bg-slate-300">Reject</button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-1.5">
                            <button type="button" onClick={() => onReview(tranche.id, true)} className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700">Approve</button>
                            <button type="button" onClick={() => setRejecting(tranche.id)} className="rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-50">Reject</button>
                          </div>
                        )
                      ) : <span className="text-[11px] text-slate-400">{actor.role === 'manager' ? 'Needs another Manager or the Head' : 'Awaiting checker'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const Card: React.FC<{ label: string; value: string; detail: string; children?: React.ReactNode }> = ({ label, value, detail, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
    <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
    <p className="mt-1 text-xs text-slate-500">{detail}</p>
    {children}
  </div>
);
