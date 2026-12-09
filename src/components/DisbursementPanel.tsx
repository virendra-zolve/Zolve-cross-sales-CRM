import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Plus, XCircle } from 'lucide-react';
import { EducationLoanProfile, LenderName, LenderStageStatus } from '../types';
import { Actor, canReview, disbursementTotals, nextTrancheNumber, ordinal } from '../utils/disbursement';
import { currencyOf, formatMoney } from '../utils/money';

const SANCTIONED_OR_LATER: LenderStageStatus[] = ['Sanctioned', 'PF Paid', 'Disbursed'];
const STATUS_TONE: Record<string, string> = {
  Disbursed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-slate-100 text-slate-600 border-slate-200',
};

/** Totals for the whole loan: sanctioned, disbursed and waiting for a checker. */
export const DisbursementSummary: React.FC<{ profile: EducationLoanProfile }> = ({ profile }) => {
  const currency = currencyOf(profile.sanctionedAmount);
  const totals = useMemo(() => disbursementTotals(profile), [profile]);
  const lenders = profile.lendersAppliedTo || [];
  const statusMap = profile.lenderStatusMap || {};
  const applicationsSanctioned = lenders.filter((lender) => {
    const status = statusMap[lender] ?? 'Doc Pending';
    return SANCTIONED_OR_LATER.includes(status) || (status === 'Closed' && SANCTIONED_OR_LATER.includes(profile.lenderClosedFrom?.[lender] as LenderStageStatus));
  }).length;
  const percent = totals.sanctioned ? Math.min(100, Math.round((totals.disbursed / totals.sanctioned) * 100)) : 0;
  const pendingCount = profile.tranches.filter((t) => t.status === 'Pending Approval').length;
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Card label="Total sanctioned" value={formatMoney(totals.sanctioned, currency)} detail={`${applicationsSanctioned} application${applicationsSanctioned === 1 ? '' : 's'} sanctioned`} />
      <Card label="Total disbursed" value={formatMoney(totals.disbursed, currency)} detail={`${percent}% of sanctioned`}>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }} /></div>
      </Card>
      <Card label="Pending approval" value={formatMoney(totals.pending, currency)} detail={`${pendingCount} tranche${pendingCount === 1 ? '' : 's'} with a checker`} />
      <Card label="Remaining" value={formatMoney(totals.remaining, currency)} detail="Can still be disbursed" />
    </div>
  );
};

interface LenderTranchesProps {
  profile: EducationLoanProfile;
  lender: LenderName;
  actor: Actor;
  /** Returns an error message, or undefined when the tranche was submitted. */
  onSubmitTranche: (input: { amount: number; lender: LenderName }) => string | undefined;
  onReview: (trancheId: string, approve: boolean, reason?: string) => void;
  /** Lets the lender row decide whether adding is allowed (only after the lender is Disbursed). */
  canAdd: boolean;
}

/** The tranches of one lender, shown directly under that lender's row, with the add form. */
export const LenderTranches: React.FC<LenderTranchesProps> = ({ profile, lender, actor, onSubmitTranche, onReview, canAdd }) => {
  const currency = currencyOf(profile.sanctionedAmount);
  const remaining = disbursementTotals(profile).remaining;
  const tranches = profile.tranches.filter((t) => t.lender === lender).sort((a, b) => a.trancheNumber - b.trancheNumber);
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const submit = () => {
    const message = onSubmitTranche({ amount: parseFloat(amount), lender });
    if (message) { setError(message); return; }
    setAmount(''); setError(''); setAdding(false);
  };

  const addRow = canAdd && (adding ? (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#2563EB] bg-[#EFF4FF] px-3 py-2">
      <span className="text-xs font-bold text-slate-900">{ordinal(nextTrancheNumber(profile.tranches))} tranche</span>
      <input autoFocus type="number" min={0} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} placeholder={`Amount (${currency})`} className="w-40 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs" />
      <button type="button" onClick={submit} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800">Submit for approval</button>
      <button type="button" onClick={() => { setAdding(false); setError(''); setAmount(''); }} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">Cancel</button>
      <span className="text-[11px] text-slate-500">Remaining: {formatMoney(remaining, currency)}</span>
      {error && <span className="w-full text-xs font-semibold text-rose-600">{error}</span>}
    </div>
  ) : (
    <button type="button" onClick={() => setAdding(true)} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#CBD1DA] py-2 text-xs font-semibold text-[#6B7280] transition-all duration-150 hover:border-solid hover:border-[#2563EB] hover:bg-[#EFF4FF] hover:text-[#2563EB]">
      <Plus className="h-3.5 w-3.5" /> Add tranche
    </button>
  ));

  return (
    <div className="space-y-2">
      {tranches.length > 0 && (
        <div className="divide-y divide-[#E5E7EB] rounded-lg bg-[#F5F7FA] px-3">
          {tranches.map((tranche) => (
            <div key={tranche.id} className="grid grid-cols-[48px_110px_140px_1fr_auto] items-center gap-3 py-2 text-xs max-[860px]:grid-cols-[48px_1fr_auto]">
              <span className="font-bold text-slate-900">{ordinal(tranche.trancheNumber)}</span>
              <span className="font-mono font-bold text-slate-900">{tranche.amount}</span>
              <span><span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[tranche.status]}`}>
                {tranche.status === 'Pending Approval' ? <Clock className="h-3 w-3" /> : tranche.status === 'Disbursed' ? <CheckCircle2 className="h-3 w-3" /> : tranche.status === 'Rejected' ? <XCircle className="h-3 w-3" /> : null}{tranche.status}
              </span></span>
              <span className="truncate text-slate-500">
                {tranche.status === 'Rejected' && tranche.rejectionReason ? `Rejected by ${tranche.reviewedBy}: ${tranche.rejectionReason}`
                  : tranche.status === 'Disbursed' ? (tranche.disbursedDate || (tranche.reviewedAt ? new Date(tranche.reviewedAt).toLocaleDateString() : '')) + (tranche.reviewedBy ? ` · approved by ${tranche.reviewedBy}` : '')
                  : tranche.submittedBy ? `Submitted by ${tranche.submittedBy}${tranche.submittedAt ? ` · ${new Date(tranche.submittedAt).toLocaleDateString()}` : ''}` : tranche.targetDate}
              </span>
              <span className="justify-self-end">
                {tranche.status === 'Pending Approval' && (
                  canReview(actor, tranche.submittedBy) ? (
                    rejecting === tranche.id ? (
                      <span className="flex items-center gap-1">
                        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-xs" />
                        <button type="button" disabled={!reason.trim()} onClick={() => { onReview(tranche.id, false, reason.trim()); setRejecting(null); setReason(''); }} className="rounded bg-rose-600 px-2 py-1 font-semibold text-white disabled:bg-slate-300">Reject</button>
                      </span>
                    ) : (
                      <span className="flex gap-1.5">
                        <button type="button" onClick={() => onReview(tranche.id, true)} className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700">Approve</button>
                        <button type="button" onClick={() => setRejecting(tranche.id)} className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-50">Reject</button>
                      </span>
                    )
                  ) : <span className="text-[11px] text-slate-400">{actor.role === 'manager' ? 'Needs another Manager or the Head' : 'Awaiting checker'}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
      {addRow}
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
