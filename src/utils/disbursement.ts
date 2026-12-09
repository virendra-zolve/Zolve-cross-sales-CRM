import { EducationLoanProfile, LenderName, LenderStageStatus, LenderTransition, LoanTranche } from '../types';
import { parseAmount } from './money';

export type ActorRole = 'rm' | 'bde' | 'manager' | 'head';
export interface Actor { name: string; role: ActorRole }

export const LENDER_STATUSES: Exclude<LenderStageStatus, 'Closed'>[] = ['Doc Pending', 'Logged In', 'Sanctioned', 'PF Paid', 'Disbursed', 'Rejected'];
/** Lenders in these statuses sit in the Closed group and can be reopened. */
export const INACTIVE_STATUSES: LenderStageStatus[] = ['Closed', 'Rejected'];
/** Once a lender reaches one of these, every other lender on the loan is closed. */
export const CLOSING_STATUSES: LenderStageStatus[] = ['PF Paid', 'Disbursed'];

const transition = (lender: LenderName, from: LenderStageStatus | null, to: LenderStageStatus, actor: string, at: string, reason: string): LenderTransition => ({
  id: `lt_${lender}_${at}_${to}`, lender, from, to, by: actor, at, reason,
});

/** Sets a lender's status. Moving to PF Paid or Disbursed closes all other lenders (any status) and logs each change. */
export function changeLenderStatus(profile: EducationLoanProfile, lender: LenderName, to: LenderStageStatus, actor: string, now = new Date().toISOString()): EducationLoanProfile {
  const map = { ...(profile.lenderStatusMap || {}) };
  const closedFrom = { ...(profile.lenderClosedFrom || {}) };
  const log = [...(profile.lenderTransitions || [])];
  const from = map[lender] ?? 'Doc Pending';
  if (from === to) return profile;
  map[lender] = to;
  delete closedFrom[lender];
  // A rejected lender remembers where it was, so Reopen can put it back.
  if (to === 'Rejected') closedFrom[lender] = from === 'Closed' ? (profile.lenderClosedFrom?.[lender] ?? 'Doc Pending') : from;
  log.push(transition(lender, from, to, actor, now, 'Status updated'));
  if (CLOSING_STATUSES.includes(to)) {
    (profile.lendersAppliedTo || []).filter((other) => other !== lender).forEach((other) => {
      const previous = map[other] ?? 'Doc Pending';
      if (INACTIVE_STATUSES.includes(previous)) return;
      map[other] = 'Closed';
      closedFrom[other] = previous;
      log.push(transition(other, previous, 'Closed', 'System', now, `${lender} moved to ${to}`));
    });
  }
  return { ...profile, lenderStatusMap: map, lenderClosedFrom: closedFrom, lenderTransitions: log };
}

/** Reopens a closed or rejected lender at the status it held before. */
export function reopenLender(profile: EducationLoanProfile, lender: LenderName, actor: string, now = new Date().toISOString()): EducationLoanProfile {
  const current = (profile.lenderStatusMap || {})[lender];
  if (!current || !INACTIVE_STATUSES.includes(current)) return profile;
  const restored = (profile.lenderClosedFrom || {})[lender] ?? 'Doc Pending';
  const closedFrom = { ...(profile.lenderClosedFrom || {}) };
  delete closedFrom[lender];
  return {
    ...profile,
    lenderStatusMap: { ...(profile.lenderStatusMap || {}), [lender]: restored },
    lenderClosedFrom: closedFrom,
    lenderTransitions: [...(profile.lenderTransitions || []), transition(lender, current, restored, actor, now, 'Reopened')],
  };
}

export const ordinal = (n: number) => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] || 'th'}`;
};

/** Tranche numbers are never reused, so a rejected tranche keeps its number. */
export const nextTrancheNumber = (tranches: LoanTranche[]) => tranches.reduce((max, t) => Math.max(max, t.trancheNumber), 0) + 1;

export function disbursementTotals(profile: Pick<EducationLoanProfile, 'sanctionedAmount' | 'tranches'>) {
  const sanctioned = parseAmount(profile.sanctionedAmount);
  const sum = (status: LoanTranche['status']) => profile.tranches.filter((t) => t.status === status).reduce((total, t) => total + parseAmount(t.amount), 0);
  const disbursed = sum('Disbursed');
  const pending = sum('Pending Approval');
  return { sanctioned, disbursed, pending, remaining: Math.max(0, sanctioned - disbursed - pending) };
}

/** Validates a new tranche: positive, and approved plus pending plus this one must stay within the sanctioned amount. */
export function validateTranche(profile: Pick<EducationLoanProfile, 'sanctionedAmount' | 'tranches'>, amount: number): string | null {
  if (!(amount > 0)) return 'Enter a tranche amount greater than zero.';
  const { sanctioned, disbursed, pending } = disbursementTotals(profile);
  if (disbursed + pending + amount > sanctioned) return 'Total disbursed cannot be more than the sanctioned amount.';
  return null;
}

/** The Head can approve anything. A Manager can approve anything except their own submission. Everyone else cannot approve. */
export function canReview(actor: Actor, submittedBy?: string): boolean {
  if (actor.role === 'head') return true;
  if (actor.role === 'manager') return submittedBy !== actor.name;
  return false;
}
