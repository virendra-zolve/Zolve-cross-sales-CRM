import React, { useEffect, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { LenderName, MasterProduct, ProductOpportunity, ProductOpportunityStatus } from '../../types';
import { Actor, canReview } from '../../utils/disbursement';

interface LeadProductsSectionProps {
  lead: any;
  onProductToggle?: (product: MasterProduct, isActive: boolean) => void;
  onProductStatusChange?: (product: MasterProduct, newStatus: ProductOpportunityStatus) => void;
  onOpenEducationLoan?: () => void;
  /** Current user, used for the maker-checker review of sold products. */
  actor?: Actor;
  onReviewSale?: (product: MasterProduct, approve: boolean, reason?: string) => void;
}

const ALL_MASTER_PRODUCTS: MasterProduct[] = [
  'Education Loan',
  'Refinance',
  'Test Prep',
  'Test Voucher',
  'Admissions',
  'Accommodation',
  'eSIM',
  'Travel / Flights',
  'Bank Account',
  'Credit Card',
  'Money Transfer',
  'NRE/NRO Account',
  'Insurance',
];

const PRODUCT_STATUS_OPTIONS: ProductOpportunityStatus[] = [
  'Not Started',
  'Interested',
  'In Progress',
  'Completed / Sold',
  'Not Interested',
  'Failed / Rejected',
  'Cancelled',
  'Closed',
];

type Kind = 'active' | 'sold' | 'lost' | 'new' | 'idle';
type Filter = 'all' | 'active' | 'sold' | 'lost';

const LOST_STATUSES: ProductOpportunityStatus[] = ['Not Interested', 'Failed / Rejected', 'Cancelled', 'Closed'];

const kindOf = (status: ProductOpportunityStatus): Kind =>
  status === 'Completed / Sold' ? 'sold'
  : status === 'In Progress' ? 'active'
  : status === 'Interested' ? 'new'
  : LOST_STATUSES.includes(status) ? 'lost'
  : 'idle';

const PILL: Record<Kind, { label: string; cls: string }> = {
  active: { label: 'In progress', cls: 'bg-[#EFF4FF] text-[#2563EB]' },
  sold: { label: 'Sold', cls: 'bg-[#E8F7F0] text-[#059669]' },
  lost: { label: 'Lost', cls: 'bg-[#FEECEC] text-[#DC2626]' },
  new: { label: 'New', cls: 'bg-[#F2ECFE] text-[#7C3AED]' },
  idle: { label: 'Not started', cls: 'bg-[#F3F4F6] text-[#6B7280]' },
};
const DOT: Record<Kind, string> = { active: 'bg-[#2563EB]', sold: 'bg-[#059669]', lost: 'bg-[#DC2626]', new: 'bg-[#7C3AED]', idle: 'bg-[#CBD1DA]' };

/** Current stage shown in grey next to the status pill. */
const stateOf = (product: ProductOpportunity): string => {
  if (product.saleApproval?.status === 'Pending') return 'Awaiting approval';
  if (product.saleApproval?.status === 'Rejected') return 'Sale rejected';
  switch (product.status) {
    case 'Interested': return 'Eligibility';
    case 'In Progress': return 'Documents';
    case 'Completed / Sold': return 'Completed';
    case 'Not Started': return '';
    default: return product.status;
  }
};

/** Education Loan lender states, mapped from the lender status stored on the loan profile. */
const LENDER_STATE: Record<string, { kind: Kind; label: string }> = {
  'Doc Pending': { kind: 'new', label: 'Documents' },
  'Logged In': { kind: 'active', label: 'Submitted' },
  Sanctioned: { kind: 'active', label: 'Approved' },
  'PF Paid': { kind: 'active', label: 'PF paid' },
  Disbursed: { kind: 'sold', label: 'Completed' },
  Closed: { kind: 'lost', label: 'Closed' },
};

const FILTERS: Array<{ id: Filter; label: string; color: string }> = [
  { id: 'all', label: 'Opportunities', color: 'text-[#111827]' },
  { id: 'active', label: 'Active', color: 'text-[#2563EB]' },
  { id: 'sold', label: 'Sold', color: 'text-[#059669]' },
  { id: 'lost', label: 'Lost', color: 'text-[#DC2626]' },
];

export const LeadProductsSection: React.FC<LeadProductsSectionProps> = ({
  lead,
  onProductToggle,
  onProductStatusChange,
  onOpenEducationLoan,
  actor,
  onReviewSale,
}) => {
  const [expandedProduct, setExpandedProduct] = useState<MasterProduct | null>(null);
  const [rejecting, setRejecting] = useState<MasterProduct | null>(null);
  const [rejectText, setRejectText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showPicks, setShowPicks] = useState(false);
  const [entering, setEntering] = useState<MasterProduct | null>(null);

  const products: ProductOpportunity[] = lead.productOpportunities?.filter(
    (p: ProductOpportunity) => lead.masterProducts?.[p.product]
  ) || [];
  const availableProducts = ALL_MASTER_PRODUCTS.filter(prod => !lead.masterProducts?.[prod]);

  const counts = {
    all: products.length,
    active: products.filter(p => ['active', 'new'].includes(kindOf(p.status))).length,
    sold: products.filter(p => kindOf(p.status) === 'sold').length,
    lost: products.filter(p => kindOf(p.status) === 'lost').length,
  };
  const visible = products.filter(p => {
    const kind = kindOf(p.status);
    return filter === 'all' || (filter === 'active' ? kind === 'active' || kind === 'new' : kind === filter);
  });

  // New rows start transparent and fade in on the next frame.
  useEffect(() => {
    if (!entering) return undefined;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setEntering(null)));
    return () => cancelAnimationFrame(frame);
  }, [entering]);

  const addProduct = (product: MasterProduct) => {
    setFilter('all');
    setEntering(product);
    setShowPicks(false);
    onProductToggle?.(product, true);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3.5 min-[700px]:grid-cols-4">
        {FILTERS.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`rounded-[14px] border bg-white px-5 py-4 text-left transition-all duration-150 cursor-pointer ${filter === item.id ? 'border-[#111827] shadow-[0_0_0_1px_#111827]' : 'border-[#E5E7EB] hover:border-[#9CA3AF]'}`}
          >
            <b className={`block text-[28px] font-semibold leading-[1.1] tracking-tight ${item.color}`}>{counts[item.id]}</b>
            <span className="mt-1.5 block text-[13px] text-[#6B7280]">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-[14px] border border-[#E5E7EB] bg-white">
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B7280]">{products.length === 0 ? 'No products added yet.' : 'Nothing here yet.'}</div>
        ) : visible.map(product => {
          const kind = kindOf(product.status);
          const isLoan = product.product === 'Education Loan';
          const open = !isLoan && expandedProduct === product.product;
          const state = stateOf(product);
          const lenders: LenderName[] = isLoan ? (lead.loanProfile?.lendersAppliedTo || []) : [];
          const amount = lead.loanProfile?.sanctionedAmount || product.amount;
          return (
            <div key={product.id} className={`border-b border-[#F0F2F5] last:border-b-0 transition-all duration-200 ${entering === product.product ? 'opacity-0 -translate-y-1.5' : 'opacity-100 translate-y-0'}`}>
              <button
                type="button"
                onClick={() => (isLoan ? onOpenEducationLoan?.() : setExpandedProduct(open ? null : product.product))}
                className="group grid w-full cursor-pointer grid-cols-[1fr_auto_20px] items-center gap-x-6 gap-y-2 px-[22px] py-[18px] text-left transition-colors duration-150 hover:bg-[#FAFBFD] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <div className="text-[15px] font-semibold text-[#111827]">{product.product}</div>
                <div className={`text-right text-[15px] font-medium ${isLoan && amount ? 'text-[#111827]' : 'invisible'}`}>{isLoan ? (amount || '—') : ''}</div>
                <ChevronRight className="row-span-2 col-start-3 row-start-1 h-[18px] w-[18px] text-[#9CA3AF] transition-all duration-150 group-hover:translate-x-[3px] group-hover:text-[#111827]" />
                {isLoan ? (
                  lenders.length > 0 ? (
                    <div className="col-start-1 mt-1 flex flex-wrap gap-2">
                      {lenders.map(lender => {
                        const info = LENDER_STATE[lead.loanProfile?.lenderStatusMap?.[lender] || 'Doc Pending'] || LENDER_STATE['Doc Pending'];
                        const lost = info.kind === 'lost';
                        return (
                          <span key={lender} className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-[5px] pl-2.5 pr-3 text-[13px]">
                            <i className={`h-2 w-2 flex-none rounded-full ${DOT[info.kind]}`} />
                            <b className={`font-semibold ${lost ? 'text-[#9CA3AF]' : ''}`}>{lender}</b>
                            <span className={lost ? 'text-[#9CA3AF]' : 'text-[#6B7280]'}>{info.label}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : <div className="col-start-1 mt-1 text-[13px] text-[#9CA3AF]">No lender yet</div>
                ) : (
                  <div className="col-start-1 flex items-center gap-2.5 text-[13px] text-[#6B7280]">
                    <span className={`inline-flex items-center gap-[5px] rounded-full px-[9px] py-[3px] text-[11px] font-semibold ${PILL[kind].cls}`}><i className="h-1.5 w-1.5 rounded-full bg-current" />{PILL[kind].label}</span>
                    {state && <span>{state}</span>}
                  </div>
                )}
              </button>
              {open && (
                <div className="space-y-3 border-t border-[#F0F2F5] bg-[#FAFBFD] px-[22px] py-4">
                {product.saleApproval && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">Sale approval</span>
                      <SaleApprovalBadge approval={product.saleApproval} />
                    </div>
                    <p className="text-slate-500">Submitted by {product.saleApproval.submittedBy}{product.saleApproval.reviewedBy ? ` · ${product.saleApproval.status} by ${product.saleApproval.reviewedBy}` : ''}{product.saleApproval.rejectionReason ? ` · Reason: ${product.saleApproval.rejectionReason}` : ''}</p>
                    {product.saleApproval.status === 'Pending' && actor && onReviewSale && (
                      canReview(actor, product.saleApproval.submittedBy) ? (
                        rejecting === product.product ? (
                          <div className="flex gap-2">
                            <input value={rejectText} onChange={e => setRejectText(e.target.value)} placeholder="Reason for rejecting" className="flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs" />
                            <button type="button" disabled={!rejectText.trim()} onClick={() => { onReviewSale(product.product, false, rejectText.trim()); setRejecting(null); setRejectText(''); }} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white disabled:bg-slate-300">Confirm reject</button>
                            <button type="button" onClick={() => setRejecting(null)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600">Cancel</button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => onReviewSale(product.product, true)} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700">Approve sale</button>
                            <button type="button" onClick={() => setRejecting(product.product)} className="rounded-lg border border-rose-200 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-50">Reject</button>
                          </div>
                        )
                      ) : (
                        <p className="text-[11px] text-slate-400">{actor.role === 'manager' ? 'You submitted this, so another Manager or the Head must approve it.' : 'A Manager or the Head will review this sale.'}</p>
                      )
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium block mb-1">Status</label>
                    <select
                      value={product.status}
                      onChange={e => onProductStatusChange?.(product.product, e.target.value as ProductOpportunityStatus)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    >
                      {PRODUCT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  {product.partner && (
                    <div>
                      <label className="text-[11px] text-slate-500 font-medium block mb-1">Partner</label>
                      <input
                        type="text"
                        value={product.partner}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                        readOnly
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {product.productOwner && (
                    <div>
                      <label className="text-[11px] text-slate-500 font-medium block mb-1">Product Owner</label>
                      <input
                        type="text"
                        value={product.productOwner}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                        readOnly
                      />
                    </div>
                  )}
                </div>

                {product.details && (
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium block mb-1">Details & Notes</label>
                    <textarea
                      value={product.details}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                      rows={2}
                      readOnly
                    />
                  </div>
                )}

                {/* Remove Product */}
                <button
                  onClick={() => onProductToggle?.(product.product, false)}
                  className="w-full px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-semibold hover:bg-red-100 cursor-pointer transition-colors"
                >
                  Remove Product
                </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowPicks(v => !v)}
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border p-3.5 text-sm font-semibold transition-all duration-150 ${showPicks ? 'border-solid border-[#2563EB] bg-[#EFF4FF] text-[#2563EB]' : 'border-dashed border-[#CBD1DA] text-[#6B7280] hover:border-solid hover:border-[#2563EB] hover:bg-[#EFF4FF] hover:text-[#2563EB]'}`}
        >
          <Plus className="h-3.5 w-3.5" />
          Add product
        </button>
        {showPicks && (
          <div className="mt-3 flex flex-wrap gap-2">
            {availableProducts.length > 0 ? availableProducts.map(product => (
              <button key={product} type="button" onClick={() => addProduct(product)} className="cursor-pointer rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]">{product}</button>
            )) : <span className="text-[13px] text-[#9CA3AF]">All products added</span>}
          </div>
        )}
      </div>
    </div>
  );
};

const SaleApprovalBadge: React.FC<{ approval: NonNullable<ProductOpportunity['saleApproval']> }> = ({ approval }) => {
  const tone = approval.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : approval.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`ml-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${tone}`}>{approval.status === 'Pending' ? 'Pending approval' : approval.status}</span>;
};
