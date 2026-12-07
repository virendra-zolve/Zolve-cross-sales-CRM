// Pure helpers for the partner self-service "Complete your profile" flow.

import { Partner } from '../../types';

export interface ProfileContact { name: string; designation: string; email: string; phone: string }
export interface ProfileAddress { line1: string; line2: string; city: string; state: string; pincode: string; country: string }

export interface ProfileValues {
  legalBusinessName: string;
  partnerCountry: string;
  partnerUserType: string;
  partnerType: string;
  partnerScale: string;
  officeType: string;
  panNumber: string;
  cin: string;
  gstNumber: string;
  accountOwnerName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountType: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  contactSame: boolean;
  contacts: ProfileContact[];
  reg: ProfileAddress;
  opSame: boolean;
  op: ProfileAddress;
  products: string[];
  potential: Array<{ country: string; n: string }>;
  docs: Record<string, string>;
}

export interface PartnerAccount {
  /** Verified mobile number: the login identity (OTP). */
  phone: string;
  email: string;
  name: string;
  designation?: string;
  company?: string;
  website?: string;
  referral?: string;
  heardAbout?: string;
  /** Set once a profile has been submitted (or matched to an existing partner record). */
  partnerId?: string;
}

// Mock OTP: every verification code is the same in this demo.
export const DEMO_OTP = '123456';

/** BDEs a partner can reference through the referral code. */
export const BDE_DIRECTORY = [
  { id: 'bde_001', name: 'BDE User', code: 'BDE001' },
  { id: 'bde_002', name: 'BDE User 2', code: 'BDE002' },
  { id: 'bde_003', name: 'BDE User 3', code: 'BDE003' },
];
/**
 * Maker-checker roles: RM and BDE are makers, the Manager is Checker 1 and the Head is Checker 2.
 * A signup without a valid BDE code is saved as a draft under Checker 1 (the Manager).
 */
export const CHECKER_ONE = { id: 'mgr_001', name: 'Manager Virendra' };

export const normalizePhone = (value?: string) => (value || '').replace(/\D/g, '').slice(-10);

export function findBdeByCode(code?: string) {
  const key = (code || '').trim().toLowerCase();
  if (!key) return undefined;
  return BDE_DIRECTORY.find((bde) => bde.code.toLowerCase() === key || bde.id.toLowerCase() === key);
}

export type ProfileErrors = Record<string, string>;

const blankAddress = (country = ''): ProfileAddress => ({ line1: '', line2: '', city: '', state: '', pincode: '', country });

export const MULTI_OFFICE_SCALES = ['Multi Branch', 'Franchise'];
export const SUGGESTED_COUNTRIES = ['USA', 'UK', 'Canada', 'Australia', 'Germany', 'Others'];
export const PARTNER_TYPE_OPTIONS = ['Education Loan', 'eSIM', 'Accommodation', 'Insurance', 'Bank Account', 'Credit Card'];
export const USER_TYPE_OPTIONS = ['Student', 'Working Professional', 'Dependant', 'Traveler', 'Company', 'All', 'Others'];

/** Pre-fills the form from what the partner entered when signing up. */
export function initialProfileValues(account: PartnerAccount): ProfileValues {
  return {
    legalBusinessName: account.company || '',
    partnerCountry: '', partnerUserType: '', partnerType: '', partnerScale: '', officeType: '',
    panNumber: '', cin: '', gstNumber: '',
    accountOwnerName: '', bankName: '', accountNumber: '', ifscCode: '', accountType: '',
    ownerName: account.name || '',
    ownerEmail: account.email || '',
    ownerPhone: account.phone || '',
    contactSame: true,
    contacts: [{ name: '', designation: '', email: '', phone: '' }],
    reg: blankAddress('India'),
    opSame: true,
    op: blankAddress(),
    products: [],
    potential: [],
    docs: {},
  };
}

const filled = (value: string) => (value || '').trim().length > 0;
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const isPhone = (value: string) => {
  const digits = (value || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};
export const isPan = (value: string) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value);

/** Validates one step (0 business details, 1 business potential, 2 documents). Returns field-key -> message. */
export function validateProfileStep(values: ProfileValues, step: number): ProfileErrors {
  const errors: ProfileErrors = {};
  if (step === 0) {
    if (!filled(values.legalBusinessName)) errors.legalBusinessName = 'Required';
    if (!filled(values.partnerCountry)) errors.partnerCountry = 'Required';
    if (!filled(values.partnerType)) errors.partnerType = 'Required';
    if (!filled(values.partnerScale)) errors.partnerScale = 'Required';
    if (MULTI_OFFICE_SCALES.includes(values.partnerScale) && !filled(values.officeType)) errors.officeType = 'Required';
    if (!isPan(values.panNumber.toUpperCase())) errors.panNumber = 'Enter a valid PAN (e.g. ABCDE1234F)';
    if (!filled(values.ownerName)) errors.ownerName = 'Required';
    if (!isEmail(values.ownerEmail)) errors.ownerEmail = 'Enter a valid email';
    if (!isPhone(values.ownerPhone)) errors.ownerPhone = 'Enter a valid phone number';
    if (!filled(values.reg.line1)) errors['reg.line1'] = 'Required';
    if (!filled(values.reg.city)) errors['reg.city'] = 'Required';
    if (!filled(values.reg.state)) errors['reg.state'] = 'Required';
    if (!filled(values.reg.country)) errors['reg.country'] = 'Required';
    if (!/^\d+$/.test(values.reg.pincode)) errors['reg.pincode'] = 'Digits only';
    if (!values.contactSame) {
      values.contacts.forEach((contact, index) => {
        if (!filled(contact.name)) errors[`contact.${index}.name`] = 'Required';
        if (!filled(contact.designation)) errors[`contact.${index}.designation`] = 'Required';
        if (!isEmail(contact.email)) errors[`contact.${index}.email`] = 'Enter a valid email';
        if (!isPhone(contact.phone)) errors[`contact.${index}.phone`] = 'Enter a valid phone number';
      });
    }
    if (!values.opSame) {
      if (!filled(values.op.line1)) errors['op.line1'] = 'Required';
      if (!filled(values.op.city)) errors['op.city'] = 'Required';
      if (!filled(values.op.state)) errors['op.state'] = 'Required';
      if (!filled(values.op.country)) errors['op.country'] = 'Required';
      if (!/^\d+$/.test(values.op.pincode)) errors['op.pincode'] = 'Digits only';
    }
  }
  if (step === 1 && values.products.length === 0) errors.products = 'Select at least one product';
  if (step === 2 && !values.docs.PAN) errors['doc.PAN'] = 'PAN card is required';
  return errors;
}

/** Index of the first step with errors, or -1 when the whole profile is valid. */
export function firstInvalidStep(values: ProfileValues): number {
  return [0, 1, 2].find((step) => Object.keys(validateProfileStep(values, step)).length > 0) ?? -1;
}

/** Next partner code, `PART_` + 5 digits, one above the highest existing numeric code. */
export function generatePartnerCode(existing: Array<{ partnerCode?: string }>): string {
  const highest = existing.reduce((max, partner) => {
    const match = /^PART_(\d+)$/.exec(partner.partnerCode || '');
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 0);
  return `PART_${String(highest + 1).padStart(5, '0')}`;
}

/** Builds the partner record awaiting internal review. Partner code, BDE, manager and commission stay empty. */
export function buildDraftFromSignup(
  account: PartnerAccount,
  id: string,
  owner: { id: string; name: string; managerId?: string; managerName?: string; role?: 'maker' | 'checker1' },
  now = new Date().toISOString(),
): Partner {
  const underChecker = owner.role === 'checker1';
  return {
    id,
    partnerCode: '',
    status: 'Draft',
    businessName: account.company || 'Untitled Partner',
    partnerType: '' as Partner['partnerType'],
    pan: '', ownerName: account.name, ownerEmail: account.email, ownerPhone: account.phone,
    contactPersonName: account.name, contactPersonEmail: account.email, contactPersonPhone: account.phone,
    registeredAddress: { addressLine1: '', street: '', city: '', state: '', pincode: '', country: '' },
    website: account.website, heardAbout: account.heardAbout, referralCode: account.referral,
    bdeUserId: underChecker ? '' : owner.id, bdeName: underChecker ? '' : owner.name, managerId: owner.managerId || '', managerName: owner.managerName, locationId: '',
    draftCreatedBy: owner.id,
    sourceCode: 'PARTNER_SELF_SIGNUP',
    createdAt: now,
    eligibleProducts: [], commissions: [], documents: [],
    totalLeadsGenerated: 0, leadsConverted: 0, activeLeads: 0,
    approvalHistory: [],
    activityHistory: [{ id: `activity-${id}-${now}`, type: 'created', title: 'Partner signed up', description: `Draft saved under ${owner.name}${underChecker ? ' (Checker 1)' : ''} from the partner portal.`, actor: account.name, timestamp: now }],
  } as Partner;
}

/** `base` is the draft created at signup; its id, owner BDE and signup details are kept. */
export function buildPartnerFromProfile(values: ProfileValues, account: PartnerAccount, id: string, now = new Date().toISOString(), base?: Partner): Partner {
  const pan = values.panNumber.toUpperCase();
  const contacts = values.contactSame
    ? [{ name: values.ownerName, designation: 'Owner', email: values.ownerEmail, phone: values.ownerPhone }]
    : values.contacts;
  const toAddress = (a: ProfileAddress) => ({ addressLine1: a.line1, addressLine2: a.line2, street: a.line1, city: a.city, state: a.state, pincode: a.pincode, country: a.country });
  const registeredAddress = toAddress(values.reg);
  const documents = Object.entries(values.docs).filter(([, fileName]) => !!fileName).map(([type, fileName]) => ({
    type: type as Partner['documents'][number]['type'],
    fileName, fileUrl: '#', uploadedAt: now, uploadedBy: values.ownerName || account.name, status: 'Uploaded' as const,
  }));
  return {
    id,
    partnerCode: '',
    status: base?.managerId ? 'Pending Manager' : 'Pending Head',
    businessName: values.legalBusinessName.trim(),
    partnerType: values.partnerType as Partner['partnerType'],
    pan, panNumber: pan, cin: values.cin || undefined, gst: values.gstNumber || undefined, gstNumber: values.gstNumber || undefined,
    ownerName: values.ownerName, ownerEmail: values.ownerEmail, ownerPhone: values.ownerPhone,
    contactPersonName: contacts[0]?.name || values.ownerName,
    contactPersonEmail: contacts[0]?.email || values.ownerEmail,
    contactPersonPhone: contacts[0]?.phone || values.ownerPhone,
    contacts,
    registeredAddress,
    operatingAddress: values.opSame ? undefined : toAddress(values.op),
    bdeUserId: base?.bdeUserId || '', bdeName: base?.bdeName || '', managerId: base?.managerId || '', managerName: base?.managerName, locationId: base?.locationId || '',
    website: base?.website || account.website, heardAbout: base?.heardAbout || account.heardAbout, referralCode: base?.referralCode || account.referral,
    sourceCode: 'PARTNER_SELF_SIGNUP',
    createdAt: base?.createdAt || now,
    partnerCountry: values.partnerCountry,
    partnerUserType: values.partnerUserType || undefined,
    partnerScale: (values.partnerScale || undefined) as Partner['partnerScale'],
    officeType: MULTI_OFFICE_SCALES.includes(values.partnerScale) && values.officeType ? (values.officeType as 'Head Office' | 'Branch') : undefined,
    bankDetails: {
      accountOwnerName: values.accountOwnerName, bankName: values.bankName, accountNumber: values.accountNumber,
      ifscCode: values.ifscCode.toUpperCase(), accountType: values.accountType,
    },
    countryPotential: values.potential.filter((row) => row.country).map((row) => ({ country: row.country, studentsPerYear: Number(row.n) || 0 })),
    eligibleProducts: [], requestedProducts: values.products, commissions: [], documents,
    totalLeadsGenerated: 0, leadsConverted: 0, activeLeads: 0,
    approvalHistory: [...(base?.approvalHistory || []), { timestamp: now, action: 'submitted', actor: values.ownerName || account.name, actorRole: 'Partner' }],
    activityHistory: [...(base?.activityHistory || []), { id: `activity-${id}-${now}`, type: 'submitted', title: 'Profile submitted by partner', description: 'Submitted through the partner portal for verification.', actor: values.ownerName || account.name, timestamp: now }],
  } as Partner;
}
