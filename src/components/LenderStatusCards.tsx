import React from 'react';
import { Lock, RotateCcw, Send } from 'lucide-react';
import { LenderName, LenderStageStatus, LenderTransition } from '../types';
import { LENDER_STATUSES } from '../utils/disbursement';

interface LenderStatusCardsProps {
  lenders: LenderName[];
  statusMap: Partial<Record<LenderName, LenderStageStatus>>;
  pfAmounts: Partial<Record<LenderName, string>>;
  transitions: LenderTransition[];
  onChangeStatus: (lender: LenderName, status: LenderStageStatus) => void;
  onPfAmountChange: (lender: LenderName, amount: string) => void;
  onReopen: (lender: LenderName) => void;
  onAddTranche?: () => void;
}

const TONE: Record<LenderStageStatus, string> = {
  'Doc Pending': 'bg-slate-100 text-slate-700 border-slate-200',
  'Logged In': 'bg-purple-50 text-purple-700 border-purple-200',
  Sanctioned: 'bg-blue-50 text-blue-700 border-blue-200',
  'PF Paid': 'bg-amber-50 text-amber-700 border-amber-200',
  Disbursed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-200 text-slate-600 border-slate-300',
};

/** One card per lender, each with its own status. After PF Paid or Disbursed the other lenders show Closed. */
export const LenderStatusCards: React.FC<LenderStatusCardsProps> = ({ lenders, statusMap, pfAmounts, transitions, onChangeStatus, onPfAmountChange, onReopen, onAddTranche }) => {
  if (lenders.length === 0) {
    return <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">Select the lenders applied to, and a status card appears for each one.</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {lenders.map((lender) => {
        const status = statusMap[lender] ?? 'Doc Pending';
        const closed = status === 'Closed';
        const last = [...transitions].reverse().find((item) => item.lender === lender);
        return (
          <div key={lender} className={`rounded-xl border p-3 ${closed ? 'border-slate-200 bg-slate-50' : 'border-slate-200 bg-white shadow-xs'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-sm font-bold ${closed ? 'text-slate-500' : 'text-slate-900'}`}>{lender}</span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${TONE[status]}`}>
                {closed && <Lock className="h-3 w-3" />}{status}
              </span>
            </div>
            {closed ? (
              <button type="button" onClick={() => onReopen(lender)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <RotateCcw className="h-3.5 w-3.5" /> Reopen
              </button>
            ) : (
              <div className="mt-3 space-y-2">
                <select value={status} onChange={(e) => onChangeStatus(lender, e.target.value as LenderStageStatus)} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-semibold text-slate-900 focus:bg-white">
                  {LENDER_STATUSES.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {status === 'PF Paid' && (
                  <input value={pfAmounts[lender] || ''} onChange={(e) => onPfAmountChange(lender, e.target.value)} placeholder="PF amount (optional)" className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" />
                )}
                {status === 'Disbursed' && onAddTranche && (
                  <button type="button" onClick={onAddTranche} className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]">
                    <Send className="h-3.5 w-3.5" /> Add tranche
                  </button>
                )}
              </div>
            )}
            {last && <p className="mt-2 text-[10px] text-slate-400">{last.from ?? '—'} → {last.to} · {last.by} · {new Date(last.at).toLocaleDateString()}{last.reason !== 'Status updated' ? ` · ${last.reason}` : ''}</p>}
          </div>
        );
      })}
    </div>
  );
};
