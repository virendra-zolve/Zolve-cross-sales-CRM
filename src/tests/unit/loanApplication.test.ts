import { describe, it, expect } from 'vitest';
import { coApplicantDocSections, isAadhaar, isPan } from '../../config/eduLoanForm';
import { defaultApplication, documentGroups } from '../../components/LoanApplicationForm';

const lead = { studentName: 'Aarav Kumar Sharma', intake: 'Fall 2026', finalUniversity: 'Columbia University', universitiesOfInterest: ['NYU'] } as any;

describe('loan application', () => {
  it('pre-fills names, university and the legacy co-applicant', () => {
    const app = defaultApplication(lead, { loanType: 'Unsecured (No Collateral)', coApplicantName: 'Rajesh Sharma', coApplicantRelation: 'Father', coApplicantCreditScore: 785 });
    expect(app.first_name).toBe('Aarav');
    expect(app.last_name).toBe('Kumar Sharma');
    expect(app.universities[0]).toMatchObject({ university_name: 'Columbia University', intake_season: 'fall' });
    expect(app.loan_type).toBe('non_collateral_loan');
    expect(app.has_coapplicant).toBe('yes');
    expect(app.coapplicants[0]).toMatchObject({ co_first_name: 'Rajesh', co_relationship: 'father', co_credit_score: '750_850' });
  });
  it('asks co-applicant KYC only when not a parent, and income documents by employment', () => {
    expect(coApplicantDocSections('father', 'salaried').map((s) => s.title)).toEqual(['Income (Salaried)']);
    expect(coApplicantDocSections('brother', 'retired').map((s) => s.title)).toEqual(['Mandatory KYC', 'Income (Retired)']);
    expect(coApplicantDocSections('sister', undefined).map((s) => s.title)).toEqual(['Mandatory KYC']);
  });
  it('drops co-applicant document groups when there is no co-applicant', () => {
    const app = { ...defaultApplication(lead, { coApplicantName: 'A B' }), has_coapplicant: 'no' };
    expect(documentGroups(app).map((g) => g.id)).toEqual(['student', 'parent']);
  });
  it('validates PAN and Aadhaar', () => {
    expect(isPan('ABCDE1234F')).toBe(true);
    expect(isPan('ABCD1234F')).toBe(false);
    expect(isAadhaar('123456789012')).toBe(true);
    expect(isAadhaar('12345')).toBe(false);
  });
});
