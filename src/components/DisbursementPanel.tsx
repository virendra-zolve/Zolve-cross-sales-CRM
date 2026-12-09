import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Plus, XCircle } from 'lucide-react';
import { EducationLoanProfile, LenderName } from '../types';
import { Actor, disbursementTotals, nextTrancheNumber, ordinal } from '../utils/disbursement';
import { currencyOf, formatMoney } from '../utils/money';

const STATUS_TONE: Record<string, string> = {
  Disbursed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  'Sent Back': 'bg-violet-50 text-violet-700 border-violet-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-slate-100 text-slate-600 border-slate-200',
};

/** Totals for the whole loan: sanctioned, disbursed and waiting for a checker. */
export const DisbursementSummary: React.FC<{ profile: EducationLoanProfile }> = ({ profile }) => {
  const currency = currencyOf(profile.sanctionedAmount);
  const totals = useMemo(() => disbursementTotals(profile), [profile]);
  const percent = totals.sanctioned ? Math.min(100, Math.round((totals.disbursed / totals.sanctioned) * 100)) : 0;
  return (
    <div className="grid grid-cols-4 gap-3.5 max-[860px]:grid-cols-2">
      <Card label="Total sanctioned" value={formatMoney(totals.sanctioned, currency)} />
      <Card label="Total disbursed" value={formatMoney(totals.disbursed, currency)}>
        <div className="mt-2.5 h-[5px] overflow-hidden rounded-[3px] bg-[#E5E7EB]"><div className="h-full rounded-[3px] bg-[#059669] transition-[width] duration-300" style={{ width: `${percent}%` }} /></div>
      </Card>
      <Card label="Pending approval" value={formatMoney(totals.pending, currency)} />
      <Card label="Remaining" value={formatMoney(totals.remaining, currency)} />
    </div>
  );
};

interface LenderTranchesProps {
  profile: EducationLoanProfile;
  lender: LenderName;
  actor: Actor;
  /** Returns an error message, or undefined when the tranche was submitted. */
  onSubmitTranche: (input: { amount: number; lender: LenderName }) => string | undefined;
  /** RM resubmits a tranche a checker sent back. Returns an error message, if any. */
  onResubmit?: (trancheId: string) => string | undefined;
  /** Lets the lender row decide whether adding is allowed (only after the lender is Disbursed). */
  canAdd: boolean;
}

/** The tranches of one lender, shown directly under that lender's row, with the add form. */
export const LenderTranches: React.FC<LenderTranchesProps> = ({ profile, lender, onSubmitTranche, onResubmit, canAdd }) => {
  const currency = currencyOf(profile.sanctionedAmount);
  const remaining = disbursementTotals(profile).remaining;
  const tranches = profile.tranches.filter((t) => t.lender === lender).sort((a, b) => a.trancheNumber - b.trancheNumber);
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const message = onSubmitTranche({ amount: parseFloat(amount), lender });
    if (message) { setError(message); return; }
    setAmount(''); setError(''); setAdding(false);
  };

  const addRow = canAdd && (adding ? (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-[10px] border border-[#D3E1FD] bg-[#EFF4FF] px-3 py-2.5 text-[13px]">
      <b className="font-bold text-[#111827]">{ordinal(nextTrancheNumber(profile.tranches))} tranche</b>
      <input autoFocus type="number" min={0} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} placeholder={`Amount (${currency})`} className="w-[150px] rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-[7px] text-[13px]" />
      <button type="button" onClick={submit} className="rounded-[9px] bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white hover:bg-black">Submit for approval</button>
      <button type="button" onClick={() => { setAdding(false); setError(''); setAmount(''); }} className="rounded-[9px] border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-semibold transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]">Cancel</button>
      <span className="text-xs text-[#6B7280]">Remaining: {formatMoney(remaining, currency)}</span>
      {error && <span className="w-full text-xs font-semibold text-rose-600">{error}</span>}
    </div>
  ) : (
    <button type="button" onClick={() => setAdding(true)} className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border border-dashed border-[#CBD1DA] text-xs font-semibold text-[#6B7280] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB] ${tranches.length ? 'mt-2' : ''}`}>
      <Plus className="h-3.5 w-3.5" /> Add tranche
    </button>
  ));

  return (
    <div>
      {tranches.length > 0 && (
        <>
          <h6 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">Disbursement tranches</h6>
          <div className="rounded-[10px] border border-[#F0F2F5] bg-[#FAFBFD] px-3.5">
            {tranches.map((tranche) => (
              <div key={tranche.id} className="grid grid-cols-[48px_110px_150px_1fr_auto] items-center gap-3 border-b border-[#F0F2F5] py-2.5 text-[13px] last:border-b-0 max-[860px]:grid-cols-[40px_90px_1fr]">
                <b className="font-bold text-[#111827]">{ordinal(tranche.trancheNumber)}</b>
                <span className="font-mono font-bold text-[#111827]">{tranche.amount}</span>
                <span><span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[tranche.status]}`}>
                  {tranche.status === 'Pending Approval' ? <Clock className="h-3 w-3" /> : tranche.status === 'Disbursed' ? <CheckCircle2 className="h-3 w-3" /> : tranche.status === 'Rejected' ? <XCircle className="h-3 w-3" /> : null}{tranche.status}
                </span></span>
                <span className="truncate text-xs text-[#6B7280] max-[860px]:col-span-full">
                  {tranche.status === 'Rejected' && tranche.rejectionReason ? `Rejected by ${tranche.reviewedBy}: ${tranche.rejectionReason}`
                    : tranche.status === 'Sent Back' ? `Sent back by ${tranche.reviewedBy}: ${tranche.reviewNote || ''}`
                    : tranche.status === 'Disbursed' ? `Disbursed ${tranche.disbursedDate || (tranche.reviewedAt ? new Date(tranche.reviewedAt).toLocaleDateString() : '')}${tranche.reviewedBy ? ` · approved by ${tranche.reviewedBy}` : ''}`
                    : tranche.submittedBy ? `Submitted by ${tranche.submittedBy}${tranche.submittedAt ? ` · ${new Date(tranche.submittedAt).toLocaleDateString()}` : ''}` : ''}
                </span>
                <span className="justify-self-end max-[860px]:col-span-full max-[860px]:justify-self-start">
                  {tranche.status === 'Pending Approval' && <span className="text-[11px] text-slate-400">Awaiting approval</span>}
                  {tranche.status === 'Sent Back' && onResubmit && (
                    <button type="button" onClick={() => setError(onResubmit(tranche.id) || '')} className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800">Resubmit</button>
                  )}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      {!adding && error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}
      {addRow}
    </div>
  );
};

const Card: React.FC<{ label: string; value: string; children?: React.ReactNode }> = ({ label, value, children }) => (
  <div className="rounded-[14px] border border-[#E5E7EB] bg-white px-5 py-4">
    <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6B7280]">{label}</div>
    <div className="mt-1 text-[26px] font-bold tracking-tight text-[#111827]">{value}</div>
    {children}
  </div>
);
