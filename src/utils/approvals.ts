// Payment approvals: every product sale and disbursement tranche an RM submits goes to a checker
// (Manager = Checker 1, Head = Checker 2). One approval is enough.
import { ActivityItem, EducationLoanProfile, LoanTranche, ProductOpportunity, StudentLead } from '../types';
import { Actor } from './disbursement';
import { currencyOf, formatMoney, parseAmount } from './money';
import { ordinal } from './disbursement';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Sent Back';
export type ApprovalDecision = 'approve' | 'reject' | 'review';

export interface ApprovalRequest {
  /** `tranche:<leadId>:<trancheId>` or `sale:<leadId>:<opportunityId>` */
  id: string;
  kind: 'tranche' | 'sale';
  leadId: string;
  studentName: string;
  product: string;
  amount?: string;
  /** e.g. "Disbursement · 4th tranche (Credila)" or "eSIM sale" */
  reason: string;
  submittedBy: string;
  submittedAt?: string;
  status: ApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  note?: string;
  trancheId?: string;
  opportunityId?: string;
}

const trancheStatus = (tranche: LoanTranche): ApprovalStatus | null => {
  if (!tranche.submittedBy) return null; // seeded history that never went through maker-checker
  if (tranche.status === 'Pending Approval') return 'Pending';
  if (tranche.status === 'Disbursed') return 'Approved';
  if (tranche.status === 'Rejected') return 'Rejected';
  if (tranche.status === 'Sent Back') return 'Sent Back';
  return null;
};

/** All requests found on the given leads, newest first. */
export function collectApprovals(leads: StudentLead[]): ApprovalRequest[] {
  const requests: ApprovalRequest[] = [];
  leads.forEach((lead) => {
    (lead.loanProfile?.tranches || []).forEach((tranche) => {
      const status = trancheStatus(tranche);
      if (!status) return;
      requests.push({
        id: `tranche:${lead.id}:${tranche.id}`, kind: 'tranche', leadId: lead.id, studentName: lead.studentName,
        product: 'Education Loan', amount: tranche.amount,
        reason: `Disbursement · ${ordinal(tranche.trancheNumber)} tranche${tranche.lender ? ` (${tranche.lender})` : ''}`,
        submittedBy: tranche.submittedBy as string, submittedAt: tranche.submittedAt, status,
        reviewedBy: tranche.reviewedBy, reviewedAt: tranche.reviewedAt, note: tranche.rejectionReason || tranche.reviewNote,
        trancheId: tranche.id,
      });
    });
    lead.productOpportunities.forEach((opportunity) => {
      const approval = opportunity.saleApproval;
      if (!approval || opportunity.product === 'Education Loan') return;
      requests.push({
        id: `sale:${lead.id}:${opportunity.id}`, kind: 'sale', leadId: lead.id, studentName: lead.studentName,
        product: opportunity.product, amount: opportunity.amount, reason: `${opportunity.product} sale`,
        submittedBy: approval.submittedBy, submittedAt: approval.submittedAt, status: approval.status,
        reviewedBy: approval.reviewedBy, reviewedAt: approval.reviewedAt, note: approval.rejectionReason || approval.reviewNote,
        opportunityId: opportunity.id,
      });
    });
  });
  return requests.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
}

const activity = (actor: string, title: string, description: string, now: string): ActivityItem =>
  ({ id: `act_${now}_${Math.random().toString(36).slice(2, 6)}`, timestamp: now, actor, type: 'system', title, description } as ActivityItem);

const VERB: Record<ApprovalDecision, string> = { approve: 'approved', reject: 'rejected', review: 'sent back for review' };

export interface DecisionResult {
  lead: StudentLead;
  approvedTranche?: LoanTranche;
  approvedOpportunity?: ProductOpportunity;
}

/** Applies a checker's decision to the lead. `note` is required for reject and review. */
export function applyDecision(lead: StudentLead, request: ApprovalRequest, decision: ApprovalDecision, actor: Actor, note?: string, now = new Date().toISOString()): DecisionResult {
  const reviewed = { reviewedBy: actor.name, reviewedAt: now };
  if (request.kind === 'tranche' && lead.loanProfile) {
    const profile = lead.loanProfile;
    const target = profile.tranches.find((t) => t.id === request.trancheId);
    if (!target || target.status !== 'Pending Approval') return { lead };
    const next: LoanTranche = decision === 'approve'
      ? { ...target, ...reviewed, status: 'Disbursed', disbursedDate: new Date(now).toLocaleDateString('en-GB'), rejectionReason: undefined, reviewNote: undefined }
      : decision === 'reject'
        ? { ...target, ...reviewed, status: 'Rejected', rejectionReason: note }
        : { ...target, ...reviewed, status: 'Sent Back', reviewNote: note };
    const tranches = profile.tranches.map((t) => (t.id === target.id ? next : t));
    let updatedProfile: EducationLoanProfile = { ...profile, tranches };
    let opportunities = lead.productOpportunities;
    if (decision === 'approve') {
      const disbursed = tranches.filter((t) => t.status === 'Disbursed').reduce((sum, t) => sum + parseAmount(t.amount), 0);
      const sanctioned = parseAmount(profile.sanctionedAmount);
      updatedProfile = {
        ...updatedProfile,
        disbursedAmount: formatMoney(disbursed, currencyOf(profile.sanctionedAmount)),
        loanStage: sanctioned > 0 && disbursed >= sanctioned ? 'Fully Disbursed' : 'Partially Disbursed',
      };
      opportunities = opportunities.map((p) => (p.product === 'Education Loan' ? { ...p, status: 'Completed / Sold' as const } : p));
    }
    const updated: StudentLead = {
      ...lead, loanProfile: updatedProfile, productOpportunities: opportunities, lastActionAt: now, lastActionBy: actor.name,
      activities: [activity(actor.name, `Disbursement ${VERB[decision]}`, `${ordinal(target.trancheNumber)} tranche, ${target.amount}, ${VERB[decision]} by ${actor.name}${note ? `: ${note}` : ''}.`, now), ...lead.activities],
    };
    return { lead: updated, approvedTranche: decision === 'approve' ? next : undefined };
  }
  if (request.kind === 'sale') {
    const opportunity = lead.productOpportunities.find((p) => p.id === request.opportunityId);
    if (!opportunity?.saleApproval || opportunity.saleApproval.status !== 'Pending') return { lead };
    const approval = opportunity.saleApproval;
    const next: ProductOpportunity = {
      ...opportunity,
      saleApproval: decision === 'approve'
        ? { ...approval, ...reviewed, status: 'Approved', rejectionReason: undefined, reviewNote: undefined }
        : decision === 'reject'
          ? { ...approval, ...reviewed, status: 'Rejected', rejectionReason: note }
          : { ...approval, ...reviewed, status: 'Sent Back', reviewNote: note },
    };
    const updated: StudentLead = {
      ...lead, productOpportunities: lead.productOpportunities.map((p) => (p.id === opportunity.id ? next : p)), lastActionAt: now, lastActionBy: actor.name,
      activities: [activity(actor.name, `${opportunity.product} sale ${VERB[decision]}`, `${opportunity.product} marked sold by ${approval.submittedBy}; ${VERB[decision]} by ${actor.name}.${note ? ` Note: ${note}` : ''}`, now), ...lead.activities],
    };
    return { lead: updated, approvedOpportunity: decision === 'approve' ? next : undefined };
  }
  return { lead };
}

// Mock OTP for approvals; matches the partner portal demo code.
export const APPROVAL_DEMO_OTP = '123456';
export const verifyApprovalOtp = (code: string) => code.trim() === APPROVAL_DEMO_OTP;
