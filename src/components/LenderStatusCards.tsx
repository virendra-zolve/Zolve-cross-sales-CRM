import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Lock, Pencil, Plus, RotateCcw } from 'lucide-react';
import { LenderName, LenderStageStatus, LenderTransition } from '../types';
import { INACTIVE_STATUSES, LENDER_STATUSES } from '../utils/disbursement';
import { LENDER_OFFERS, lenderOffer } from '../config/eduLoanForm';

export interface LenderContact { rmName?: string; phone?: string }

/** Lenders offered in the "Add lender" picker: the Lender Selection list from the app. */
export const LENDER_CATALOG: string[] = LENDER_OFFERS.map((offer) => offer.title);
// Local fallbacks for names used before the app's lender list was adopted.
const LOCAL_LOGOS: Record<string, string> = {
  PNB: 'pnb.svg', 'Punjab National Bank': 'pnb.svg', 'ICICI Bank': 'icici.svg', 'Axis Bank': 'axis.svg', 'Union Bank of India': 'union.svg',
  'IDFC FIRST Bank': 'idfc.svg', 'YES Bank': 'yes.svg', 'Tata Capital': 'tata.jpg',
};

/** Lender logo: the app's hosted icon, then a local file, then initials. */
export const LenderLogo: React.FC<{ name: string; size?: number }> = ({ name, size = 24 }) => {
  const sources = [lenderOffer(name)?.icon?.trim(), LOCAL_LOGOS[name] && `/assets/lenders/${LOCAL_LOGOS[name]}`].filter(Boolean) as string[];
  const [index, setIndex] = useState(0);
  const style = { width: size, height: size };
  if (index < sources.length) return <img src={sources[index]} alt="" onError={() => setIndex((i) => i + 1)} style={style} className="flex-none rounded-[6px] border border-[#F0F2F5] bg-white object-contain p-0.5" />;
  const initials = name.split(' ').slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();
  return <span style={style} className="inline-grid flex-none place-items-center rounded-[6px] border border-[#F0F2F5] bg-[#F5F7FA] text-[9px] font-bold tracking-wide text-[#6B7280]">{initials}</span>;
};

const TONE: Record<LenderStageStatus, string> = {
  'Doc Pending': 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  'Logged In': 'bg-[#F5F0FF] text-[#7C3AED] border-[#E4D7FD]',
  Sanctioned: 'bg-[#EFF4FF] text-[#2563EB] border-[#D3E1FD]',
  'PF Paid': 'bg-[#FEF6E7] text-[#B45309] border-[#FBE3B6]',
  Disbursed: 'bg-[#E8F7F0] text-[#059669] border-[#BFE8D4]',
  Rejected: 'bg-[#FEECEC] text-[#DC2626] border-[#FBCACA]',
  Closed: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]',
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
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`inline-flex items-center gap-[5px] rounded-lg border px-3 py-[7px] text-xs font-bold transition-all duration-150 hover:brightness-[.96] hover:shadow-[0_0_0_3px_rgba(37,99,235,0.12)] ${TONE[status]}`}>
        {status}<ChevronDown className={`h-3 w-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} strokeWidth={2.6} />
      </button>
      <div role="menu" className={`absolute right-0 top-[calc(100%+4px)] z-20 w-[190px] rounded-[10px] border border-[#E5E7EB] bg-white p-[5px] text-xs shadow-[0_12px_28px_rgba(17,24,39,0.12)] transition-all duration-150 ${open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
        {LENDER_STATUSES.map((option) => (
          <button key={option} type="button" role="menuitemradio" aria-checked={option === status} tabIndex={open ? 0 : -1} onClick={() => { setOpen(false); if (option !== status) onChange(option); }} className="flex w-full items-center gap-1.5 rounded-[7px] px-2.5 py-2 text-left font-medium text-slate-700 transition-colors duration-150 hover:bg-[#F5F7FA]">
            <span className="w-3.5">{option === status && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}</span>{option}
          </button>
        ))}
      </div>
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
    <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
      <span>Loan RM</span><b className="ml-1 font-semibold text-[#111827]">{contact.rmName || '—'}</b>{contact.phone && <span className="ml-1 font-mono">· {contact.phone}</span>}
      <button type="button" aria-label="Edit loan RM contact" onClick={() => setEditing(true)} className="rounded-md p-1 text-[#9CA3AF] transition-colors duration-150 hover:bg-[#F5F7FA] hover:text-[#111827]"><Pencil className="h-3 w-3" /></button>
    </span>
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
export const LenderStatusCards: React.FC<LenderStatusCardsProps> = ({ lenders, statusMap, pfAmounts, contacts, onChangeStatus, onPfAmountChange, onContactChange, onReopen, onAddLender, renderDetail }) => {
  const [showClosed, setShowClosed] = useState(false);
  const [picking, setPicking] = useState(false);
  const [other, setOther] = useState('');
  const statusOf = (lender: LenderName) => statusMap[lender] ?? 'Doc Pending';
  const open = lenders.filter((lender) => !INACTIVE_STATUSES.includes(statusOf(lender)));
  const closed = lenders.filter((lender) => INACTIVE_STATUSES.includes(statusOf(lender)));
  const available = LENDER_CATALOG.filter((name) => !lenders.includes(name as LenderName));
  const add = (name: string) => { const trimmed = name.trim(); if (!trimmed || lenders.some((l) => l.toLowerCase() === trimmed.toLowerCase())) return; onAddLender(trimmed as LenderName); setOther(''); setPicking(false); };

  return (
    <div className="space-y-3">
      {open.map((lender) => {
        const status = statusOf(lender);
        const detail = renderDetail?.(lender, status);
        return (
          <div key={lender} className="rounded-[14px] border border-[#E5E7EB] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-4 max-[860px]:items-start">
              <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
                <span className="flex items-center gap-2.5">
                  <LenderLogo name={lender} />
                  <span className="text-[15px] font-bold text-[#111827]">{lender}</span>
                </span>
                <RmContact contact={contacts[lender] || {}} onChange={(contact) => onContactChange(lender, contact)} />
                {status === 'PF Paid' && <input value={pfAmounts[lender] || ''} onChange={(e) => onPfAmountChange(lender, e.target.value)} placeholder="PF amount (optional)" className="w-40 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none" />}
              </div>
              <StatusDropdown status={status} onChange={(next) => onChangeStatus(lender, next)} />
            </div>
            {detail && <div className="border-t border-[#F0F2F5] px-[18px] pb-4 pt-3.5">{detail}</div>}
          </div>
        );
      })}

      {closed.length > 0 && (
        <div className="rounded-[14px] border border-[#E5E7EB] bg-[#FAFBFD]">
          <button type="button" aria-expanded={showClosed} onClick={() => setShowClosed((v) => !v)} className="flex h-11 w-full items-center justify-between px-[18px] py-[13px] text-left text-[13px] font-semibold text-[#6B7280]">
            <span className="flex items-center gap-2"><Lock className="h-3.5 w-3.5" /> Closed ({closed.length})</span>
            <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${showClosed ? 'rotate-180' : ''}`} />
          </button>
          {showClosed && closed.map((lender) => (
            <div key={lender} className="flex items-center justify-between border-t border-[#F0F2F5] px-[18px] py-2.5">
              <span className="flex items-center gap-2.5 font-semibold text-[#6B7280]"><LenderLogo name={lender} />{lender}{statusOf(lender) === 'Rejected' && <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${TONE.Rejected}`}>Rejected</span>}</span>
              <button type="button" onClick={() => onReopen(lender)} className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]"><RotateCcw className="h-3.5 w-3.5" /> Reopen</button>
            </div>
          ))}
        </div>
      )}

      <div>
        <button type="button" aria-expanded={picking} onClick={() => setPicking((v) => !v)} className={`flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border text-sm font-semibold transition-all duration-150 ${picking ? 'border-solid border-[#2563EB] bg-[#EFF4FF] text-[#2563EB]' : 'border-dashed border-[#CBD1DA] bg-transparent text-[#6B7280] hover:border-[#2563EB] hover:text-[#2563EB]'}`}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2.4} /> Add lender
        </button>
        <div className={`flex flex-wrap items-center gap-2 overflow-hidden transition-all duration-150 ${picking ? 'mt-3 max-h-[600px] translate-y-0 opacity-100' : 'pointer-events-none max-h-0 -translate-y-1 opacity-0'}`} aria-hidden={!picking}>
          {available.map((name) => (
            <button key={name} type="button" tabIndex={picking ? 0 : -1} onClick={() => add(name)} className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1.5 pl-2 pr-3.5 text-[13px] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]">
              <LenderLogo name={name} size={20} />{name}
            </button>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <input value={other} tabIndex={picking ? 0 : -1} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(other); }} placeholder="Other lender name" className="w-[190px] rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] focus:border-[#2563EB] focus:outline-none" />
            <button type="button" tabIndex={picking ? 0 : -1} onClick={() => add(other)} className="rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]">Add</button>
          </span>
        </div>
      </div>
    </div>
  );
};
