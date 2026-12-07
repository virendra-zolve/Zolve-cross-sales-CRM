import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';
import { Partner } from '../types';
import { CommissionRecord } from '../types/earnings';
import { amountInWords, downloadTextFile, invoiceAmounts, monthLabel } from '../utils/earnings';
import { formatMoney } from '../utils/money';

// Zolve is billed by the partner, so Zolve's details are the fixed "Bill To".
export const ZOLVE_DETAILS = {
  name: 'Zolve Innovations Private Limited',
  address: ['Campus 31, 4th Floor, RMZ Ecoworld Road, The Retail Street, Adarsh Palm Retreat', 'Bellandur', 'Bengaluru Karnataka 560103', 'India'],
  gstin: '29AABCZ6567B1Z2',
  placeOfSupply: 'Karnataka (29)',
};

export const INVOICE_CSS = `
.zinv{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#1f2937;background:#fff;border:1px solid #cbd5e1;max-width:820px;margin:0 auto}
.zinv table{width:100%;border-collapse:collapse}.zinv td,.zinv th{padding:6px 8px;vertical-align:top}
.zinv .head{display:flex;justify-content:space-between;align-items:flex-start;padding:16px;border-bottom:1px solid #cbd5e1}
.zinv .title{font-size:26px;color:#334155;align-self:flex-end}.zinv h2{margin:0 0 4px;font-size:16px}
.zinv .grid{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #cbd5e1}.zinv .grid>div{padding:8px 12px}.zinv .grid>div+div{border-left:1px solid #cbd5e1}
.zinv .bar{background:#f1f5f9;font-weight:700;padding:4px 12px;border-bottom:1px solid #cbd5e1}
.zinv .items th{background:#f1f5f9;border-top:1px solid #cbd5e1;border-bottom:1px solid #cbd5e1;text-align:left}.zinv .items td{border-bottom:1px solid #e2e8f0}
.zinv .r{text-align:right}.zinv .tot{display:grid;grid-template-columns:1.2fr 1fr;border-top:1px solid #cbd5e1}.zinv .tot>div{padding:10px 12px}.zinv .tot>div+div{border-left:1px solid #cbd5e1}
.zinv .row{display:flex;justify-content:space-between;padding:2px 0}.zinv .strong{font-weight:700}.zinv .muted{color:#64748b}
.zinv .sig{margin-top:60px;text-align:right;border-top:1px solid #94a3b8;padding-top:4px}
`;

export interface InvoiceDocumentProps {
  invoiceNo: string;
  invoiceDate: string;
  month: string;
  partner: Partner;
  lines: CommissionRecord[];
  currency: string;
}

/** The tax invoice in Zolve's format: supplier, bill-to, items, tax, totals in words and payout (bank) details. */
export const InvoiceDocument: React.FC<InvoiceDocumentProps> = ({ invoiceNo, invoiceDate, month, partner, lines, currency }) => {
  const byProduct = Object.values(lines.reduce<Record<string, { product: string; count: number; amount: number }>>((acc, line) => {
    const entry = acc[line.product] || { product: line.product, count: 0, amount: 0 };
    entry.count += 1; entry.amount += line.commissionAmount; acc[line.product] = entry;
    return acc;
  }, {}));
  const sub = byProduct.reduce((sum, item) => sum + item.amount, 0);
  const { tax, total } = invoiceAmounts(Math.round(sub * 100) / 100);
  const addr = partner.registeredAddress;
  const bank = partner.bankDetails;
  const date = new Date(invoiceDate).toLocaleDateString('en-GB');
  return (
    <div className="zinv" id={`invoice-${invoiceNo}`}>
      <div className="head">
        <div>
          <h2>{partner.businessName}</h2>
          {addr && <div>{[addr.addressLine1, addr.street].filter(Boolean).join(', ')}<br />{[addr.city, addr.state, addr.pincode].filter(Boolean).join(' ')}<br />{addr.country}</div>}
          <div>GSTIN {partner.gstNumber || partner.gst || '-'} · PAN {partner.panNumber || partner.pan || '-'}</div>
        </div>
        <div className="title">TAX INVOICE</div>
      </div>
      <div className="grid">
        <div><div className="row"><span className="muted">Invoice Number</span><b>{invoiceNo}</b></div><div className="row"><span className="muted">Invoice Date</span><b>{date}</b></div><div className="row"><span className="muted">Terms</span><b>Due on Receipt</b></div><div className="row"><span className="muted">Due Date</span><b>{date}</b></div></div>
        <div><div className="row"><span className="muted">Place Of Supply</span><b>{ZOLVE_DETAILS.placeOfSupply}</b></div></div>
      </div>
      <div className="grid" style={{ borderBottom: 0 }}><div className="bar" style={{ padding: '4px 12px' }}>Bill To</div><div className="bar">Ship To</div></div>
      <div className="grid">
        <div><b>{ZOLVE_DETAILS.name}</b><br />{ZOLVE_DETAILS.address.map((l) => <React.Fragment key={l}>{l}<br /></React.Fragment>)}GSTIN {ZOLVE_DETAILS.gstin}</div>
        <div>{ZOLVE_DETAILS.address.map((l) => <React.Fragment key={l}>{l}<br /></React.Fragment>)}</div>
      </div>
      <table className="items">
        <thead><tr><th>Sl. No</th><th>Item &amp; Description</th><th className="r">Qty</th><th className="r">Rate</th><th className="r">IGST %</th><th className="r">IGST Amt</th><th className="r">Amount</th></tr></thead>
        <tbody>
          {byProduct.map((item, i) => {
            const itemTax = Math.round(item.amount * 0.18 * 100) / 100;
            return (
              <tr key={item.product}>
                <td>{i + 1}</td>
                <td><b>Sales Commission</b><br /><span className="muted">Commission on {item.product} ({monthLabel(month)}), {item.count} {item.count === 1 ? 'item' : 'items'}<br />SAC: 997159</span></td>
                <td className="r">1.00</td><td className="r">{formatMoney(item.amount, currency)}</td><td className="r">18%</td><td className="r">{formatMoney(itemTax, currency)}</td><td className="r">{formatMoney(item.amount, currency)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="tot">
        <div>
          <div className="muted">Total In Words</div><div className="strong"><i>{amountInWords(total, currency)}</i></div>
          <div className="muted" style={{ marginTop: 10 }}>Payout details</div>
          {bank ? <div>Account Name: {bank.accountOwnerName || partner.businessName}<br />Bank Name: {bank.bankName || '-'}<br />Account No: {bank.accountNumber || '-'}<br />IFSC: {bank.ifscCode || '-'}</div> : <div className="muted">Bank details are not on file.</div>}
          <div className="muted" style={{ marginTop: 10 }}>Terms &amp; Conditions</div><div>Tax Payable On Reverse Charge Basis : No.</div>
        </div>
        <div>
          <div className="row"><span>Sub Total</span><span>{formatMoney(sub, currency)}</span></div>
          <div className="row"><span>IGST18 (18%)</span><span>{formatMoney(tax, currency)}</span></div>
          <div className="row strong"><span>Total</span><span>{formatMoney(total, currency)}</span></div>
          <div className="row strong" style={{ fontSize: 14 }}><span>Balance Due</span><span>{formatMoney(total, currency)}</span></div>
          <div className="sig">Authorized Signature</div>
        </div>
      </div>
    </div>
  );
};

export interface MenuItem { label: string; onClick: () => void; disabled?: boolean; hint?: string; danger?: boolean }

/** A button that opens a small list of actions. */
export const ActionMenu: React.FC<{ items: MenuItem[]; label?: string }> = ({ items, label = 'Actions' }) => {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800">{label}<ChevronDown className="h-3.5 w-3.5" /></button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {items.map((item) => (
            <button key={item.label} type="button" role="menuitem" disabled={item.disabled} title={item.hint} onClick={() => { setOpen(false); item.onClick(); }} className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium disabled:cursor-not-allowed disabled:text-slate-300 ${item.danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'}`}>
              {item.label}{item.hint && item.disabled && <span className="text-[10px] text-slate-300">{item.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** Renders the invoice, with the stylesheet it needs, inside any page. Actions sit in one menu and download is an icon. */
export const InvoiceView: React.FC<InvoiceDocumentProps & { menu?: MenuItem[]; extra?: React.ReactNode }> = ({ menu, extra, ...doc }) => {
  const ref = useRef<HTMLDivElement>(null);
  const download = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${doc.invoiceNo}</title><style>${INVOICE_CSS}</style></head><body>${ref.current?.innerHTML || ''}</body></html>`;
    downloadTextFile(`${doc.invoiceNo.replace(/\//g, '-')}.html`, html, 'text/html');
  };
  return (
    <div className="space-y-4">
      <style>{INVOICE_CSS}</style>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {extra}
        <button type="button" onClick={download} aria-label="Download invoice" title="Download" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" /></button>
        {menu && menu.length > 0 && <ActionMenu items={menu} />}
      </div>
      <div ref={ref}><InvoiceDocument {...doc} /></div>
    </div>
  );
};
