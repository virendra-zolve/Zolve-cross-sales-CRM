import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { StudentLead } from '../types';
import { Actor, canReview, ordinal } from '../utils/disbursement';
import { APPROVAL_DEMO_OTP, ApprovalDecision, ApprovalRequest, ApprovalStatus, collectApprovals, verifyApprovalOtp } from '../utils/approvals';

interface Props {
  leads: StudentLead[];
  actor: Actor;
  onDecision: (request: ApprovalRequest, decision: ApprovalDecision, note?: string) => void;
  onOpenLead: (lead: StudentLead) => void;
}

const STATUS_TONE: Record<ApprovalStatus, string> = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  'Sent Back': 'bg-violet-50 text-violet-700 border-violet-200',
};
const FILTERS: Array<ApprovalStatus | 'All'> = ['Pending', 'Approved', 'Rejected', 'Sent Back', 'All'];
const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

const Badge: React.FC<{ status: ApprovalStatus }> = ({ status }) => (
  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[status]}`}>{status === 'Pending' ? 'Pending approval' : status}</span>
);

const DECISION_LABEL: Record<ApprovalDecision, string> = { approve: 'Approve', reject: 'Reject', review: 'Send back for review' };

/** Asks for the reason (reject, review) and the OTP before the decision is applied. */
const DecisionModal: React.FC<{ decision: ApprovalDecision; request: ApprovalRequest; onCancel: () => void; onConfirm: (note?: string) => void }> = ({ decision, request, onCancel, onConfirm }) => {
  const [note, setNote] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const needsNote = decision !== 'approve';
  const confirm = () => {
    if (needsNote && !note.trim()) { setError(decision === 'reject' ? 'Add the reason for rejecting.' : 'Add what the RM should review.'); return; }
    if (!verifyApprovalOtp(otp)) { setError('Incorrect OTP. Try again.'); return; }
    onConfirm(needsNote ? note.trim() : undefined);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-[14px] bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">{DECISION_LABEL[decision]}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{request.reason} · {request.studentName}{request.amount ? ` · ${request.amount}` : ''}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onCancel} className="text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        {needsNote && (
          <label className="mt-4 block">
            <span className="mb-1 block text-[11px] font-medium text-slate-500">{decision === 'reject' ? 'Reason for rejecting' : 'What should the RM review?'}</span>
            <textarea value={note} onChange={(e) => { setNote(e.target.value); setError(''); }} rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none" />
          </label>
        )}
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"><ShieldCheck className="h-4 w-4 text-[#2563EB]" /> Verify with OTP</span>
            <button type="button" onClick={() => { setSent(true); setError(''); }} className="text-xs font-semibold text-[#2563EB] hover:underline">{sent ? 'Resend OTP' : 'Send OTP'}</button>
          </div>
          {sent && (
            <>
              <input autoFocus value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') confirm(); }} inputMode="numeric" placeholder="6-digit OTP" className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-center font-mono text-lg tracking-[0.4em] focus:border-[#2563EB] focus:outline-none" />
              <p className="mt-1.5 text-[11px] text-slate-400">OTP sent to your registered mobile. Demo code: {APPROVAL_DEMO_OTP}</p>
            </>
          )}
        </div>
        {error && <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
          <button type="button" disabled={!sent || otp.length !== 6} onClick={confirm} className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300 ${decision === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : decision === 'reject' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'}`}>Verify & {DECISION_LABEL[decision].toLowerCase()}</button>
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
  <div><p className="text-[11px] text-slate-400">{label}</p><p className="mt-0.5 text-sm font-medium text-slate-800">{value || '—'}</p></div>
);

/** Payment Approvals for checkers: queue of sales and tranches, a detail page per request, and OTP-verified decisions. */
export const PaymentApprovals: React.FC<Props> = ({ leads, actor, onDecision, onOpenLead }) => {
  const requests = useMemo(() => collectApprovals(leads), [leads]);
  const [filter, setFilter] = useState<ApprovalStatus | 'All'>('Pending');
  const [openId, setOpenId] = useState<string | null>(null);
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const counts = FILTERS.reduce<Record<string, number>>((acc, f) => ({ ...acc, [f]: f === 'All' ? requests.length : requests.filter((r) => r.status === f).length }), {});
  const shown = requests.filter((r) => filter === 'All' || r.status === filter);
  const open = requests.find((r) => r.id === openId);
  const lead = open ? leads.find((l) => l.id === open.leadId) : undefined;

  if (open && lead) {
    const allowed = open.status === 'Pending' && canReview(actor, open.submittedBy);
    const profile = lead.loanProfile;
    const tranche = profile?.tranches.find((t) => t.id === open.trancheId);
    const opportunity = lead.productOpportunities.find((p) => p.id === open.opportunityId);
    const lenderTranches = tranche ? (profile?.tranches || []).filter((t) => t.lender === tranche.lender).sort((a, b) => a.trancheNumber - b.trancheNumber) : [];
    return (
      <div className="space-y-4">
        <button type="button" aria-label="Back to approvals" onClick={() => { setOpenId(null); setDone(null); }} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /></button>

        <div className="flex flex-wrap items-start justify-between gap-3 rounded-[14px] border border-[#E5E7EB] bg-white p-5">
          <div>
            <div className="flex items-center gap-2"><h2 className="text-lg font-bold text-slate-900">{open.reason}</h2><Badge status={open.status} /></div>
            <p className="mt-1 text-sm text-slate-500">{open.product} · {open.studentName} · submitted by <b className="font-semibold text-slate-700">{open.submittedBy}</b> on {fmtDate(open.submittedAt)}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{open.amount || 'No amount'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {allowed ? (
              <>
                <button type="button" onClick={() => setDecision('review')} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Review</button>
                <button type="button" onClick={() => setDecision('reject')} className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">Reject</button>
                <button type="button" onClick={() => setDecision('approve')} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">Approve</button>
              </>
            ) : open.status === 'Pending' ? (
              <span className="text-xs text-slate-500">{actor.role === 'manager' ? 'You submitted this, so another Manager or the Head must approve it.' : 'You cannot approve this request.'}</span>
            ) : null}
          </div>
        </div>

        {done && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{done}</p>}
        {open.status !== 'Pending' && (
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">{open.status} by <b>{open.reviewedBy}</b> on {fmtDate(open.reviewedAt)}{open.note ? ` · ${open.note}` : ''}</p>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-[14px] border border-[#E5E7EB] bg-white p-5">
            <div className="mb-3 flex items-center justify-between border-b border-[#F0F2F5] pb-2">
              <h3 className="text-sm font-bold text-slate-900">Lead</h3>
              <button type="button" onClick={() => onOpenLead(lead)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">Open lead <ExternalLink className="h-3.5 w-3.5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Row label="Student" value={lead.studentName} />
              <Row label="Lead ID" value={lead.id} />
              <Row label="Phone" value={lead.mobileNumber ? `${lead.mobileCountryCode || ''} ${lead.mobileNumber}` : undefined} />
              <Row label="Email" value={lead.email} />
              <Row label="University" value={lead.finalUniversity || lead.universitiesOfInterest?.[0]} />
              <Row label="Course · intake" value={[lead.course, lead.intake].filter(Boolean).join(' · ')} />
              <Row label="Lead owner (RM)" value={lead.leadOwner} />
              <Row label="Partner" value={lead.partnerCode} />
            </div>
          </section>

          <section className="rounded-[14px] border border-[#E5E7EB] bg-white p-5">
            <h3 className="mb-3 border-b border-[#F0F2F5] pb-2 text-sm font-bold text-slate-900">{open.kind === 'tranche' ? 'Loan & disbursement' : 'Product sale'}</h3>
            {open.kind === 'tranche' && profile ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <Row label="Lender" value={tranche?.lender} />
                  <Row label="Loan file" value={profile.loanFileId} />
                  <Row label="Sanctioned" value={profile.sanctionedAmount} />
                  <Row label="Disbursed so far" value={profile.disbursedAmount} />
                </div>
                <div className="mt-4 rounded-[10px] border border-[#F0F2F5] bg-[#FAFBFD] px-3">
                  {lenderTranches.map((t) => (
                    <div key={t.id} className={`grid grid-cols-[48px_1fr_auto] items-center gap-3 border-b border-[#F0F2F5] py-2 text-xs last:border-b-0 ${t.id === tranche?.id ? 'font-bold' : ''}`}>
                      <span>{ordinal(t.trancheNumber)}</span><span className="font-mono">{t.amount}</span><span className="text-slate-500">{t.status}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : opportunity ? (
              <div className="grid grid-cols-2 gap-4">
                <Row label="Product" value={opportunity.product} />
                <Row label="Product status" value={opportunity.status} />
                <Row label="Amount" value={opportunity.amount} />
                <Row label="Vendor / partner" value={opportunity.partner} />
                <Row label="Product owner" value={opportunity.productOwner} />
                <Row label="Transaction ID" value={opportunity.transactionId} />
                <div className="col-span-2"><Row label="Details" value={opportunity.details} /></div>
              </div>
            ) : <p className="text-xs text-slate-400">Details not available.</p>}
          </section>
        </div>

        {decision && (
          <DecisionModal decision={decision} request={open} onCancel={() => setDecision(null)} onConfirm={(note) => {
            onDecision(open, decision, note);
            setDone(decision === 'approve' ? 'Approved.' : decision === 'reject' ? 'Rejected. The RM can see the reason.' : 'Sent back to the RM for review.');
            setDecision(null);
          }} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${filter === f ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-[#E5E7EB] hover:bg-slate-50'}`}>{f} ({counts[f]})</button>
        ))}
      </div>
      <div className="overflow-hidden rounded-[14px] border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#FAFBFD] font-semibold text-slate-500">
            <tr><th className="p-3">Product</th><th className="p-3">Request</th><th className="p-3 text-right">Amount</th><th className="p-3">Student</th><th className="p-3">RM</th><th className="p-3">Submitted</th><th className="p-3">Status</th><th className="p-3" /></tr>
          </thead>
          <tbody className="divide-y divide-[#F0F2F5]">
            {shown.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-sm text-slate-400">No {filter === 'All' ? '' : filter.toLowerCase()} requests.</td></tr>}
            {shown.map((r) => (
              <tr key={r.id} onClick={() => setOpenId(r.id)} className="group cursor-pointer hover:bg-[#FAFBFD]">
                <td className="p-3 font-semibold text-slate-900">{r.product}</td>
                <td className="p-3 text-slate-700">{r.reason}</td>
                <td className="p-3 text-right font-mono font-bold text-slate-900">{r.amount || '—'}</td>
                <td className="p-3 text-slate-700">{r.studentName}</td>
                <td className="p-3 text-slate-700">{r.submittedBy}</td>
                <td className="p-3 text-slate-500">{fmtDate(r.submittedAt)}</td>
                <td className="p-3"><Badge status={r.status} /></td>
                <td className="p-3 text-right text-slate-400"><ChevronRight className="inline h-4 w-4 transition-transform group-hover:translate-x-0.5" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
