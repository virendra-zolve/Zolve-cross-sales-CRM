import React, { useMemo } from 'react';
import { StudentLead, Partner, TeamMember } from '../types';
import { LeadTable } from './LeadTable';

interface HeadDashboardProps {
  leads: StudentLead[];
  partners?: Partner[];
  teamMembers?: TeamMember[];
  onViewAllLeads?: () => void;
  onViewTeamManagement?: () => void;
  onViewPartnerManagement?: () => void;
}

export const HeadDashboard: React.FC<HeadDashboardProps> = ({
  leads,
  partners = [],
  teamMembers = [],
  onViewAllLeads,
  onViewTeamManagement,
  onViewPartnerManagement,
}) => {
  // Executive-level metrics use the scoped records provided by App.
  const metrics = useMemo(() => {
    const filteredLeads = leads;
    const filteredPartners = partners;
    const filteredTeamMembers = teamMembers;

    const totalLeads = filteredLeads.length;
    const activeLeads = filteredLeads.filter(l => l.leadStatus === 'Active').length;
    const closedLeads = filteredLeads.filter(l => l.leadStatus === 'Closed').length;
    const qualifiedLeads = filteredLeads.filter(l => l.qualificationStatus === 'Qualified').length;
    const atRisk = filteredLeads.filter(l => l.kpiStatus === 'Overdue' || l.escalationStatus === 'Escalated').length;
    
    const conversionRate = totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0;
    const qualificationRate = totalLeads > 0 ? Math.round((qualifiedLeads / totalLeads) * 100) : 0;
    const activeRate = totalLeads > 0 ? Math.round((activeLeads / totalLeads) * 100) : 0;

    // Team metrics
    const activeTeamMembers = filteredTeamMembers.filter(m => m.status === 'Active').length;
    const pendingTeamMembers = filteredTeamMembers.filter(m => m.status === 'Pending Approval').length;
    const avgTeamCapacity = filteredTeamMembers.length > 0 
      ? Math.round(filteredTeamMembers.reduce((acc, m) => acc + m.capacityPercent, 0) / filteredTeamMembers.length) 
      : 0;

    // Partner metrics
    const activePartners = filteredPartners.filter(p => p.status === 'Active').length;
    const pendingPartners = filteredPartners.filter(p => p.status === 'Pending Manager' || p.status === 'Pending Head').length;

    // Product breakdown
    const productMetrics: Record<string, { count: number; qualified: number }> = {};
    filteredLeads.forEach(lead => {
      lead.productOpportunities.forEach(prod => {
        if (!productMetrics[prod.product]) {
          productMetrics[prod.product] = { count: 0, qualified: 0 };
        }
        productMetrics[prod.product].count++;
        if (lead.qualificationStatus === 'Qualified') {
          productMetrics[prod.product].qualified++;
        }
      });
    });

    return {
      totalLeads,
      activeLeads,
      closedLeads,
      qualifiedLeads,
      atRisk,
      conversionRate,
      qualificationRate,
      activeRate,
      teamCount: filteredTeamMembers.length,
      activeTeamMembers,
      pendingTeamMembers,
      avgTeamCapacity,
      partnerCount: filteredPartners.length,
      activePartners,
      pendingPartners,
      productMetrics,
    };
  }, [leads, partners, teamMembers]);

  return (
    <div className="space-y-6">
      {/* BUSINESS METRICS AT TOP */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Commission</div>
          <div className="text-3xl font-bold text-slate-900 mt-2">₹44.2L</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Pipeline</div>
          <div className="text-3xl font-bold text-slate-900 mt-2">₹2.09 Cr</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Pending to Partners</div>
          <div className="text-3xl font-bold text-slate-900 mt-2">₹15.8L</div>
        </div>
      </div>

      {/* TEAM LEVEL PERFORMANCE */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="mb-4 font-bold text-slate-900">Team Performance Overview</h3>
        <LeadTable
          mode="team"
          leads={leads}
          teamMembers={teamMembers}
          onSelectLead={() => undefined}
          onSelectTeamMember={onViewTeamManagement ? undefined : undefined}
          enableColumnFilter
        />
      </div>

      {/* PRODUCT LEVEL BUSINESS METRICS */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
        <h3 className="font-bold text-slate-900 mb-4">Product-Level Business Metrics</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Education Loan */}
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-600 uppercase mb-2">Education Loan</div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Disbursed</span>
                <span className="font-bold text-slate-900">₹2.4 Cr</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Commission</span>
                <span className="font-bold text-emerald-600">₹18.2L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Pipeline</span>
                <span className="font-bold text-blue-600">₹95L</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
                24 active leads
              </div>
            </div>
          </div>

          {/* Bank Account */}
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-600 uppercase mb-2">Bank Account</div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Activated</span>
                <span className="font-bold text-slate-900">₹1.8 Cr</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Commission</span>
                <span className="font-bold text-emerald-600">₹8.1L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Pipeline</span>
                <span className="font-bold text-blue-600">₹52L</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
                18 active leads
              </div>
            </div>
          </div>

          {/* Credit Card */}
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-600 uppercase mb-2">Credit Card</div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Issued</span>
                <span className="font-bold text-slate-900">₹87L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Commission</span>
                <span className="font-bold text-emerald-600">₹12.5L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Pipeline</span>
                <span className="font-bold text-blue-600">₹34L</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
                15 active leads
              </div>
            </div>
          </div>

          {/* Insurance */}
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-600 uppercase mb-2">Insurance</div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Premium Collected</span>
                <span className="font-bold text-slate-900">₹45L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Commission</span>
                <span className="font-bold text-emerald-600">₹5.4L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Pipeline</span>
                <span className="font-bold text-blue-600">₹28L</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
                12 active leads
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* QUICK STATS */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-slate-900">{metrics.totalLeads}</div>
          <div className="text-xs text-slate-600 mt-1">Total Pipeline</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-emerald-600">{metrics.teamCount}</div>
          <div className="text-xs text-slate-600 mt-1">Team Members</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-amber-600">{metrics.partnerCount}</div>
          <div className="text-xs text-slate-600 mt-1">Partners</div>
        </div>
      </div>
    </div>
  );
};
