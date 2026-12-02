import React, { useState, useMemo } from 'react';
import {
  Building2,
  Edit2,
  CheckCircle2,
  XCircle,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { Partner } from '../types';

interface PartnerManagementPageProps {
  partners: Partner[];
  onSelectPartner?: (partner: Partner) => void;
  onEditPartner?: (partner: Partner) => void;
  onApprovePartner?: (partnerId: string) => void;
  onRejectPartner?: (partnerId: string, reason: string) => void;
  onOpenPartnerOnboarding?: () => void;
  currentUserId?: string;
  isHead?: boolean;
}

export const PartnerManagementPage: React.FC<PartnerManagementPageProps> = ({
  partners = [],
  onSelectPartner,
  onEditPartner,
  onApprovePartner,
  onRejectPartner,
  onOpenPartnerOnboarding,
  currentUserId = 'U1001',
  isHead = false,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'pending'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'leads' | 'conversion'>('name');
  const [searchTerm, setSearchTerm] = useState('');

  // Partner metrics
  const metrics = useMemo(() => {
    const activePartners = partners.filter(p => p.status === 'Active').length;
    const pendingPartners = partners.filter(
      p => p.status === 'Pending Manager' || p.status === 'Pending Head'
    ).length;
    const totalLeads = partners.reduce((sum, p) => sum + p.totalLeadsGenerated, 0);
    const totalConverted = partners.reduce((sum, p) => sum + p.leadsConverted, 0);
    const conversionRate = totalLeads > 0 ? Math.round((totalConverted / totalLeads) * 100) : 0;

    return {
      activePartners,
      pendingPartners,
      totalLeads,
      totalConverted,
      conversionRate,
      partnerCount: partners.length,
    };
  }, [partners]);

  // Filter and sort
  const filteredPartners = useMemo(() => {
    let filtered = partners.filter((partner) =>
      partner.status !== 'Draft' || isHead || partner.draftCreatedBy === currentUserId || partner.bdeUserId === currentUserId
    );

    // Status filter
    if (filterStatus === 'active') {
      filtered = filtered.filter(p => p.status === 'Active');
    } else if (filterStatus === 'pending') {
      filtered = filtered.filter(
        p => p.status === 'Pending Manager' || p.status === 'Pending Head'
      );
    }

    // Search filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(
        p =>
          p.businessName.toLowerCase().includes(q) ||
          p.partnerCode.toLowerCase().includes(q) ||
          p.ownerName.toLowerCase().includes(q)
      );
    }

    // Sorting
    return filtered.sort((a, b) => {
      if (sortBy === 'name') {
        return a.businessName.localeCompare(b.businessName);
      } else if (sortBy === 'leads') {
        return b.totalLeadsGenerated - a.totalLeadsGenerated;
      } else {
        const rateA = a.totalLeadsGenerated > 0 ? (a.leadsConverted / a.totalLeadsGenerated) * 100 : 0;
        const rateB = b.totalLeadsGenerated > 0 ? (b.leadsConverted / b.totalLeadsGenerated) * 100 : 0;
        return rateB - rateA;
      }
    });
  }, [partners, filterStatus, searchTerm, sortBy]);

  return (
    <div className="space-y-6">
      {/* FILTERS & SEARCH */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search by name, code, owner..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-200"
            />
          </div>

          {/* Status Filters */}
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-all ${
              filterStatus === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({metrics.partnerCount})
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-all ${
              filterStatus === 'active'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            Active ({metrics.activePartners})
          </button>
          <button
            onClick={() => setFilterStatus('pending')}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-all ${
              filterStatus === 'pending'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
          >
            Pending ({metrics.pendingPartners})
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {onOpenPartnerOnboarding && (
            <button
              onClick={onOpenPartnerOnboarding}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-all"
            >
              <Plus size={14} />
              Onboard Partner
            </button>
          )}
        </div>
      </div>

      {/* PARTNER TABLE */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/70 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-3 px-4 min-w-[220px]">Business Name</th>
                <th className="py-3 px-4 min-w-[120px]">Partner Code</th>
                <th className="py-3 px-4 min-w-[100px]">Type</th>
                <th className="py-3 px-4 min-w-[140px]">Owner</th>
                <th className="py-3 px-4 min-w-[100px] text-center">Leads Generated</th>
                <th className="py-3 px-4 min-w-[100px] text-center">Converted</th>
                <th className="py-3 px-4 min-w-[100px] text-center">Conversion</th>
                <th className="py-3 px-4 min-w-[100px]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPartners.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No partners found
                  </td>
                </tr>
              ) : (
                filteredPartners.map((partner) => {
                  const conversionRate =
                    partner.totalLeadsGenerated > 0
                      ? Math.round((partner.leadsConverted / partner.totalLeadsGenerated) * 100)
                      : 0;

                  return (
                    <tr key={partner.id} onClick={() => onSelectPartner?.(partner)} className="hover:bg-slate-50/70 transition-colors group cursor-pointer">
                      {/* Business Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Building2 size={14} className="text-slate-400" />
                          <div className="font-medium text-sm text-slate-900">
                            {partner.businessName}
                          </div>
                        </div>
                      </td>

                      {/* Partner Code */}
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700">
                        {partner.partnerCode}
                      </td>

                      {/* Type */}
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                          {partner.partnerType}
                        </span>
                      </td>

                      {/* Owner */}
                      <td className="py-3 px-4">
                        <div className="text-sm text-slate-700">{partner.ownerName}</div>
                        <div className="text-xs text-slate-500">{partner.ownerEmail}</div>
                      </td>

                      {/* Total Leads Generated */}
                      <td className="py-3 px-4 text-center">
                        <div className="font-semibold text-slate-900">{partner.totalLeadsGenerated}</div>
                      </td>

                      {/* Converted */}
                      <td className="py-3 px-4 text-center">
                        <div className="font-semibold text-emerald-600">{partner.leadsConverted}</div>
                      </td>

                      {/* Conversion Rate */}
                      <td className="py-3 px-4 text-center">
                        <div className="font-semibold text-slate-900">{conversionRate}%</div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            partner.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : partner.status === 'Draft'
                              ? 'bg-slate-50 text-slate-700 border-slate-200'
                              : partner.status === 'Pending Head' || partner.status === 'Pending Manager'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-red-50 text-red-800 border-red-200'
                          }`}
                        >
                          {partner.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
