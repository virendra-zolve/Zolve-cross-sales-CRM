import React, { useState } from 'react';
import { ShoppingBag, Plus, Zap, ExternalLink } from 'lucide-react';
import { MasterProduct, ProductOpportunity, ProductOpportunityStatus } from '../../types';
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

const getStatusColor = (status: ProductOpportunityStatus) => {
  switch (status) {
    case 'Completed / Sold':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'In Progress':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'Interested':
      return 'bg-purple-100 text-purple-700 border-purple-200';
    case 'Not Started':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-rose-100 text-rose-700 border-rose-200';
  }
};

const getProductIcon = (product: MasterProduct): string => {
  switch (product) {
    case 'Education Loan':
    case 'Refinance':
      return '📚';
    case 'Test Prep':
    case 'Test Voucher':
      return '📖';
    case 'Bank Account':
    case 'Credit Card':
    case 'Money Transfer':
    case 'NRE/NRO Account':
      return '🏦';
    case 'Admissions':
      return '✅';
    case 'Accommodation':
      return '🏠';
    case 'eSIM':
      return '📱';
    case 'Travel / Flights':
      return '✈️';
    case 'Insurance':
      return '🛡️';
    default:
      return '📦';
  }
};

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
  const [showAddProducts, setShowAddProducts] = useState(false);

  const activeProducts = lead.productOpportunities?.filter(
    (p: ProductOpportunity) => lead.masterProducts?.[p.product]
  ) || [];

  const availableProducts = ALL_MASTER_PRODUCTS.filter(
    prod => !lead.masterProducts?.[prod]
  );

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs text-center">
          <div className="text-lg font-bold text-[#2563EB]">{activeProducts.length}</div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1">Active Products</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs text-center">
          <div className="text-lg font-bold text-emerald-600">
            {activeProducts.filter((p: ProductOpportunity) => p.status === 'Completed / Sold').length}
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1">Sold</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs text-center">
          <div className="text-lg font-bold text-blue-600">
            {activeProducts.filter((p: ProductOpportunity) => p.status === 'In Progress').length}
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1">In Progress</div>
        </div>
      </div>

      {/* Add Products Button */}
      <div className="flex gap-2">
        <button
          onClick={() => setShowAddProducts(!showAddProducts)}
          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#2563EB] text-white rounded-lg text-xs font-bold hover:bg-[#1E40AF] cursor-pointer transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Add Products
        </button>
      </div>

      {/* Add Products Dropdown */}
      {showAddProducts && availableProducts.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs">
          <p className="text-xs font-semibold text-slate-600 mb-2">Select products to add:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {availableProducts.map(product => (
              <button
                key={product}
                onClick={() => {
                  onProductToggle?.(product, true);
                }}
                className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>{product}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Products List */}
      <div className="space-y-2">
        {activeProducts.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-6 text-center">
            <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No products added yet</p>
            <p className="text-xs text-slate-400 mt-1">Click "Add Products" to identify opportunities</p>
          </div>
        ) : (
          activeProducts.map((product: ProductOpportunity) => {
            // Special handling for Education Loan - simplified card with direct navigation
            if (product.product === 'Education Loan') {
              return (
                <button
                  key={product.id}
                  onClick={onOpenEducationLoan}
                  className="w-full rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:shadow-md hover:border-slate-300 cursor-pointer transition-all text-left"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📚</span>
                      <div>
                        <div className="text-sm font-bold text-slate-900">Education Loan</div>
                        <div className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(product.status)}`}>
                          {product.status === 'Completed / Sold' ? '✓ Sold' :
                           product.status === 'In Progress' ? '⚡ Active' :
                           product.status === 'Interested' ? '🆕 New' : product.status}
                        </div>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-1">Amount</label>
                      <div className="text-sm font-bold text-slate-900">{product.amount || '—'}</div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-1">Stage</label>
                      <div className="text-sm font-bold text-blue-600">View Journey →</div>
                    </div>
                  </div>
                </button>
              );
            }

            // Standard product card with expandable details
            return (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow"
              >
                {/* Product Header */}
                <button
                  onClick={() => setExpandedProduct(expandedProduct === product.product ? null : product.product)}
                  className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{getProductIcon(product.product)}</span>
                    <div className="text-left">
                      <div className="text-sm font-bold text-slate-900">{product.product}</div>
                      <div className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(product.status)}`}>
                        {product.status === 'Completed / Sold' ? '✓ Sold' :
                         product.status === 'In Progress' ? '⚡ Active' :
                         product.status === 'Interested' ? '🆕 New' : product.status}
                      </div>
                      {product.saleApproval && <SaleApprovalBadge approval={product.saleApproval} />}
                    </div>
                  </div>
                  <span className="text-slate-400">{expandedProduct === product.product ? '−' : '+'}</span>
                </button>

                {/* Expanded Product Details */}
                {expandedProduct === product.product && (
                  <div className="px-4 py-3 border-t border-slate-200 space-y-3 bg-slate-50">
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
          })
        )}
      </div>
    </div>
  );
};

const SaleApprovalBadge: React.FC<{ approval: NonNullable<ProductOpportunity['saleApproval']> }> = ({ approval }) => {
  const tone = approval.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : approval.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`ml-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${tone}`}>{approval.status === 'Pending' ? 'Pending approval' : approval.status}</span>;
};
