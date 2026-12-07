import { describe, it, expect } from 'vitest';
import {
  initialProfileValues,
  validateProfileStep,
  firstInvalidStep,
  generatePartnerCode,
  buildPartnerFromProfile,
  buildDraftFromSignup,
  findBdeByCode,
  normalizePhone,
  CHECKER_ONE,
} from '../../components/partner-portal/partnerProfile';

const account = { phone: '9876543210', email: 'asha@acme.in', name: 'Asha Rao', company: 'Acme Edu', website: 'www.acme.in' };

const validValues = () => ({
  ...initialProfileValues(account),
  partnerCountry: 'India', partnerType: 'Education Loan', partnerScale: 'Single Branch', panNumber: 'ABCDE1234F',
  reg: { line1: '1 MG Road', line2: '', city: 'Bengaluru', state: 'Karnataka', pincode: '560001', country: 'India' },
  docs: { PAN: 'pan.pdf' }, products: ['Education Loan'],
});

describe('partner profile', () => {
  it('pre-fills the form from the signup details', () => {
    const v = initialProfileValues(account);
    expect(v.ownerName).toBe('Asha Rao');
    expect(v.legalBusinessName).toBe('Acme Edu');
  });

  it('flags required fields and PAN format', () => {
    const errors = validateProfileStep(initialProfileValues(account), 0);
    expect(errors.partnerType).toBeDefined();
    expect(errors.panNumber).toBeDefined();
    expect(errors['reg.line1']).toBeDefined();
  });

  it('requires an office type for multi-branch partners and a PAN document', () => {
    const v = { ...validValues(), partnerScale: 'Franchise' };
    expect(validateProfileStep(v, 0).officeType).toBeDefined();
    expect(validateProfileStep({ ...validValues(), docs: {} }, 2)['doc.PAN']).toBeDefined();
  });

  it('requires at least one product to sell and keeps the choice on the partner', () => {
    expect(validateProfileStep({ ...validValues(), products: [] }, 1).products).toBeDefined();
    const p = buildPartnerFromProfile({ ...validValues(), products: ['Education Loan', 'Insurance'] }, account, 'self_2', '2026-01-01T00:00:00.000Z');
    expect(p.requestedProducts).toEqual(['Education Loan', 'Insurance']);
    expect(p.eligibleProducts).toEqual([]);
  });
  it('accepts a complete profile', () => {
    expect(firstInvalidStep(validValues())).toBe(-1);
  });

  it('builds a partner awaiting review with no code, BDE or commission', () => {
    const p = buildPartnerFromProfile(validValues(), account, 'self_1', '2026-01-01T00:00:00.000Z');
    expect(p.status).toBe('Pending Head');
    expect(p.partnerCode).toBe('');
    expect(p.bdeUserId).toBe('');
    expect(p.commissions).toEqual([]);
    expect(p.sourceCode).toBe('PARTNER_SELF_SIGNUP');
    expect(p.documents[0].type).toBe('PAN');
  });

  it('generates the next partner code', () => {
    expect(generatePartnerCode([])).toBe('PART_00001');
    expect(generatePartnerCode([{ partnerCode: 'PART_00103' }, { partnerCode: 'KC_X' }, { partnerCode: '' }])).toBe('PART_00104');
  });

  it('matches a BDE by referral code and ignores unknown codes', () => {
    expect(findBdeByCode('bde002')?.id).toBe('bde_002');
    expect(findBdeByCode('WHATEVER')).toBeUndefined();
    expect(findBdeByCode('')).toBeUndefined();
  });

  it('normalizes phone numbers', () => {
    expect(normalizePhone('+91 98765-43210')).toBe('9876543210');
  });

  it('saves the signup as a draft under the BDE, or under Checker 1 (the Manager) when there is no BDE code', () => {
    const bdeDraft = buildDraftFromSignup(account, 'self_1', { id: 'bde_001', name: 'BDE User', managerId: 'mgr_001', role: 'maker' });
    expect(bdeDraft.status).toBe('Draft');
    expect(bdeDraft.bdeUserId).toBe('bde_001');
    expect(bdeDraft.draftCreatedBy).toBe('bde_001');
    const checkerDraft = buildDraftFromSignup(account, 'self_2', { ...CHECKER_ONE, managerId: CHECKER_ONE.id, managerName: CHECKER_ONE.name, role: 'checker1' });
    expect(checkerDraft.bdeUserId).toBe('');
    expect(checkerDraft.draftCreatedBy).toBe(CHECKER_ONE.id);
    expect(checkerDraft.managerName).toBe('Manager Virendra');
  });

  it('submitting the profile keeps the draft id and owner, and goes to the manager when there is one', () => {
    const draft = buildDraftFromSignup(account, 'self_1', { id: 'bde_001', name: 'BDE User', managerId: 'mgr_001' });
    const submitted = buildPartnerFromProfile(validValues(), account, draft.id, undefined, draft);
    expect(submitted.id).toBe('self_1');
    expect(submitted.bdeUserId).toBe('bde_001');
    expect(submitted.status).toBe('Pending Manager');
    expect(submitted.draftCreatedBy).toBeUndefined();
  });
});
