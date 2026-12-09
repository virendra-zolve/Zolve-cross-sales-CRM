// Field options, lenders and document lists for the education loan application.
// Values and labels are copied from the app's dynamic form JSONs (edu-loan-university-details,
// edu_loan_loan_details, edu_loan_lender_selection, edu_loan_personal_details1a/1b/2,
// edu_loan_academic_details1/2, edu_loan_parent_details, edu_loan_co_applicant_details, edu_loan_doc_upload).

export interface Option { value: string; label: string }
const o = (value: string, label: string): Option => ({ value, label });

export const FIELD_OF_STUDY = [o('cs', 'Computer Science'), o('mba', 'Business Administration'), o('engineering', 'Engineering'), o('data_science', 'Data Science'), o('other', 'Other')];
export const INTAKE_SEASON = [o('fall', 'Fall'), o('spring', 'Spring'), o('summer', 'Summer')];
export const DEGREE_TYPE = [o('masters', 'Masters'), o('phd', 'PhD'), o('bachelors', 'Bachelors')];
export const MAX_UNIVERSITIES = 5;

export const LOAN_TYPE = [o('collateral_loan', 'Collateral'), o('non_collateral_loan', 'Non-collateral')];
export const HAS_COAPPLICANT = [o('yes', 'Yes'), o('no', 'No'), o('maybe', 'Maybe')];

export const MARITAL_STATUS = [o('single', 'Single'), o('married', 'Married')];
export const EMPLOYMENT_STATUS = [o('salaried', 'Salaried'), o('self_employed', 'Self-Employed'), o('not_employed', 'Not employed yet')];
/** Personal Details 2 is shown only for these employment statuses. */
export const EMPLOYED = ['salaried', 'self_employed'];
export const WORK_EXPERIENCE = [o('1_3_years', '1-3 Years'), o('3_6_years', '3-6 Years'), o('more_than_6_years', 'More than 6 Years'), o('not_applicable', 'Not applicable')];
export const MONTHLY_INCOME = [o('above_5l', 'More than 5 Lakhs'), o('3l_5l', '3 Lakhs - 5 Lakhs'), o('1l_3l', '1 Lakh - 3 Lakhs'), o('below_1l', 'Less than 1 Lakh')];

export const HIGHEST_QUALIFICATION = [o('under_graduate', 'Under graduate'), o('graduate', 'Graduate'), o('post_graduate', 'Post graduate')];
export const YES_NO = [o('yes', 'Yes'), o('no', 'No')];
export const GRADUATION_YEARS = Array.from({ length: 31 }, (_, i) => String(2000 + i)).map((y) => o(y, y));
export const BACKLOGS = ['0', '1', '2', '3', '4', '5+'].map((b) => o(b, b));

export const CO_RELATIONSHIP = [o('father', 'Father'), o('mother', 'Mother'), o('brother', 'Brother'), o('sister', 'Sister'), o('others', 'Others')];
export const CO_EMPLOYMENT_STATUS = [o('salaried', 'Salaried'), o('self_employed', 'Self-Employed'), o('retired', 'Retired')];
export const CO_CREDIT_SCORE = [o('above_850', 'Greater than 850'), o('750_850', '850 - 750'), o('650_750', '750 - 650'), o('below_650', 'Below 650')];
export const MAX_COAPPLICANTS = 3;

export const labelOf = (options: Option[], value?: string) => options.find((item) => item.value === value)?.label || '';

export const isPan = (value: string) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value);
export const isAadhaar = (value: string) => /^\d{12}$/.test(value);
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const isIndianPhone = (value: string) => /^[6-9]\d{9}$/.test(value.replace(/\D/g, '').slice(-10));

/** Lenders offered on the Lender Selection screen, with the details shown there. */
export interface LenderOffer { key: string; title: string; icon: string; upto: string; interestRate: string; processingFee: string; approvalTime: string }
export const LENDER_OFFERS: LenderOffer[] = [
  { key: 'idfc', title: 'IDFC', icon: 'https://static.zolve.com/webapp/png/oct/idfc.png', upto: 'INR 2 Crore', interestRate: '9.95% - 12%', processingFee: '0.5 - 1%', approvalTime: '7 days' },
  { key: 'icici', title: 'ICICI', icon: 'https://static.zolve.com/images/icons/eduloan/icici.png', upto: 'INR 2 Crore', interestRate: '9.50% - 13.50%', processingFee: '0.75 - 1%', approvalTime: '10 days' },
  { key: 'prodigy', title: 'Prodigy', icon: 'https://static.zolve.com/images/lenders-list/prodigy.png', upto: 'USD 200K', interestRate: '10.5% - 14%', processingFee: '100USD + 5%', approvalTime: '7 days' },
  { key: 'union_bank', title: 'Union Bank', icon: 'https://static.zolve.com/webapp/png/oct/union-bank.png', upto: 'INR 1.5 Crore', interestRate: '8.5% - 11.15%', processingFee: 'INR 10,000', approvalTime: '25 days' },
  { key: 'yes_bank', title: 'Yes Bank', icon: 'https://static.zolve.com/webapp/png/oct/yes-bank.png', upto: 'INR 1.5 Crore', interestRate: '9.75% - 13%', processingFee: '0.75 - 1%', approvalTime: '14 days' },
  { key: 'tata_capital', title: 'TATA Capital', icon: 'https://static.zolve.com/webapp/png/oct/tata.png', upto: 'INR 1.5 Crore', interestRate: '10% - 13%', processingFee: '0.85 - 1%', approvalTime: '7 days' },
  { key: 'credilla', title: 'Credila', icon: 'https://static.zolve.com/logos-webapp/hdfc-credilla-logo.png', upto: 'INR 1.5 Crore', interestRate: '10.50% - 13%', processingFee: '1%', approvalTime: '7 days' },
  { key: 'avanse', title: 'Avanse', icon: 'https://static.zolve.com/webapp/png/oct/avanse.png', upto: 'INR 1.5 Crore', interestRate: '10.50% - 13%', processingFee: '1%', approvalTime: '7 days' },
  { key: 'incred', title: 'Incred', icon: 'https://static.zolve.com/webapp/png/oct/incred-finance.png', upto: 'INR 1.5 Crore', interestRate: '11.5% - 13.5%', processingFee: '0.75 - 1%', approvalTime: '5 days' },
  { key: 'poonawalla', title: 'Poonawala', icon: 'https://static.zolve.com/webapp/png/oct/poonawala.png', upto: 'INR 1.5 Crore', interestRate: '9.95% - 12%', processingFee: '0.5 - 1%', approvalTime: '7 days' },
  { key: 'auxilo', title: 'Auxilo', icon: 'https://static.zolve.com/webapp/png/oct/auxilo.png', upto: 'INR 1 Crore', interestRate: '9.95% - 12%', processingFee: '0.5 - 1%', approvalTime: '7 days' },
  { key: 'axis_bank', title: 'Axis Bank', icon: 'https://static.zolve.com/webapp/png/oct/axis.png', upto: 'INR 1 Crore', interestRate: '9.95% - 12%', processingFee: '0.5 - 1%', approvalTime: '7 days' },
  { key: 'mpower', title: 'Mpower', icon: 'https://static.zolve.com/images/lenders-list/mpower.png', upto: 'USD 200K', interestRate: '9.95% - 14%', processingFee: '0.5 - 1%', approvalTime: '7 days' },
  { key: 'leap', title: 'Leap', icon: 'https://static.zolve.com/images/lenders-list/leap.png', upto: 'USD 200K', interestRate: '9.95% - 12%', processingFee: '0.5 - 1%', approvalTime: '7 days' },
];
export const lenderOffer = (name: string) => LENDER_OFFERS.find((item) => item.title.toLowerCase() === name.toLowerCase());

/** Documents from edu_loan_doc_upload. */
export interface DocItem { key: string; label: string }
export interface DocSection { title: string; documents: DocItem[] }
const d = (key: string, label: string): DocItem => ({ key, label });
export const STUDENT_DOC_SECTIONS: DocSection[] = [
  { title: 'Your KYC', documents: [
    d('student_pan', 'PAN Card'), d('student_aadhaar', 'Aadhaar Card (both sides)'), d('student_passport', 'Passport (first & last page)'),
    d('student_passport_photo', 'Passport size photo'), d('student_salary_slips', 'Salary slips (last 3 months)'),
    d('student_bank_statement', 'Bank statement (last 6 months)'), d('student_itr', 'ITR / Form 16 (last 2 years)'),
  ] },
  { title: 'University & Academics', documents: [
    d('student_admit_letter', 'University Admit Letter (if received)'), d('student_entrance_scorecard', 'Entrance Score Card (GRE / TOEFL / IELTS)'),
    d('student_marksheets', '10th, 12th & Diploma/Degree mark-sheets (all semesters)'),
  ] },
];
export const PARENT_DOC_SECTIONS: DocSection[] = [
  { title: 'Mandatory KYC', documents: [d('parent_pan', 'PAN Card'), d('parent_aadhaar', 'Aadhaar Card')] },
];
const ELECTRICITY = d('coapplicant_electricity_bill', 'Latest electricity bill');
/** Sections shown for one co-applicant, following the form's render conditions. */
export function coApplicantDocSections(relationship?: string, employment?: string): DocSection[] {
  const sections: DocSection[] = [];
  if (relationship !== 'father' && relationship !== 'mother') {
    sections.push({ title: 'Mandatory KYC', documents: [d('coapplicant_pan', 'PAN Card'), d('coapplicant_aadhaar', 'Aadhaar Card')] });
  }
  if (employment === 'salaried') sections.push({ title: 'Income (Salaried)', documents: [d('coapplicant_salary_slips', 'Salary slips (last 3 months)'), d('coapplicant_bank_statement', 'Salary A/C bank statement (6 months)'), d('coapplicant_itr', 'ITR / Form 16 (last 2 years)'), ELECTRICITY] });
  if (employment === 'self_employed') sections.push({ title: 'Income (Self Employed)', documents: [d('coapplicant_itr_self', 'ITR with computation, P&L A/c & Balance sheet (last 2 years)'), d('coapplicant_business_proof', 'Business registration proof (Udyog Aadhaar / GST)'), d('coapplicant_bank_statement_self', 'Bank statement (6 months - current & savings)'), ELECTRICITY] });
  if (employment === 'retired') sections.push({ title: 'Income (Retired)', documents: [d('coapplicant_pension_slips', 'Latest 3 months Pension slip'), d('coapplicant_pension_order', 'Pension Order'), d('coapplicant_pension_bank_statement', 'From last 8 months to till date pension Crediting Bank A/C Statement'), ELECTRICITY] });
  return sections;
}
