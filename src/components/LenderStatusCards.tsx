import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Lock, Pencil, Plus } from 'lucide-react';
import { LenderName, LenderStageStatus, LenderTransition } from '../types';
import { LENDER_STATUSES } from '../utils/disbursement';

export interface LenderContact { rmName?: string; phone?: string }

/** Lenders offered in the "Add lender" picker. */
export const LENDER_CATALOG: string[] = [
  'Credila', 'InCred', 'SBI', 'PNB', 'ICICI Bank', 'Axis Bank', 'Union Bank of India', 'IDFC FIRST Bank', 'YES Bank', 'Tata Capital', 'Avanse', 'Auxilo', 'Prodigy Finance',
];
const LOGOS: Record<string, string> = {
  PNB: 'pnb.svg', 'Punjab National Bank': 'pnb.svg', 'ICICI Bank': 'icici.svg', 'Axis Bank': 'axis.svg', 'Union Bank of India': 'union.svg',
  'IDFC FIRST Bank': 'idfc.svg', 'YES Bank': 'yes.svg', 'Tata Capital': 'tata.jpg',
};

export const LenderLogo: React.FC<{ name: string; size?: number }> = ({ name, size = 24 }) => {
  const file = LOGOS[name];
  const style = { width: size, height: size };
  if (file) return <img src={`/assets/lenders/${file}`} alt="" style={style} className="flex-none rounded-md border border-[#F0F2F5] bg-white object-contain p-0.5" />;
  const initials = name.split(' ').slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();
  return <span style={style} className="inline-grid flex-none place-items-center rounded-md border border-[#F0F2F5] bg-[#F5F7FA] text-[9px] font-bold tracking-wide text-[#6B7280]">{initials}</span>;
};

const TONE: Record<LenderStageStatus, string> = {
  'Doc Pending': 'bg-slate-100 text-slate-700 border-slate-200',
  'Logged In': 'bg-purple-50 text-purple-700 border-purple-200',
  Sanctioned: 'bg-blue-50 text-blue-700 border-blue-200',
  'PF Paid': 'bg-amber-50 text-amber-700 border-amber-200',
  Disbursed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-200 text-slate-600 border-slate-300',
};

/** Closes when the user clicks anywhere outside the returned ref. */
function useOutsideClose(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) close(); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, close]);
  return ref;
}

const StatusDropdown: React.FC<{ status: LenderStageStatus; onChange: (status: LenderStageStatus) => void }> = ({ status, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClose(open, () => setOpen(false));
  return (
    <div ref={ref} className="relative ml-auto">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${TONE[status]}`}>
        {status}<ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white py-1 text-xs shadow-lg">
          {LENDER_STATUSES.map((option) => (
            <button key={option} type="button" role="menuitemradio" aria-checked={option === status} onClick={() => { setOpen(false); if (option !== status) onChange(option); }} className="flex w-full items-center justify-between px-3 py-2 text-left text-slate-700 transition-colors duration-150 hover:bg-slate-50">
              {option}{option === status && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const RmContact: React.FC<{ contact: LenderContact; onChange: (contact: LenderContact) => void }> = ({ contact, onChange }) => {
  const [editing, setEditing] = useState(false);
  const has = !!(contact.rmName || contact.phone);
  const input = 'rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none';
  if (editing) {
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <input autoFocus value={contact.rmName || ''} onChange={(e) => onChange({ ...contact, rmName: e.target.value })} placeholder="Loan RM name" className={`${input} w-36`} />
        <input value={contact.phone || ''} onChange={(e) => onChange({ ...contact, phone: e.target.value })} placeholder="Phone" className={`${input} w-32 font-mono`} />
        <button type="button" onClick={() => setEditing(false)} className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800">Done</button>
      </span>
    );
  }
  if (!has) return <button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-[#2563EB] hover:underline">+ Add loan RM contact</button>;
  return (
    <button type="button" onClick={() => setEditing(true)} className="group inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800">
      <span>Loan RM <span className="font-medium text-slate-700">{[contact.rmName, contact.phone].filter(Boolean).join(' · ')}</span></span>
      <Pencil className="h-3 w-3 text-slate-400 group-hover:text-slate-700" />
    </button>
  );
};

interface LenderStatusCardsProps {
  lenders: LenderName[];
  statusMap: Partial<Record<LenderName, LenderStageStatus>>;
  pfAmounts: Partial<Record<LenderName, string>>;
  contacts: Partial<Record<LenderName, LenderContact>>;
  transitions: LenderTransition[];
  onChangeStatus: (lender: LenderName, status: LenderStageStatus) => void;
  onPfAmountChange: (lender: LenderName, amount: string) => void;
  onContactChange: (lender: LenderName, contact: LenderContact) => void;
  onReopen: (lender: LenderName) => void;
  /** Adds a lender to the loan (the existing "lenders applied to" update). */
  onAddLender: (lender: LenderName) => void;
  /** Content shown inside the card under the header, such as its disbursement tranches. */
  renderDetail?: (lender: LenderName, status: LenderStageStatus) => React.ReactNode;
}

/** Open lenders as cards, closed lenders in a collapsed block, and an "Add lender" bar at the end. */
export const LenderStatusCards: React.FC<LenderStatusCardsProps> = ({ lenders, statusMap, pfAmounts, contacts, transitions, onChangeStatus, onPfAmountChange, onContactChange, onReopen, onAddLender, renderDetail }) => {
  const [showClosed, setShowClosed] = useState(false);
  const [picking, setPicking] = useState(false);
  const [other, setOther] = useState('');
  const statusOf = (lender: LenderName) => statusMap[lender] ?? 'Doc Pending';
  const open = lenders.filter((lender) => statusOf(lender) !== 'Closed');
  const closed = lenders.filter((lender) => statusOf(lender) === 'Closed');
  const available = LENDER_CATALOG.filter((name) => !lenders.includes(name as LenderName));
  const add = (name: string) => { const trimmed = name.trim(); if (!trimmed || lenders.includes(trimmed as LenderName)) return; onAddLender(trimmed as LenderName); setOther(''); setPicking(false); };

  return (
    <div className="space-y-3">
      {open.map((lender) => {
        const status = statusOf(lender);
        const last = [...transitions].reverse().find((item) => item.lender === lender);
        const detail = renderDetail?.(lender, status);
        return (
          <div key={lender} className="rounded-[14px] border border-[#E5E7EB] bg-white">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
              <span className="flex items-center gap-2.5">
                <LenderLogo name={lender} />
                <span className="text-[15px] font-semibold text-[#111827]">{lender}</span>
              </span>
              <RmContact contact={contacts[lender] || {}} onChange={(contact) => onContactChange(lender, contact)} />
              <StatusDropdown status={status} onChange={(next) => onChangeStatus(lender, next)} />
            </div>
            {(status === 'PF Paid' || last) && (
              <div className="flex flex-wrap items-center gap-3 px-4 pb-3 text-[11px] text-slate-400">
                {status === 'PF Paid' && <input value={pfAmounts[lender] || ''} onChange={(e) => onPfAmountChange(lender, e.target.value)} placeholder="PF amount (optional)" className="w-44 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900" />}
                {last && <span>{last.from ?? '—'} → {last.to} · {last.by} · {new Date(last.at).toLocaleDateString()}</span>}
              </div>
            )}
            {detail && <div className="border-t border-[#F0F2F5] px-4 py-3">{detail}</div>}
          </div>
        );
      })}

      {closed.length > 0 && (
        <div className="overflow-hidden rounded-[14px] border border-[#E5E7EB] bg-white">
          <button type="button" aria-expanded={showClosed} onClick={() => setShowClosed((v) => !v)} className="flex w-full items-center gap-2 px-4 py-3 text-left text-[13px] font-semibold text-slate-500 transition-colors duration-150 hover:bg-[#FAFBFD]">
            <Lock className="h-3.5 w-3.5" /> Closed ({closed.length})
            <ChevronDown className={`ml-auto h-4 w-4 transition-transform duration-150 ${showClosed ? 'rotate-180' : ''}`} />
          </button>
          {showClosed && closed.map((lender) => (
            <div key={lender} className="flex items-center gap-2.5 border-t border-[#F0F2F5] px-4 py-2.5">
              <LenderLogo name={lender} size={20} />
              <span className="text-[13px] font-medium text-slate-400">{lender}</span>
              <button type="button" onClick={() => onReopen(lender)} className="ml-auto rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-50">Reopen</button>
            </div>
          ))}
        </div>
      )}

      <div>
        <button type="button" onClick={() => setPicking((v) => !v)} className={`flex w-full items-center justify-center gap-2 rounded-[14px] border p-3 text-sm font-semibold transition-all duration-150 ${picking ? 'border-solid border-[#2563EB] bg-[#EFF4FF] text-[#2563EB]' : 'border-dashed border-[#CBD1DA] text-[#6B7280] hover:border-solid hover:border-[#2563EB] hover:bg-[#EFF4FF] hover:text-[#2563EB]'}`}>
          <Plus className="h-3.5 w-3.5" /> Add lender
        </button>
        {picking && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {available.map((name) => (
              <button key={name} type="button" onClick={() => add(name)} className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1.5 pl-2 pr-3.5 text-[13px] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]">
                <LenderLogo name={name} size={20} />{name}
              </button>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <input value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(other); }} placeholder="Other lender name" className="w-40 rounded-full border border-[#E5E7EB] px-3 py-1.5 text-[13px] focus:border-[#2563EB] focus:outline-none" />
              <button type="button" disabled={!other.trim()} onClick={() => add(other)} className="rounded-full bg-[#2563EB] px-3 py-1.5 text-[13px] font-semibold text-white disabled:bg-slate-300">Add</button>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
