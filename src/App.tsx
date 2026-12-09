import React, { useState, useMemo, useEffect } from 'react';
import { INITIAL_LEADS } from './data/initialLeads';
import { StudentLead, LeadStatus, KPIStatus, CallLogItem, ActivityItem, AssignmentHistory, Partner, TeamMember, CrossSellProduct, PartnerEditRequest } from './types';
import { PartnerMaster } from './types/partner';
import { Header } from './components/Header';
import { RmDashboard } from './components/RmDashboard';
import { MonetizationCenter, MonetizationSection } from './components/MonetizationCenter';
import { TeamLeadDashboard } from './components/TeamLeadDashboard';
import { HeadDashboard } from './components/HeadDashboard';
import { BdeDashboard } from './components/BdeDashboard';
import { BdeWorkspace, BdeSection } from './components/BdeWorkspace';
import { PartnerPortal } from './components/PartnerPortal';
import { PartnerPublicPortal } from './components/partner-portal/PartnerPublicPortal';
import { CHECKER_ONE, PartnerAccount, ProfileValues, buildDraftFromSignup, buildPartnerFromProfile, findBdeByCode, generatePartnerCode, normalizePhone } from './components/partner-portal/partnerProfile';

// The external partner portal is mocked: clicking "Partner Portal" shows the landing page, and logging in opens the partner dashboard.
// Partner accounts, the session and self-registered partners are kept in localStorage so a refresh doesn't reset the demo.
const PARTNER_STORE_KEY = 'zolve_partner_portal_v1';
interface PartnerStore { accounts: PartnerAccount[]; sessionPhone: string | null; partners: Partner[] }
const readPartnerStore = (): PartnerStore => {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(PARTNER_STORE_KEY) : null;
    if (raw) {
      const stored = { accounts: [], sessionPhone: null, partners: [], ...JSON.parse(raw) } as PartnerStore;
      return { ...stored, accounts: stored.accounts.filter((account) => !!account.phone) };
    }
  } catch { /* ignore corrupt storage */ }
  return { accounts: [], sessionPhone: null, partners: [] };
};
import { ManagerDashboard } from './components/ManagerDashboard';
import { AcquisitionCenter } from './components/AcquisitionCenter';
import { PartnerManagementCenter, PartnerCenterSection } from './components/PartnerManagementCenter';
import { AcquisitionSection } from './components/QualificationDashboard';
import { LeadTable } from './components/LeadTable';
import { TeamManagementPage } from './components/TeamManagementPage';
import { PartnerManagementPage } from './components/PartnerManagementPage';
import { TeamMemberDetailView } from './components/TeamMemberDetailView';
import { PartnerDetailView } from './components/PartnerDetailView';
import { LeadDetailViewRefactored } from './components/LeadDetailViewRefactored';
import { EducationLoanDetailView, defaultLoanProfile } from './components/EducationLoanDetailView';
import { FinanceWorkspace } from './components/FinanceWorkspace';
import { CommissionRecord, Invoice, InvoiceStatus } from './types/earnings';
import { SEED_COMMISSION_RECORDS, SEED_INVOICES } from './data/earningsSeed';
import { commissionFor, raiseInvoice as buildInvoice, setInvoiceStatus } from './utils/earnings';
import { parseAmount, currencyOf, formatMoney } from './utils/money';
import type { Actor } from './utils/disbursement';
import { ApprovalDecision, ApprovalRequest, applyDecision } from './utils/approvals';
import EducationLoanJourneyPage from './components/EducationLoanJourneyPage';
import { BulkUploadModal } from './components/BulkUploadModal';
import { NewLeadModal } from './components/NewLeadModal';
import { CreateLeadChoiceModal } from './components/CreateLeadChoiceModal';
import { OnboardPartnerModal } from './components/OnboardPartnerModal';
import { PartnerOnboardingModal } from './components/PartnerOnboardingModal';
import { CommissionEditorModal } from './components/CommissionEditorModal';
import { partnersDb } from './api/partnersApi';
import { TeamOnboardingModal } from './components/TeamOnboardingModal';
import { ArrowLeft, Filter } from 'lucide-react';
import { searchLeads } from './utils/filterHelpers';
import { isLeadOverdue } from './utils/slaHelpers';
import { createLeadAssignment, createBulkAssignment } from './utils/assignmentHelpers';
import { CURRENT_RM, claimLead, getLeadClaimOwner, releaseLead } from './utils/monetizationHelpers';
import { getEffectivePortalState } from './utils/acquireHelpers';

// Dummy active Team Leads under Manager Virendra (Delhi NCR) and the agents that report to them.
// Names match the leadOwner values used in INITIAL_LEADS so the Manager rollup shows real counts.
const DUMMY_ACTIVE_TEAM: TeamMember[] = [
  // Team Lead 1: owns leads assigned to "Priya Patel" and "Rohan Mehta"
  {
    id: 'tm_tl_001',
    userId: 'user_tl001',
    name: 'Priya Patel',
    email: 'priya.patel@zolve.com',
    phone: '9000000001',
    role: 'Team Lead',
    experienceLevel: 'Lead',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'mgr_virendra',
    managerName: 'Manager Virendra',
    product: 'Education Loan',
    monthlyTarget: 60,
    capacityPercent: 75,
    employmentType: 'Full-time',
    joiningDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'Head',
    status: 'Active',
    approvalHistory: [],
  },
  {
    id: 'tm_ag_001',
    userId: 'user_ag001',
    name: 'Rohan Mehta',
    email: 'rohan.mehta@zolve.com',
    phone: '9000000002',
    role: 'Agent',
    experienceLevel: 'Senior',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'user_tl001',
    managerName: 'Priya Patel',
    product: 'Education Loan',
    monthlyTarget: 25,
    capacityPercent: 82,
    employmentType: 'Full-time',
    joiningDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'Priya Patel',
    status: 'Active',
    approvalHistory: [],
  },
  // Team Lead 2: owns leads assigned to "Ankit Verma" and "Sneha Rao"
  {
    id: 'tm_tl_002',
    userId: 'user_tl002',
    name: 'Ankit Verma',
    email: 'ankit.verma@zolve.com',
    phone: '9000000003',
    role: 'Team Lead',
    experienceLevel: 'Lead',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'mgr_virendra',
    managerName: 'Manager Virendra',
    product: 'Bank Account',
    monthlyTarget: 55,
    capacityPercent: 68,
    employmentType: 'Full-time',
    joiningDate: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'Head',
    status: 'Active',
    approvalHistory: [],
  },
  {
    id: 'tm_ag_002',
    userId: 'user_ag002',
    name: 'Sneha Rao',
    email: 'sneha.rao@zolve.com',
    phone: '9000000004',
    role: 'Agent',
    experienceLevel: 'Mid',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'user_tl002',
    managerName: 'Ankit Verma',
    product: 'Admissions',
    monthlyTarget: 20,
    capacityPercent: 60,
    employmentType: 'Full-time',
    joiningDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'Ankit Verma',
    status: 'Active',
    approvalHistory: [],
  },
  // Team Lead 3: owns leads assigned to "Vikas" and "Virendra (You)"
  {
    id: 'tm_tl_003',
    userId: 'user_tl003',
    name: 'Vikas',
    email: 'vikas@zolve.com',
    phone: '9000000005',
    role: 'Team Lead',
    experienceLevel: 'Lead',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'mgr_virendra',
    managerName: 'Manager Virendra',
    product: 'Education Loan',
    monthlyTarget: 70,
    capacityPercent: 85,
    employmentType: 'Full-time',
    joiningDate: new Date(Date.now() - 240 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 240 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'Head',
    status: 'Active',
    approvalHistory: [],
  },
  {
    id: 'tm_ag_003',
    userId: 'user_ag003',
    name: 'Virendra (You)',
    email: 'virendra@zolve.com',
    phone: '9000000006',
    role: 'Agent',
    experienceLevel: 'Senior',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'user_tl003',
    managerName: 'Vikas',
    product: 'Education Loan',
    monthlyTarget: 30,
    capacityPercent: 90,
    employmentType: 'Full-time',
    joiningDate: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'Vikas',
    status: 'Active',
    approvalHistory: [],
  },
];

// Dummy data for team member approvals
const DUMMY_PENDING_TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'tm_pending_001',
    userId: 'user_pm001',
    name: 'Priya Singh',
    email: 'priya.singh@zolve.com',
    phone: '9876543210',
    role: 'Agent',
    experienceLevel: 'Senior',
    location: 'Delhi NCR',
    locationId: 'loc_001',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    product: 'Education Loan',
    monthlyTarget: 25,
    capacityPercent: 80,
    employmentType: 'Full-time',
    joiningDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    createdBy: 'Manager Virendra',
    status: 'Pending Approval',
    approvalHistory: [
      {
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        action: 'submitted',
        actor: 'Manager Virendra',
        actorRole: 'Manager',
      },
    ],
  },
  {
    id: 'tm_pending_002',
    userId: 'user_pm002',
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@zolve.com',
    phone: '9876543211',
    role: 'Agent',
    experienceLevel: 'Mid',
    location: 'Mumbai',
    locationId: 'loc_002',
    managerId: 'mgr_002',
    managerName: 'Manager Rajesh',
    product: 'Test Prep',
    monthlyTarget: 30,
    capacityPercent: 60,
    employmentType: 'Full-time',
    joiningDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    createdBy: 'Manager Rajesh',
    status: 'Pending Approval',
    approvalHistory: [
      {
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        action: 'submitted',
        actor: 'Manager Rajesh',
        actorRole: 'Manager',
      },
    ],
  },
  {
    id: 'tm_pending_003',
    userId: 'user_pm003',
    name: 'Anjali Verma',
    email: 'anjali.verma@zolve.com',
    phone: '9876543212',
    role: 'Agent',
    experienceLevel: 'Junior',
    location: 'Bangalore',
    locationId: 'loc_003',
    managerId: 'mgr_003',
    managerName: 'Manager Priya',
    product: 'Education Loan',
    monthlyTarget: 15,
    capacityPercent: 50,
    employmentType: 'Full-time',
    joiningDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    createdBy: 'Manager Priya',
    status: 'Pending Approval',
    approvalHistory: [
      {
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        action: 'submitted',
        actor: 'Manager Priya',
        actorRole: 'Manager',
      },
    ],
  },
];

// Dummy data for partner approvals
const DUMMY_PENDING_PARTNERS: Partner[] = [
  {
    id: 'partner_pending_001',
    partnerCode: 'CP_IND_ST_006',
    businessName: 'Delhi Education Consultants Pvt Ltd',
    ownerName: 'Vikram Sharma',
    ownerEmail: 'vikram@deleduc.com',
    ownerPhone: '9999888877',
    contactPersonName: 'Amit Singh',
    contactPersonEmail: 'amit@deleduc.com',
    contactPersonPhone: '9999888878',
    partnerType: 'Education Loan',
    status: 'Pending Head',
    locationId: 'loc_001',
    locationName: 'Delhi NCR',
    bdeUserId: 'bde_001',
    bdeName: 'BDE User',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    sourceCode: 'DEL_PARTNER',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'ABCDE1234F',
    panNumber: '12345',
    gst: 'GST12345678',
    gstNumber: '87654',
    registeredAddress: {
      addressLine1: '123 Education Street',
      street: 'Education Street',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      country: 'India',
    },
    eligibleProducts: ['Education Loan', 'Test Prep', 'Admissions'],
    documents: [
      {
        type: 'PAN',
        fileName: 'pan_certificate.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User',
      },
      {
        type: 'GST',
        fileName: 'gst_certificate.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User',
      },
      {
        type: 'CIN',
        fileName: 'cin_certificate.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User',
      },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 2.5 },
      { product: 'Test Prep', type: 'Percentage', value: 5 },
      { product: 'Admissions', type: 'Percentage', value: 3 },
    ],
    totalLeadsGenerated: 0,
    leadsConverted: 0,
    activeLeads: 0,
    approvalHistory: [
      {
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        action: 'submitted',
        actor: 'BDE User',
        actorRole: 'BDE',
      },
    ],
  },
  {
    id: 'partner_pending_002',
    partnerCode: 'CP_IND_ST_007',
    businessName: 'Mumbai Study Abroad Services',
    ownerName: 'Neha Patel',
    ownerEmail: 'neha@mumbaiabroad.com',
    ownerPhone: '9999777766',
    contactPersonName: 'Priya Nair',
    contactPersonEmail: 'priya@mumbaiabroad.com',
    contactPersonPhone: '9999777765',
    partnerType: 'Education Loan',
    status: 'Pending Head',
    locationId: 'loc_002',
    locationName: 'Mumbai',
    bdeUserId: 'bde_002',
    bdeName: 'BDE User 2',
    managerId: 'mgr_002',
    managerName: 'Manager Rajesh',
    sourceCode: 'MUM_PARTNER',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'XYZAB5678G',
    panNumber: '56789',
    gst: 'GST87654321',
    gstNumber: '12345',
    registeredAddress: {
      addressLine1: '456 Study Lane',
      street: 'Study Lane',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      country: 'India',
    },
    eligibleProducts: ['Education Loan', 'Test Prep'],
    documents: [
      {
        type: 'PAN',
        fileName: 'pan_cert_mumbai.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User 2',
      },
      {
        type: 'GST',
        fileName: 'gst_cert_mumbai.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User 2',
      },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 2 },
      { product: 'Test Prep', type: 'Percentage', value: 4.5 },
    ],
    totalLeadsGenerated: 0,
    leadsConverted: 0,
    activeLeads: 0,
    approvalHistory: [
      {
        timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        action: 'submitted',
        actor: 'BDE User 2',
        actorRole: 'BDE',
      },
    ],
  },
  {
    id: 'partner_pending_003',
    partnerCode: 'CP_IND_ST_008',
    businessName: 'Bangalore Global Education Hub',
    ownerName: 'Arjun Menon',
    ownerEmail: 'arjun@bangalorege.com',
    ownerPhone: '9999666655',
    contactPersonName: 'Sandhya Desai',
    contactPersonEmail: 'sandhya@bangalorege.com',
    contactPersonPhone: '9999666654',
    partnerType: 'Accommodation',
    status: 'Pending Head',
    locationId: 'loc_003',
    locationName: 'Bangalore',
    bdeUserId: 'bde_003',
    bdeName: 'BDE User 3',
    managerId: 'mgr_003',
    managerName: 'Manager Priya',
    sourceCode: 'BNG_PARTNER',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'MNOPQ9012H',
    panNumber: '90123',
    gst: 'GST11223344',
    gstNumber: '44332',
    registeredAddress: {
      addressLine1: '789 Global Plaza',
      street: 'Global Plaza',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560001',
      country: 'India',
    },
    eligibleProducts: ['Education Loan', 'Admissions', 'Accommodation'],
    documents: [
      {
        type: 'PAN',
        fileName: 'pan_bangalore.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User 3',
      },
      {
        type: 'GST',
        fileName: 'gst_bangalore.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User 3',
      },
      {
        type: 'Agreement',
        fileName: 'partnership_agreement.pdf',
        fileUrl: '#',
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'BDE User 3',
      },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 3.5 },
      { product: 'Admissions', type: 'Percentage', value: 4 },
      { product: 'Accommodation', type: 'Percentage', value: 2.5 },
    ],
    totalLeadsGenerated: 0,
    leadsConverted: 0,
    activeLeads: 0,
    approvalHistory: [
      {
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        action: 'submitted',
        actor: 'BDE User 3',
        actorRole: 'BDE',
      },
    ],
  },
  {
    id: 'partner_active_001',
    requestedProducts: ['Education Loan', 'Accommodation'],
    bankDetails: { accountOwnerName: 'Pune Overseas Advisors LLP', bankName: 'HDFC BANK LIMITED', accountNumber: '50200011223344', ifscCode: 'HDFC0000123', accountType: 'Current' },
    partnerCode: 'CP_IND_ST_001',
    businessName: 'Pune Overseas Advisors LLP',
    ownerName: 'Rohit Deshmukh',
    ownerEmail: 'rohit@puneoverseas.com',
    ownerPhone: '9812345670',
    contactPersonName: 'Sneha Kulkarni',
    contactPersonEmail: 'sneha@puneoverseas.com',
    contactPersonPhone: '9812345671',
    partnerType: 'Education Loan',
    status: 'Active',
    locationId: 'loc_001',
    locationName: 'Pune',
    bdeUserId: 'bde_001',
    bdeName: 'BDE User',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    sourceCode: 'PUN_PARTNER',
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'PQRST4567K',
    gst: 'GST27PQRST45',
    registeredAddress: {
      addressLine1: '12 FC Road',
      street: 'FC Road',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411004',
      country: 'India',
    },
    eligibleProducts: ['Education Loan', 'Accommodation'],
    documents: [
      { type: 'PAN', fileName: 'pan_pune.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
      { type: 'Agreement', fileName: 'agreement_pune.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.2 },
      { product: 'Accommodation', type: 'Fixed', value: 500 },
    ],
    totalLeadsGenerated: 142,
    leadsConverted: 38,
    activeLeads: 24,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 61 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_active_002',
    requestedProducts: ['Bank Account', 'Credit Card'],
    bankDetails: { accountOwnerName: 'Hyderabad Fintech Partners', bankName: 'ICICI Bank Limited', accountNumber: '000405123456', ifscCode: 'ICIC0000004', accountType: 'Current' },
    partnerCode: 'CP_IND_ST_002',
    businessName: 'Hyderabad Fintech Partners',
    ownerName: 'Kiran Rao',
    ownerEmail: 'kiran@hydfintech.com',
    ownerPhone: '9898989801',
    contactPersonName: 'Lakshmi Reddy',
    contactPersonEmail: 'lakshmi@hydfintech.com',
    contactPersonPhone: '9898989802',
    partnerType: 'Bank Account',
    status: 'Active',
    locationId: 'loc_004',
    locationName: 'Hyderabad',
    bdeUserId: 'bde_002',
    bdeName: 'BDE User 2',
    managerId: 'mgr_002',
    managerName: 'Manager Rajesh',
    sourceCode: 'HYD_PARTNER',
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'LMNOP1234Q',
    gst: 'GST36LMNOP12',
    registeredAddress: {
      addressLine1: '45 Hitech City Road',
      street: 'Hitech City',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    eligibleProducts: ['Bank Account', 'Credit Card', 'eSIM'],
    documents: [
      { type: 'PAN', fileName: 'pan_hyd.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
      { type: 'Agreement', fileName: 'agreement_hyd.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
    ],
    commissions: [
      { product: 'Bank Account', type: 'Fixed', value: 300 },
      { product: 'Credit Card', type: 'Fixed', value: 750 },
      { product: 'eSIM', type: 'Fixed', value: 120 },
    ],
    totalLeadsGenerated: 310,
    leadsConverted: 96,
    activeLeads: 51,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 46 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User 2', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_active_003',
    requestedProducts: ['Insurance', 'Education Loan'],
    bankDetails: { accountOwnerName: 'Chennai Study Links', bankName: 'State Bank of India', accountNumber: '32145678901', ifscCode: 'SBIN0001234', accountType: 'Current' },
    partnerCode: 'CP_IND_ST_003',
    businessName: 'Chennai Study Links',
    ownerName: 'Suresh Iyer',
    ownerEmail: 'suresh@chennaistudy.com',
    ownerPhone: '9444000011',
    contactPersonName: 'Divya Krishnan',
    contactPersonEmail: 'divya@chennaistudy.com',
    contactPersonPhone: '9444000012',
    partnerType: 'Insurance',
    status: 'Active',
    locationId: 'loc_005',
    locationName: 'Chennai',
    bdeUserId: 'bde_003',
    bdeName: 'BDE User 3',
    managerId: 'mgr_003',
    managerName: 'Manager Priya',
    sourceCode: 'CHN_PARTNER',
    createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'RSTUV6789W',
    registeredAddress: {
      addressLine1: '78 Anna Salai',
      street: 'Anna Salai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600002',
      country: 'India',
    },
    eligibleProducts: ['Education Loan', 'Insurance'],
    documents: [
      { type: 'PAN', fileName: 'pan_chn.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 3' },
      { type: 'Agreement', fileName: 'agreement_chn.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 3' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.5 },
      { product: 'Insurance', type: 'Percentage', value: 8 },
    ],
    totalLeadsGenerated: 205,
    leadsConverted: 44,
    activeLeads: 18,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User 3', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_active_004',
    partnerCode: 'CP_IND_ST_004',
    businessName: 'Kolkata Global Reach',
    ownerName: 'Anirban Ghosh',
    ownerEmail: 'anirban@kolkatareach.com',
    ownerPhone: '9830000022',
    contactPersonName: 'Riya Sen',
    contactPersonEmail: 'riya@kolkatareach.com',
    contactPersonPhone: '9830000023',
    partnerType: 'eSIM',
    status: 'Active',
    locationId: 'loc_006',
    locationName: 'Kolkata',
    bdeUserId: 'bde_001',
    bdeName: 'BDE User',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    sourceCode: 'KOL_PARTNER',
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'WXYZA2345B',
    gst: 'GST19WXYZA23',
    registeredAddress: {
      addressLine1: '9 Park Street',
      street: 'Park Street',
      city: 'Kolkata',
      state: 'West Bengal',
      pincode: '700016',
      country: 'India',
    },
    eligibleProducts: ['Education Loan', 'eSIM', 'Accommodation'],
    documents: [
      { type: 'PAN', fileName: 'pan_kol.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
      { type: 'Agreement', fileName: 'agreement_kol.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.75 },
      { product: 'eSIM', type: 'Fixed', value: 100 },
      { product: 'Accommodation', type: 'Fixed', value: 450 },
    ],
    totalLeadsGenerated: 88,
    leadsConverted: 19,
    activeLeads: 12,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_active_005',
    partnerCode: 'CP_IND_ST_005',
    businessName: 'Ahmedabad Edu Connect',
    ownerName: 'Mehul Shah',
    ownerEmail: 'mehul@ahmedabadedu.com',
    ownerPhone: '9825000033',
    contactPersonName: 'Pooja Mehta',
    contactPersonEmail: 'pooja@ahmedabadedu.com',
    contactPersonPhone: '9825000034',
    partnerType: 'Education Loan',
    status: 'Active',
    locationId: 'loc_007',
    locationName: 'Ahmedabad',
    bdeUserId: 'bde_002',
    bdeName: 'BDE User 2',
    managerId: 'mgr_002',
    managerName: 'Manager Rajesh',
    sourceCode: 'AMD_PARTNER',
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'BCDEF3456G',
    registeredAddress: {
      addressLine1: '21 CG Road',
      street: 'CG Road',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380009',
      country: 'India',
    },
    eligibleProducts: ['Education Loan'],
    documents: [
      { type: 'PAN', fileName: 'pan_amd.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
      { type: 'Agreement', fileName: 'agreement_amd.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.3 },
    ],
    totalLeadsGenerated: 54,
    leadsConverted: 9,
    activeLeads: 7,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User 2', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_rejected_001',
    partnerCode: 'CP_IND_ST_009',
    businessName: 'Jaipur Quick Loans',
    ownerName: 'Deepak Agarwal',
    ownerEmail: 'deepak@jaipurloans.com',
    ownerPhone: '9414000044',
    contactPersonName: 'Nisha Jain',
    contactPersonEmail: 'nisha@jaipurloans.com',
    contactPersonPhone: '9414000045',
    partnerType: 'Education Loan',
    status: 'Rejected by Head',
    locationId: 'loc_008',
    locationName: 'Jaipur',
    bdeUserId: 'bde_003',
    bdeName: 'BDE User 3',
    managerId: 'mgr_003',
    managerName: 'Manager Priya',
    sourceCode: 'JAI_PARTNER',
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'HIJKL7890M',
    headRejectionReason: 'Incomplete documentation and PAN mismatch.',
    registeredAddress: {
      addressLine1: '5 MI Road',
      street: 'MI Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      pincode: '302001',
      country: 'India',
    },
    eligibleProducts: ['Education Loan'],
    documents: [
      { type: 'PAN', fileName: 'pan_jai.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 3' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 2 },
    ],
    totalLeadsGenerated: 0,
    leadsConverted: 0,
    activeLeads: 0,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User 3', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), action: 'rejected', actor: 'Head User', actorRole: 'Head', reason: 'Incomplete documentation and PAN mismatch.' },
    ],
  },

  // ===== Head Office + Branch sample partners =====
  {
    id: 'partner_ho_001',
    partnerCode: 'CP_IND_ST_010',
    businessName: 'Global Edu Group (HO)',
    ownerName: 'Rajeev Nair',
    ownerEmail: 'rajeev@globaledu.com',
    ownerPhone: '9811100001',
    contactPersonName: 'Rajeev Nair',
    contactPersonEmail: 'rajeev@globaledu.com',
    contactPersonPhone: '9811100001',
    partnerType: 'Education Loan',
    status: 'Active',
    officeType: 'Head Office',
    locationId: 'loc_001',
    locationName: 'Delhi NCR',
    bdeUserId: 'bde_001',
    bdeName: 'BDE User',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    sourceCode: 'GEG_HO',
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'AAGCG1234H',
    gst: '07AAGCG1234H1Z2',
    cin: 'U80301DL2015PTC111111',
    registeredAddress: { addressLine1: '1 Connaught Place', street: 'CP', city: 'New Delhi', state: 'Delhi', pincode: '110001', country: 'India' },
    eligibleProducts: ['Education Loan', 'Accommodation', 'Insurance'],
    documents: [
      { type: 'PAN', fileName: 'pan_geg.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
      { type: 'Agreement', fileName: 'agr_geg.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.5 },
      { product: 'Insurance', type: 'Percentage', value: 7 },
    ],
    totalLeadsGenerated: 420, leadsConverted: 118, activeLeads: 60,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 121 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_ho_002',
    partnerCode: 'CP_IND_ST_011',
    businessName: 'Westline Overseas (HO)',
    ownerName: 'Farah Khan',
    ownerEmail: 'farah@westline.com',
    ownerPhone: '9811100002',
    contactPersonName: 'Farah Khan',
    contactPersonEmail: 'farah@westline.com',
    contactPersonPhone: '9811100002',
    partnerType: 'Education Loan',
    status: 'Active',
    officeType: 'Head Office',
    locationId: 'loc_002',
    locationName: 'Mumbai',
    bdeUserId: 'bde_002',
    bdeName: 'BDE User 2',
    managerId: 'mgr_002',
    managerName: 'Manager Rajesh',
    sourceCode: 'WL_HO',
    createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'AABCW5678K',
    gst: '27AABCW5678K1Z4',
    registeredAddress: { addressLine1: '88 Marine Drive', street: 'Marine Drive', city: 'Mumbai', state: 'Maharashtra', pincode: '400020', country: 'India' },
    eligibleProducts: ['Education Loan', 'eSIM', 'Bank Account'],
    documents: [
      { type: 'PAN', fileName: 'pan_wl.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
      { type: 'Agreement', fileName: 'agr_wl.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.6 },
      { product: 'eSIM', type: 'Fixed', value: 110 },
    ],
    totalLeadsGenerated: 265, leadsConverted: 70, activeLeads: 33,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 101 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User 2', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_br_001',
    partnerCode: 'CP_IND_ST_012',
    businessName: 'Global Edu Group — Noida Branch',
    ownerName: 'Rajeev Nair',
    ownerEmail: 'rajeev@globaledu.com',
    ownerPhone: '9811100001',
    contactPersonName: 'Sunil Verma',
    contactPersonEmail: 'noida@globaledu.com',
    contactPersonPhone: '9811100011',
    partnerType: 'Education Loan',
    status: 'Active',
    officeType: 'Branch',
    parentPartnerId: 'partner_ho_001',
    locationId: 'loc_001',
    locationName: 'Noida',
    bdeUserId: 'bde_001',
    bdeName: 'BDE User',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    sourceCode: 'GEG_NOIDA',
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'AAGCG1234H', // inherited from parent HO
    gst: '09AAGCG1234H1Z0',
    registeredAddress: { addressLine1: 'Sector 62', street: 'Sector 62', city: 'Noida', state: 'Uttar Pradesh', pincode: '201301', country: 'India' },
    eligibleProducts: ['Education Loan'],
    documents: [
      { type: 'PAN', fileName: 'pan_geg.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.5 },
    ],
    totalLeadsGenerated: 76, leadsConverted: 18, activeLeads: 11,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 41 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_br_002',
    partnerCode: 'CP_IND_ST_013',
    businessName: 'Global Edu Group — Gurugram Branch',
    ownerName: 'Rajeev Nair',
    ownerEmail: 'rajeev@globaledu.com',
    ownerPhone: '9811100001',
    contactPersonName: 'Meera Joshi',
    contactPersonEmail: 'gurugram@globaledu.com',
    contactPersonPhone: '9811100012',
    partnerType: 'Education Loan',
    status: 'Active',
    officeType: 'Branch',
    parentPartnerId: 'partner_ho_001',
    locationId: 'loc_001',
    locationName: 'Gurugram',
    bdeUserId: 'bde_001',
    bdeName: 'BDE User',
    managerId: 'mgr_001',
    managerName: 'Manager Virendra',
    sourceCode: 'GEG_GGN',
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'AAGCG1234H', // inherited from parent HO
    gst: '06AAGCG1234H1Z8',
    registeredAddress: { addressLine1: 'Cyber Hub', street: 'DLF Phase 2', city: 'Gurugram', state: 'Haryana', pincode: '122002', country: 'India' },
    eligibleProducts: ['Education Loan', 'Accommodation'],
    documents: [
      { type: 'PAN', fileName: 'pan_geg.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.5 },
    ],
    totalLeadsGenerated: 44, leadsConverted: 9, activeLeads: 6,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 26 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
  {
    id: 'partner_br_003',
    partnerCode: 'CP_IND_ST_014',
    businessName: 'Westline Overseas — Pune Branch',
    ownerName: 'Farah Khan',
    ownerEmail: 'farah@westline.com',
    ownerPhone: '9811100002',
    contactPersonName: 'Amit Patwardhan',
    contactPersonEmail: 'pune@westline.com',
    contactPersonPhone: '9811100013',
    partnerType: 'eSIM',
    status: 'Active',
    officeType: 'Branch',
    parentPartnerId: 'partner_ho_002',
    locationId: 'loc_002',
    locationName: 'Pune',
    bdeUserId: 'bde_002',
    bdeName: 'BDE User 2',
    managerId: 'mgr_002',
    managerName: 'Manager Rajesh',
    sourceCode: 'WL_PUNE',
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    pan: 'AABCW5678K', // inherited from parent HO
    gst: '27AABCW5678K2Z3',
    registeredAddress: { addressLine1: 'Baner Road', street: 'Baner', city: 'Pune', state: 'Maharashtra', pincode: '411045', country: 'India' },
    eligibleProducts: ['Education Loan', 'eSIM'],
    documents: [
      { type: 'PAN', fileName: 'pan_wl.pdf', fileUrl: '#', uploadedAt: new Date().toISOString(), uploadedBy: 'BDE User 2' },
    ],
    commissions: [
      { product: 'Education Loan', type: 'Percentage', value: 1.6 },
    ],
    totalLeadsGenerated: 31, leadsConverted: 5, activeLeads: 4,
    approvalHistory: [
      { timestamp: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString(), action: 'submitted', actor: 'BDE User 2', actorRole: 'BDE' },
      { timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), action: 'approved', actor: 'Head User', actorRole: 'Head' },
    ],
  },
];


// Add realistic optional partner data so every mock partner exercises the detail view.
const withMockPartnerDetails = (partners: Partner[]): Partner[] => {
  const restrictionSets: CrossSellProduct[][] = [
    ['Visa Consulting', 'Forex Card'],
    ['Accommodation'],
    ['USA Credit Card', 'Money Transfer'],
    [],
  ];
  const countrySets = [
    [{ country: 'USA', studentsPerYear: 120 }, { country: 'Canada', studentsPerYear: 80 }],
    [{ country: 'UK', studentsPerYear: 95 }, { country: 'Australia', studentsPerYear: 55 }],
    [{ country: 'Germany', studentsPerYear: 70 }, { country: 'Ireland', studentsPerYear: 35 }],
  ];

  return partners.map((partner, index) => {
    const restrictedProducts = restrictionSets[index % restrictionSets.length];
    const restrictionStatus = restrictedProducts.length === 0
      ? 'None'
      : index % 3 === 0
      ? 'Pending Head Approval'
      : 'Approved';
    const submittedAt = new Date(Date.now() - (index + 2) * 24 * 60 * 60 * 1000).toISOString();
    const registeredAddress = partner.registeredAddress;

    return {
      ...partner,
      operatingAddress: partner.operatingAddress || {
        ...registeredAddress,
        addressLine1: `${registeredAddress.addressLine1} — Operating Office`,
      },
      countryPotential: partner.countryPotential || countrySets[index % countrySets.length],
      productRestrictions: partner.productRestrictions || {
        restrictedProducts,
        status: restrictionStatus,
        submittedBy: partner.bdeName || partner.bdeUserId,
        submittedAt,
        ...(restrictionStatus === 'Approved'
          ? {
              approvedBy: 'Head User',
              approvedAt: new Date(Date.now() - (index + 1) * 24 * 60 * 60 * 1000).toISOString(),
            }
          : {}),
      },
      ownershipHistory: partner.ownershipHistory || [{
        id: `owner-${partner.id}`,
        newOwner: partner.bdeName || partner.bdeUserId,
        changedBy: 'System',
        changedAt: partner.createdAt,
        reason: 'Initial partner assignment',
      }],
      activityHistory: partner.activityHistory || [{
        id: `activity-${partner.id}`,
        type: 'created',
        title: 'Partner created',
        description: 'Partner record created in the mock partner master.',
        actor: partner.bdeName || partner.bdeUserId,
        timestamp: partner.createdAt,
      }],
      documents: partner.documents.map((document) => ({
        ...document,
        status: document.status || (index % 3 === 0 ? 'Pending' : 'Approved'),
      })),
    };
  });
};

const MOCK_PARTNERS = withMockPartnerDetails(DUMMY_PENDING_PARTNERS);

// Stamp a partner code + BDE code onto every lead (round-robin across the dummy
// Active partners) so each partner's Leads tab shows data. Leads that already
// carry a partnerCode keep it.
const PARTNER_CODE_POOL = MOCK_PARTNERS
  .filter((p) => p.status === 'Active')
  .map((p) => ({ partnerCode: p.partnerCode, bdeCode: p.bdeName || p.bdeUserId }));

function withPartnerAttribution(leads: StudentLead[]): StudentLead[] {
  if (PARTNER_CODE_POOL.length === 0) return leads;
  const legacyCodeMap: Record<string, string> = {
    KC_OVERSEAS_P01: 'CP_IND_ST_001',
    EDWISE_MUM_02: 'CP_IND_ST_002',
    PARTNER012: 'CP_IND_ST_003',
  };
  return leads.map((lead, i) => {
    const normalizedPartnerCode = lead.partnerCode ? legacyCodeMap[lead.partnerCode] || lead.partnerCode : undefined;
    if (normalizedPartnerCode) return { ...lead, partnerCode: normalizedPartnerCode };
    const pick = PARTNER_CODE_POOL[i % PARTNER_CODE_POOL.length];
    return { ...lead, partnerCode: pick.partnerCode, bdeCode: pick.bdeCode };
  });
}

/** Demo requests so Payment Approvals has something to show: three product sales and one disbursement tranche. */
function withDemoApprovals(leads: StudentLead[]): StudentLead[] {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  const pendingSale = (by: string, h: number) => ({ status: 'Pending' as const, submittedBy: by, submittedAt: hoursAgo(h) });
  return leads.map((lead) => {
    if (lead.id === 'L000103') {
      return { ...lead, productOpportunities: lead.productOpportunities.map((p) => p.product === 'Bank Account' ? { ...p, saleApproval: pendingSale('Virendra (You)', 5) } : p) };
    }
    if (lead.id === 'L000104') {
      return { ...lead, productOpportunities: lead.productOpportunities.map((p) => p.product === 'eSIM' ? { ...p, status: 'Completed / Sold' as const, amount: '$45', completedSoldAt: hoursAgo(3), saleApproval: pendingSale('Virendra (You)', 3) } : p) };
    }
    if (lead.id === 'L000198') {
      return { ...lead, productOpportunities: lead.productOpportunities.map((p) => p.product === 'Bank Account' ? { ...p, status: 'Completed / Sold' as const, completedSoldAt: hoursAgo(20), saleApproval: pendingSale('Vikas', 20) } : p) };
    }
    if (lead.id === 'L000199' && !lead.loanProfile) {
      const profile = defaultLoanProfile(lead);
      const number = profile.tranches.reduce((max, t) => Math.max(max, t.trancheNumber), 0) + 1;
      return {
        ...lead,
        loanProfile: {
          ...profile,
          tranches: [...profile.tranches, {
            id: 'tr-demo-pending', trancheNumber: number, description: `Disbursed tranche ${number}, $10,000`, amount: '$10,000',
            targetDate: new Date().toLocaleDateString('en-GB'), status: 'Pending Approval', beneficiary: 'Credila', lender: 'Credila',
            submittedBy: 'Vikas', submittedAt: hoursAgo(1),
          }],
        },
      };
    }
    return lead;
  });
}

const toPartnerMasterForEdit = (partner: Partner): PartnerMaster => ({
  id: partner.id,
  partnerCode: partner.partnerCode,
  status: partner.status === 'Active' ? 'Active' : partner.status === 'Review Required' ? 'Review Required' : partner.status === 'Draft' ? 'Draft' : 'Pending Head Approval',
  legalBusinessName: partner.businessName,
  partnerType: partner.partnerType,
  partnerScale: (partner as Partner & { partnerScale?: PartnerMaster['partnerScale'] }).partnerScale || 'Single Branch',
  partnerCountry: (partner as Partner & { partnerCountry?: string }).partnerCountry || 'IND',
  partnerUserType: (partner as Partner & { partnerUserType?: string }).partnerUserType || 'ST',
  panNumber: partner.panNumber || partner.pan || '',
  cin: partner.cin,
  gstNumber: partner.gstNumber || partner.gst,
  ownerName: partner.ownerName,
  ownerEmail: partner.ownerEmail,
  ownerPhone: partner.ownerPhone,
  contactSameAsOwner: false,
  contacts: [{ name: partner.contactPersonName, designation: 'Primary Contact', email: partner.contactPersonEmail, phone: partner.contactPersonPhone }],
  officeType: partner.officeType || 'Head Office',
  parentPartnerId: partner.parentPartnerId,
  registeredAddress: {
    addressLine1: partner.registeredAddress.addressLine1,
    addressLine2: partner.registeredAddress.addressLine2,
    city: partner.registeredAddress.city,
    state: partner.registeredAddress.state,
    pincode: partner.registeredAddress.pincode,
    country: partner.registeredAddress.country,
  },
  addressType: partner.officeType || 'Head Office',
  operatingSameAsRegistered: !partner.operatingAddress,
  operatingAddress: partner.operatingAddress ? {
    addressLine1: partner.operatingAddress.addressLine1,
    addressLine2: partner.operatingAddress.addressLine2,
    city: partner.operatingAddress.city,
    state: partner.operatingAddress.state,
    pincode: partner.operatingAddress.pincode,
    country: partner.operatingAddress.country,
  } : undefined,
  bdOwnerId: partner.bdeUserId,
  bdOwnerName: partner.bdeName || partner.bdeUserId,
  countryPotential: partner.countryPotential || [],
  productRestrictions: partner.productRestrictions,
  createdAt: partner.createdAt,
  updatedAt: new Date().toISOString(),
});

export default function App() {
  const [leads, setLeads] = useState<StudentLead[]>(() => withDemoApprovals(withPartnerAttribution(INITIAL_LEADS)));
  const [partnerStore] = useState<PartnerStore>(readPartnerStore);
  const [partners, setPartners] = useState<Partner[]>(() => {
    const storedIds = new Set(partnerStore.partners.map((partner) => partner.id));
    return [...partnerStore.partners, ...MOCK_PARTNERS.filter((partner) => !storedIds.has(partner.id))];
  });
  const [commissionRecords, setCommissionRecords] = useState<CommissionRecord[]>(SEED_COMMISSION_RECORDS);
  const [invoices, setInvoices] = useState<Invoice[]>(SEED_INVOICES);
  const [onPartnerPortalRoute, setOnPartnerPortalRoute] = useState<boolean>(false);
  const [partnerAccounts, setPartnerAccounts] = useState<PartnerAccount[]>(partnerStore.accounts);
  const [partnerSessionPhone, setPartnerSessionPhone] = useState<string | null>(partnerStore.sessionPhone);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([...DUMMY_ACTIVE_TEAM, ...DUMMY_PENDING_TEAM_MEMBERS]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'monetization' | 'head' | 'bde' | 'partner_portal' | 'qualification' | 'manager' | 'leads_list' | 'detail' | 'education_loan' | 'education_loan_journey' | 'team_management' | 'partner_management' | 'partner_form' | 'team_member_detail' | 'partner_detail'>('monetization' as any);
  const [lastDashboardView, setLastDashboardView] = useState<'dashboard' | 'monetization' | 'head' | 'bde' | 'partner_portal' | 'qualification' | 'manager' | 'partner_management'>('dashboard' as any);
  const [monetizationSection, setMonetizationSection] = useState<MonetizationSection>('dashboard');
  const [acquisitionSection, setAcquisitionSection] = useState<AcquisitionSection>('dashboard');
  const [bdeSection, setBdeSection] = useState<BdeSection>('dashboard');
  const [partnerSection, setPartnerSection] = useState<PartnerCenterSection>('dashboard');
  const [activeNexusCenter, setActiveNexusCenter] = useState<'qualification' | 'monetization' | 'partner_management'>('monetization');
  const [selectedEducationLoanApplicationId, setSelectedEducationLoanApplicationId] = useState<string | null>(null);
  const [selectedLoanProductFlow, setSelectedLoanProductFlow] = useState<any>(null);
  const [selectedTeamMemberId, setSelectedTeamMemberId] = useState<string | null>(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<'agent' | 'team_lead' | 'manager' | 'head' | 'bde' | 'finance' | 'qualification' | 'partner_mgmt'>('agent');
  const [kpiFilter, setKpiFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isChoiceModalOpen, setIsChoiceModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [isOnboardPartnerOpen, setIsOnboardPartnerOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerMaster | null>(null);
  const [commissionEditorPartnerId, setCommissionEditorPartnerId] = useState<string | null>(null);
  const [isTeamOnboardingOpen, setIsTeamOnboardingOpen] = useState(false);

  // Call Modal state
  const [activeCallingLead, setActiveCallingLead] = useState<StudentLead | null>(null);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isLiveCallMode, setIsLiveCallMode] = useState(true);

  // Current lead being viewed
  const currentLead = useMemo(() => {
    if (!selectedLeadId) return null;
    return leads.find((l) => l.id === selectedLeadId) || null;
  }, [leads, selectedLeadId]);

  // Manager sees the Delhi NCR team; Head sees the complete organization.
  const managerTeamMembers = useMemo(
    () => teamMembers.filter((member) => member.managerId === 'mgr_virendra' || member.managerName === 'Manager Virendra' || member.location === 'Delhi NCR'),
    [teamMembers],
  );
  const managerScopedLeads = useMemo(() => {
    const ownerNames = new Set(managerTeamMembers.map((member) => member.name));
    return leads.filter((lead) => ownerNames.has(lead.leadOwner) || lead.leadOwnerTeam === 'Education Loan Team');
  }, [leads, managerTeamMembers]);
  const managerScopedPartners = useMemo(
    () => partners.filter((partner) => partner.managerId === 'mgr_virendra' || partner.managerName === 'Manager Virendra' || partner.locationName === 'Delhi NCR'),
    [partners],
  );
  useEffect(() => {
    try {
      window.localStorage.setItem(PARTNER_STORE_KEY, JSON.stringify({
        accounts: partnerAccounts,
        sessionPhone: partnerSessionPhone,
        partners: partners.filter((partner) => partner.sourceCode === 'PARTNER_SELF_SIGNUP'),
      } satisfies PartnerStore));
    } catch { /* storage unavailable */ }
  }, [partnerAccounts, partnerSessionPhone, partners]);

  const goToPartnerSite = (toPartnerSite: boolean) => {
    setOnPartnerPortalRoute(toPartnerSite);
    window.scrollTo({ top: 0 });
  };
  const partnerAccount = partnerAccounts.find((account) => account.phone === partnerSessionPhone) || null;
  // Signing up saves the partner as a draft under the BDE (maker) whose code was used as the referral code, otherwise under Checker 1 (the Manager).
  const handlePartnerSignup = (account: PartnerAccount) => {
    const bde = findBdeByCode(account.referral);
    const teammate = bde ? partners.find((partner) => partner.bdeUserId === bde.id && partner.managerId) : undefined;
    const owner = bde
      ? { id: bde.id, name: bde.name, managerId: teammate?.managerId ?? CHECKER_ONE.id, managerName: teammate?.managerName ?? CHECKER_ONE.name, role: 'maker' as const }
      : { ...CHECKER_ONE, managerId: CHECKER_ONE.id, managerName: CHECKER_ONE.name, role: 'checker1' as const };
    const id = `self_${Date.now()}`;
    const draft = buildDraftFromSignup(account, id, owner);
    setPartners((previous) => [draft, ...previous.filter((partner) => partner.id !== partnerAccounts.find((item) => item.phone === account.phone)?.partnerId)]);
    setPartnerAccounts((previous) => [...previous.filter((item) => item.phone !== account.phone), { ...account, partnerId: id }]);
  };
  const handlePartnerLogin = (phone: string): string | undefined => {
    const key = normalizePhone(phone);
    if (!partnerAccounts.some((account) => account.phone === key)) {
      const existing = partners.find((partner) => normalizePhone(partner.ownerPhone) === key && partner.status !== 'Draft');
      if (!existing) return 'No account found for this number. Please sign up first.';
      setPartnerAccounts((previous) => [...previous, { phone: key, email: existing.ownerEmail, name: existing.ownerName, partnerId: existing.id }]);
    }
    setPartnerSessionPhone(key);
    return undefined;
  };
  const handlePartnerProfileSubmit = (values: ProfileValues) => {
    if (!partnerAccount) return;
    const base = partners.find((partner) => partner.id === partnerAccount.partnerId);
    const id = base?.id || `self_${Date.now()}`;
    const submitted = buildPartnerFromProfile(values, partnerAccount, id, new Date().toISOString(), base);
    setPartners((previous) => [submitted, ...previous.filter((partner) => partner.id !== id)]);
    setPartnerAccounts((previous) => previous.map((account) => (account.phone === partnerAccount.phone ? { ...account, partnerId: id } : account)));
  };

  // A draft belongs to its BDE's team, so managers see their team's drafts.
  const draftTeamOf = (bdeUserId: string) => {
    const teammate = partners.find((p) => p.bdeUserId === bdeUserId && p.managerId);
    return { managerId: teammate?.managerId ?? '', managerName: teammate?.managerName };
  };
  const centerScopedLeads = currentRole === 'manager' ? managerScopedLeads : leads;
  const centerScopedTeamMembers = currentRole === 'manager' ? managerTeamMembers : teamMembers;
  const centerScopedPartners = currentRole === 'manager' ? managerScopedPartners : partners;

  // Overdue SLA leads count
  const overdueCount = useMemo(() => {
    return leads.filter(isLeadOverdue).length;
  }, [leads]);

  // Filtered leads by search & active criteria in All Leads view - using centralized helpers
  const displayLeads = useMemo(() => {
    // First apply search
    let filtered = searchLeads(leads, searchQuery);

    // Then apply KPI filter
    filtered = filtered.filter((lead) => {
      if (kpiFilter === 'new_leads') {
        return lead.callingStatus === 'Not Attempted' && lead.qualificationStatus === 'Pending';
      }
      if (kpiFilter === 'calls_due') {
        return lead.callingStatus === 'Callback Scheduled' || lead.callingStatus === 'Connected' || lead.nextCallAt;
      }
      if (kpiFilter === 'callbacks') {
        return lead.callingStatus === 'Callback Scheduled';
      }
      if (kpiFilter === 'sla_breached') {
        return isLeadOverdue(lead);
      }
      if (kpiFilter === 'overdue_kpi') {
        return lead.kpiStatus === 'Overdue';
      }
      if (kpiFilter === 'active') {
        return lead.leadStatus === 'Active';
      }
      if (kpiFilter.startsWith('product_')) {
        const prodName = kpiFilter.replace('product_', '').replace(/_/g, ' ').toLowerCase();
        return lead.productOpportunities.some(p => p.product.toLowerCase().includes(prodName));
      }
      return true;
    });

    return filtered;
  }, [leads, kpiFilter, searchQuery]);

  // Handlers
  const handleSelectLead = (lead?: StudentLead) => {
    if (!lead || !lead.id) return;
    setSelectedLeadId(lead.id);
    if (currentView === 'dashboard' || currentView === 'monetization' || currentView === 'qualification' || currentView === 'bde' || currentView === 'partner_portal') {
      setLastDashboardView(currentView);
    }
    setCurrentView('detail');
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // safe fallback
    }
  };

  const handleClaimLead = (leadToClaim: StudentLead): { success: boolean; error?: string } => {
    const lead = leads.find((item) => item.id === leadToClaim.id);
    if (!lead) return { success: false, error: 'Lead not found.' };

    const updatedLead = claimLead(lead, CURRENT_RM);
    if (!updatedLead) {
      return { success: false, error: 'This lead is no longer available to claim.' };
    }

    const claimedAt = new Date().toISOString();
    const activity: ActivityItem = {
      id: `acquire-claim-${lead.id}-${claimedAt}`,
      timestamp: claimedAt,
      actor: CURRENT_RM,
      type: 'assignment',
      title: 'Lead claimed',
      description: `${lead.id} claimed by ${CURRENT_RM}. All product opportunities remain with this RM.`,
    };

    setLeads((previousLeads) =>
      previousLeads.map((item) =>
        item.id === lead.id
          ? { ...updatedLead, activities: [activity, ...updatedLead.activities] }
          : item,
      ),
    );
    return { success: true };
  };

  const handleReleaseLead = (leadToRelease: StudentLead): { success: boolean; error?: string } => {
    const lead = leads.find((item) => item.id === leadToRelease.id);
    if (!lead) return { success: false, error: 'Lead not found.' };

    const updatedLead = releaseLead(lead, CURRENT_RM);
    if (!updatedLead) {
      return { success: false, error: 'Only the current RM can release this lead.' };
    }

    const releasedAt = new Date().toISOString();
    const activity: ActivityItem = {
      id: `acquire-release-${lead.id}-${releasedAt}`,
      timestamp: releasedAt,
      actor: CURRENT_RM,
      type: 'assignment',
      title: 'Lead released',
      description: `${lead.id} released by ${CURRENT_RM}. It is available in its current queue.`,
    };

    setLeads((previousLeads) =>
      previousLeads.map((item) =>
        item.id === lead.id
          ? { ...updatedLead, activities: [activity, ...updatedLead.activities] }
          : item,
      ),
    );
    return { success: true };
  };

  const handleMarkSignup = (leadToUpdate: StudentLead) => {
    const lead = leads.find((item) => item.id === leadToUpdate.id);
    if (!lead || lead.qualificationStatus !== 'Qualified' || getLeadClaimOwner(lead) !== CURRENT_RM) return;

    const now = new Date().toISOString();
    const lifecycle = lead.acquireLifecycle ?? {
      portalState: 'Signup Pending' as const,
      qualificationHistory: [],
      signup: { status: 'Not Started' as const },
      handoff: { status: 'Not Eligible' as const },
    };
    const customerId = lead.customerId && lead.customerId !== 'na' ? lead.customerId : `CUST-${lead.id}`;
    const updatedLead: StudentLead = {
      ...lead,
      signupStatus: 'Signed Up',
      customerId,
      acquireLifecycle: {
        ...lifecycle,
        portalState: 'Monetization',
        signup: {
          status: 'Confirmed',
          customerId,
          accountMobile: lead.mobileNumber,
          accountEmail: lead.email || undefined,
          consentAcceptedAt: now,
          confirmedAt: now,
          confirmedBy: CURRENT_RM,
        },
        handoff: {
          ...lifecycle.handoff,
          status: 'Eligible',
        },
      },
      activities: [
        {
          id: `signup-confirmed-${lead.id}-${now}`,
          timestamp: now,
          actor: CURRENT_RM,
          type: 'stage_change',
          title: 'Signup marked as confirmed',
          description: `${lead.id} moved to Monetization in the mock environment.`,
        },
        ...lead.activities,
      ],
      lastActionAt: now,
      lastActionBy: CURRENT_RM,
    };

    setLeads((previousLeads) => previousLeads.map((item) => item.id === lead.id ? updatedLead : item));
  };

  const handleBackToDashboard = () => {
    setCurrentView(lastDashboardView);
  };

  const handleOpenZChatFromDetail = () => {
    if (lastDashboardView === 'qualification') {
      setAcquisitionSection('zchat');
      setCurrentView('qualification');
      return;
    }

    setMonetizationSection('zchat');
    setCurrentView('monetization');
  };

  const handleSelectNexusCenter = (center: 'qualification' | 'monetization' | 'partner_management') => {
    // Role levels (RM / Manager / Head) carry across centers; BDE only exists in Partner Management.
    const keepsRole = currentRole === 'agent' || currentRole === 'manager' || currentRole === 'head';
    const staysInPartnerMgmt = center === 'partner_management' && (currentRole === 'bde' || currentRole === 'finance');
    const nextRole = keepsRole ? currentRole : staysInPartnerMgmt ? currentRole : 'agent';
    const nextView = center === 'partner_management' && nextRole === 'bde' ? 'bde' : center;
    setCurrentRole(nextRole);
    setActiveNexusCenter(center);
    setCurrentView(nextView as any);
    setLastDashboardView(nextView as any);
    setSelectedLeadId(null);
  };

  const handleSwitchRole = (role: 'agent' | 'team_lead' | 'manager' | 'head' | 'bde' | 'finance' | 'qualification' | 'partner_mgmt') => {
    setCurrentRole(role);
    if (role === 'bde' || role === 'finance') setActiveNexusCenter('partner_management');
    const viewMap: Record<string, 'dashboard' | 'monetization' | 'head' | 'bde' | 'qualification' | 'manager' | 'partner_management'> = {
      agent: activeNexusCenter,
      team_lead: 'dashboard',
      manager: activeNexusCenter,
      head: activeNexusCenter,
      bde: 'bde',
      finance: 'partner_management',
      qualification: 'qualification',
      partner_mgmt: 'partner_management',
    };
    setCurrentView(viewMap[role] as any);
    setLastDashboardView(viewMap[role] as any);
    setSelectedLeadId(null);
  };

  // Who is acting, for maker-checker. RM and BDE submit; Manager (Checker 1) and Head (Checker 2) approve.
  const actor: Actor =
    currentRole === 'head' ? { name: 'Head User', role: 'head' }
    : currentRole === 'manager' ? { name: 'Manager Virendra', role: 'manager' }
    : currentRole === 'bde' ? { name: 'BDE User', role: 'bde' }
    : { name: 'Virendra (You)', role: 'rm' };

  /** Adds an approved commission for the lead's partner (if any) and notes it in the partner's activity. */
  const recordCommission = (lead: StudentLead, product: string, description: string, base: number, approvedBy: string, eventId: string, currency: string) => {
    const partner = partners.find((item) => item.partnerCode && item.partnerCode === lead.partnerCode);
    if (!partner) return;
    const id = `cr_${eventId}`;
    if (commissionRecords.some((record) => record.id === id)) return;
    const commissionAmount = commissionFor(partner, product, base);
    const now = new Date().toISOString();
    setCommissionRecords((previous) => [...previous, {
      id, partnerId: partner.id, partnerCode: partner.partnerCode || '', leadId: lead.id, studentName: lead.studentName,
      product, description, baseAmount: base, currency, commissionAmount, approvedAt: now, approvedBy,
    }]);
    setPartners((previous) => previous.map((item) => item.id !== partner.id ? item : {
      ...item,
      activityHistory: [...(item.activityHistory || []), {
        id: `activity-${partner.id}-${now}-${id}`, type: 'commission_approved', title: 'Commission approved',
        description: `${lead.studentName}: ${product}, ${description}. Commission ${formatMoney(commissionAmount, currency)}.`, actor: approvedBy, timestamp: now,
      }],
    }));
  };

  const handleDisbursementApproved = (lead: StudentLead, tranche: { id: string; trancheNumber: number; amount: string }, approvedBy: string) =>
    recordCommission(lead, 'Education Loan', `Tranche ${tranche.trancheNumber}`, parseAmount(tranche.amount), approvedBy, `${lead.id}_${tranche.id}`, currencyOf(tranche.amount));

  const handleSaleApproved = (lead: StudentLead, opportunity: { id: string; product: string; amount?: string }, approvedBy: string) =>
    recordCommission(lead, opportunity.product, 'Product sold', parseAmount(opportunity.amount), approvedBy, `${lead.id}_${opportunity.id}`, currencyOf(opportunity.amount));

  /** A checker's decision from Payment Approvals (already OTP-verified). Approvals create the partner commission. */
  const handleApprovalDecision = (request: ApprovalRequest, decision: ApprovalDecision, note?: string) => {
    const lead = leads.find((item) => item.id === request.leadId);
    if (!lead) return;
    const result = applyDecision(lead, request, decision, actor, note);
    handleUpdateLead(result.lead);
    if (result.approvedTranche) handleDisbursementApproved(result.lead, result.approvedTranche, actor.name);
    if (result.approvedOpportunity) handleSaleApproved(result.lead, result.approvedOpportunity, actor.name);
  };

  const handleRaiseInvoice = (partner: Partner, month: string, raisedBy: string): string | undefined => {
    const result = buildInvoice(commissionRecords, invoices, partner, month, raisedBy);
    if ('error' in result) return result.error;
    const now = new Date().toISOString();
    setInvoices((previous) => [...previous, result.invoice]);
    setPartners((previous) => previous.map((item) => item.id !== partner.id ? item : {
      ...item,
      activityHistory: [...(item.activityHistory || []), {
        id: `activity-${partner.id}-${now}-inv`, type: 'invoice_raised', title: 'Invoice raised',
        description: `${result.invoice.invoiceNo} for ${formatMoney(result.invoice.amount, result.invoice.currency)}.`, actor: raisedBy, timestamp: now,
      }],
    }));
    return undefined;
  };

  const handleInvoiceStatus = (invoiceId: string, status: Exclude<InvoiceStatus, 'Raised'>, note?: string): string | undefined => {
    const result = setInvoiceStatus(invoices, invoiceId, status, 'Finance Team', note);
    if ('error' in result) return result.error;
    const target = invoices.find((invoice) => invoice.id === invoiceId)!;
    const now = new Date().toISOString();
    setInvoices(result.invoices);
    setPartners((previous) => previous.map((item) => item.id !== target.partnerId ? item : {
      ...item,
      activityHistory: [...(item.activityHistory || []), {
        id: `activity-${item.id}-${now}-pay`, type: 'payment_updated', title: `Invoice ${status.toLowerCase()}`,
        description: `${target.invoiceNo} marked ${status}${note ? `: ${note}` : ''}.`, actor: 'Finance Team', timestamp: now,
      }],
    }));
    return undefined;
  };

  const handleNavigateToAllLeads = (filter = 'all') => {
    setKpiFilter(filter);
    setCurrentView('leads_list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInitiateCall = (lead: StudentLead) => {
    setActiveCallingLead(lead);
    setIsLiveCallMode(true);
    setIsCallModalOpen(true);
  };

  const handleReassignLead = (leadId: string, newOwner: string, reason = 'Manager manual reallocation') => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        const derivedTeam = newOwner.includes('Ankit') ? 'Banking & Forex Team' : 'Education Loan Team';
        const { updatedLead } = createLeadAssignment(lead, newOwner, derivedTeam, reason, 'Manager Virendra');
        const now = new Date().toISOString();
        return {
          ...updatedLead,
          acquireLifecycle: updatedLead.acquireLifecycle
            ? {
                ...updatedLead.acquireLifecycle,
                owner: newOwner,
                ownerAssignedAt: now,
                qualificationOwner: newOwner,
                qualificationOwnerAssignedAt: now,
              }
            : {
                portalState: getEffectivePortalState(updatedLead),
                owner: newOwner,
                ownerAssignedAt: now,
                qualificationOwner: newOwner,
                qualificationOwnerAssignedAt: now,
                qualificationHistory: [],
                signup: { status: 'Not Started' as const },
                handoff: { status: 'Not Eligible' as const },
              },
        };
      })
    );
  };

  const handleBulkReassignLeads = (leadsToAssign: StudentLead[], assignment: { agentId?: string }) => {
    if (!assignment.agentId) return;
    const newOwner = assignment.agentId;
    const derivedTeam = newOwner.includes('Ankit') ? 'Banking & Forex Team' : newOwner.includes('John') ? 'Footwork' : 'Zolve';
    setLeads((prev) =>
      prev.map((lead) => {
        if (!leadsToAssign.find(l => l.id === lead.id)) return lead;
        const { updatedLead } = createLeadAssignment(lead, newOwner, derivedTeam, 'Bulk reallocation for workload balance', 'Manager Virendra');
        const now = new Date().toISOString();
        return {
          ...updatedLead,
          acquireLifecycle: updatedLead.acquireLifecycle
            ? {
                ...updatedLead.acquireLifecycle,
                owner: newOwner,
                ownerAssignedAt: now,
                qualificationOwner: newOwner,
                qualificationOwnerAssignedAt: now,
              }
            : {
                portalState: getEffectivePortalState(updatedLead),
                owner: newOwner,
                ownerAssignedAt: now,
                qualificationOwner: newOwner,
                qualificationOwnerAssignedAt: now,
                qualificationHistory: [],
                signup: { status: 'Not Started' as const },
                handoff: { status: 'Not Eligible' as const },
              },
        };
      })
    );
  };

  const handleOpenEducationLoan = (lead?: StudentLead) => {
    if (lead) {
      setSelectedLeadId(lead.id);
    } else if (!selectedLeadId && leads.length > 0) {
      const loanLead = leads.find((l) => l.educationLoan === 'Yes' || l.productOpportunities.some((p) => p.product === 'Education Loan')) || leads[0];
      setSelectedLeadId(loanLead.id);
    }
    setCurrentView('education_loan');
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  };

  const handleOpenEducationLoanJourney = (
    lead: StudentLead,
    opportunityId: string,
    applicationId?: string,
    loanProductFlow?: any
  ) => {
    setSelectedLeadId(lead.id);
    setSelectedEducationLoanApplicationId(applicationId || null);
    setSelectedLoanProductFlow(loanProductFlow);
    setCurrentView('education_loan_journey');
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  };

  const handleExtendKpiDeadline = (leadId: string, reason: string) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        const activity: ActivityItem = {
          id: `act_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'Manager Virendra',
          type: 'system',
          title: 'KPI Deadline Extended by Manager',
          description: `Deadline extended. Reason: "${reason}". KPI status restored to On Track.`,
        };
        return {
          ...lead,
          kpiStatus: 'On Track',
          kpiOverdueMinutes: undefined,
          escalationStatus: 'Not Escalated',
          activities: [activity, ...lead.activities],
        };
      })
    );
  };

  const handleResolveEscalation = (leadId: string) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          escalationStatus: 'Not Escalated',
        };
      })
    );
  };

  const handleCreateTeamMember = (newMember: TeamMember) => {
    setTeamMembers(prev => [newMember, ...prev]);
  };

  const handleApproveTeamMember = (memberId: string) => {
    setTeamMembers(prev =>
      prev.map(member => {
        if (member.id !== memberId) return member;
        return {
          ...member,
          status: 'Active' as const,
          headApprovedAt: new Date().toISOString(),
          headApprovedBy: 'Head',
          approvalHistory: [
            ...member.approvalHistory,
            {
              timestamp: new Date().toISOString(),
              action: 'approved' as const,
              actor: 'Head',
              actorRole: 'Head' as const,
            },
          ],
        };
      })
    );
  };

  const handleRejectTeamMember = (memberId: string, reason: string) => {
    setTeamMembers(prev =>
      prev.map(member => {
        if (member.id !== memberId) return member;
        return {
          ...member,
          status: 'Inactive' as const,
          headRejectionReason: reason,
          approvalHistory: [
            ...member.approvalHistory,
            {
              timestamp: new Date().toISOString(),
              action: 'rejected' as const,
              actor: 'Head',
              actorRole: 'Head' as const,
              reason,
            },
          ],
        };
      })
    );
  };

  const handleSaveCallOutcome = (
    leadId: string,
    outcome: string,
    notes: string,
    nextCallIso: string,
    newStatus: LeadStatus,
    durationSeconds: number
  ) => {
    setLeads((prevLeads) =>
      prevLeads.map((l) => {
        if (l.id !== leadId) return l;

        const newCallLog: CallLogItem = {
          id: `c_${Date.now()}`,
          timestamp: new Date().toISOString(),
          rmName: 'Virendra (You)',
          durationSeconds,
          outcome,
          notes,
          scheduledNextCall: nextCallIso,
        };

        const newActivity: ActivityItem = {
          id: `act_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'Virendra (RM)',
          type: 'call',
          title: `Call Logged: ${outcome}`,
          description: `Duration: ${durationSeconds}s. Notes: "${notes || 'None'}". Next call scheduled.`,
        };

        return {
          ...l,
          callingStatus: outcome === 'Callback Requested' ? 'Callback Scheduled' : (outcome === 'Connected' ? 'Connected' : l.callingStatus),
          noOfAttempts: l.noOfAttempts + 1,
          lastCallAt: new Date().toISOString(),
          lastCallOutcome: outcome as any,
          kpiStatus: 'On Track' as KPIStatus, // Action resets SLA / KPI
          kpiOverdueMinutes: undefined,
          nextCallAt: nextCallIso,
          lastActionAt: new Date().toISOString(),
          lastActionBy: 'Virendra',
          leadStatus: newStatus,
          callLogs: [newCallLog, ...l.callLogs],
          activities: [newActivity, ...l.activities],
          notes: notes ? [notes, ...l.notes] : l.notes,
        };
      })
    );
  };

  const handleUpdateLead = (updatedLead: StudentLead) => {
    setLeads((prev) => prev.map((l) => (l.id === updatedLead.id ? updatedLead : l)));
  };

  const handleImportLeads = (newLeads: StudentLead[]) => {
    setLeads((prev) => [...newLeads, ...prev]);
    setKpiFilter('all');
  };

  const handleCreateLead = (newLead: StudentLead) => {
    setLeads((prev) => [newLead, ...prev]);
  };

  const getKpiFilterLabel = () => {
    switch (kpiFilter) {
      case 'new_leads':
        return 'New Leads';
      case 'calls_due':
        return 'Calls Due Today';
      case 'callbacks':
        return 'Callback Scheduled';
      case 'sla_breached':
        return 'SLA Breached';
      case 'overdue_kpi':
        return 'SLA Overdue';
      case 'active':
        return 'Active Pipeline';
      default:
        if (kpiFilter.startsWith('product_')) {
          return `Product: ${kpiFilter.replace('product_', '').replace(/_/g, ' ')}`;
        }
        return undefined;
    }
  };

  if (onPartnerPortalRoute) {
    return (
      <PartnerPublicPortal
        commissionRecords={commissionRecords}
        invoices={invoices}
        onRaiseInvoice={(partner, month) => handleRaiseInvoice(partner, month, partnerAccount?.name || partner.businessName)}
        partners={partners}
        leads={leads}
        account={partnerAccount}
        onSignup={handlePartnerSignup}
        onLogin={handlePartnerLogin}
        onLogout={() => setPartnerSessionPhone(null)}
        onSubmitProfile={handlePartnerProfileSubmit}
        onUploadLeads={(uploadedLeads) => setLeads((previous) => [...uploadedLeads, ...previous])}
        onSelectLead={() => undefined}
        onExitToInternal={() => goToPartnerSite(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans antialiased">
      {currentView !== 'partner_portal' && (
        <>
          {/* Top Header */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenBulkUpload={() => setIsBulkUploadOpen(true)}
        onOpenNewLead={() => setIsChoiceModalOpen(true)}
        activeOverdueCount={overdueCount}
        onSelectOverdueFilter={() => {
          if (currentView === 'dashboard') {
            handleNavigateToAllLeads('sla_breached');
          } else {
            setKpiFilter(kpiFilter === 'sla_breached' ? 'all' : 'sla_breached');
          }
        }}
        currentView={currentView as 'dashboard' | 'manager' | 'leads_list' | 'detail' | 'education_loan'}
        onChangeView={(view) => {
          setCurrentView(view as any);
          if (view === 'leads_list') setKpiFilter('all');
        }}
        onBackToDashboard={handleBackToDashboard}
      />

      {/* Nexus Center and Role Navigation */}
      <div className="bg-white border-b border-slate-200 px-3 py-2 flex flex-wrap items-center gap-3 sticky top-0 z-10">
        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2">Centers</span>
          <button type="button" onClick={() => handleSelectNexusCenter('qualification')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeNexusCenter === 'qualification' && currentView === 'qualification' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Qualification Center</button>
          <button type="button" onClick={() => handleSelectNexusCenter('monetization')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeNexusCenter === 'monetization' && currentView === 'monetization' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Monetization Center</button>
          <button type="button" onClick={() => handleSelectNexusCenter('partner_management')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeNexusCenter === 'partner_management' && (currentView === 'partner_management' || currentView === 'bde') ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Partner Management</button>
        </div>
        <div className="hidden h-6 w-px bg-slate-200 sm:block" />
        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2">Role level</span>
          {[
            { role: 'agent' as const, label: 'RM' },
            { role: 'manager' as const, label: 'Manager' },
            { role: 'head' as const, label: 'Head' },
            ...(activeNexusCenter === 'partner_management' ? [{ role: 'bde' as const, label: 'BDE' }, { role: 'finance' as const, label: 'Finance' }] : []),
          ].map(({ role, label }) => (
            <button key={role} type="button" onClick={() => handleSwitchRole(role)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${currentRole === role ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="hidden h-6 w-px bg-slate-200 sm:block" />
        <button type="button" onClick={() => goToPartnerSite(true)} className="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-slate-100 text-slate-700 hover:bg-slate-200">Partner Portal</button>
      </div>
        </>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full px-3 py-4">
        {currentView === 'monetization' ? (
          <MonetizationCenter
            leads={centerScopedLeads}
            activeSection={monetizationSection}
            onSectionChange={setMonetizationSection}
            onSelectLead={handleSelectLead}
            onClaimLead={handleClaimLead}
            onReleaseLead={handleReleaseLead}
            onMarkSignup={handleMarkSignup}
            onUpdateLead={handleUpdateLead}
            onOpenEducationLoan={handleOpenEducationLoan}
            roleLevel={currentRole === 'agent' ? 'rm' : currentRole === 'manager' ? 'manager' : 'head'}
            actor={actor}
            onApprovalDecision={handleApprovalDecision}
            onOpenNewLead={() => setIsChoiceModalOpen(true)}
            onOpenBulkUpload={() => setIsBulkUploadOpen(true)}
            onViewAllLeads={handleNavigateToAllLeads}
            onOpenTeamManagement={() => setCurrentView('team_management')}
            onOpenPartnerManagement={() => handleSelectNexusCenter('partner_management')}
            partners={centerScopedPartners}
            teamMembers={centerScopedTeamMembers}
          />
        ) : currentView === 'dashboard' ? (
          currentRole === 'team_lead' ? (
            /* Team Lead Dashboard */
            <TeamLeadDashboard
              leads={leads}
              teamMembers={teamMembers}
              onSelectLead={handleSelectLead}
              onBulkAssignLeads={handleBulkReassignLeads}
              onViewLeadManagement={() => handleNavigateToAllLeads('all')}
              onViewTeamManagement={() => setCurrentView('team_management')}
              onViewPartnerManagement={() => handleSelectNexusCenter('partner_management')}
            />
          ) : (
            /* Operational RM Dashboard V1 */
            <RmDashboard
              leads={leads}
              onSelectLead={handleSelectLead}
              onOpenNewLead={() => setIsChoiceModalOpen(true)}
              onOpenBulkUpload={() => setIsBulkUploadOpen(true)}
              onViewAllLeads={handleNavigateToAllLeads}
            />
          )
        ) : currentView === 'partner_portal' ? (
          <PartnerPortal
            commissionRecords={commissionRecords}
            invoices={invoices}
            onRaiseInvoice={(partner, month) => handleRaiseInvoice(partner, month, partner.businessName)}
            partners={partners}
            leads={leads}
            onUploadLeads={(uploadedLeads) => setLeads((previous) => [...uploadedLeads, ...previous])}
            onSelectLead={handleSelectLead}
            onBackToNexus={() => {
              setActiveNexusCenter('monetization');
              setCurrentView('monetization');
            }}
          />
        ) : currentView === 'bde' ? (
          /* BDE Workspace - partner network and read-only lead progress */
          <BdeWorkspace
            leads={leads}
            partners={partners}
            bdeUserId="bde_001"
            bdeName="BDE User"
            activeSection={bdeSection}
            onSectionChange={setBdeSection}
            onSelectLead={handleSelectLead}
            onSelectPartner={(partner) => {
              setSelectedPartnerId(partner.id);
              setCurrentView('partner_detail');
            }}
            onOpenNewPartner={() => {
              setEditingPartner(null);
              setCurrentView('partner_form' as any);
            }}
          />
        ) : currentView === 'qualification' ? (
          /* Qualification Center - qualification workspace */
          <AcquisitionCenter
            leads={centerScopedLeads}
            activeSection={acquisitionSection}
            onSectionChange={setAcquisitionSection}
            onSelectLead={handleSelectLead}
            qualificationOwner={CURRENT_RM}
            role={currentRole === 'head' ? 'head' : currentRole === 'manager' ? 'manager' : 'rm'}
            partners={centerScopedPartners}
            onClaimLead={handleClaimLead}
            onReleaseLead={handleReleaseLead}
            onMarkSignup={handleMarkSignup}
            onUpdateLead={handleUpdateLead}
            onOpenEducationLoan={handleOpenEducationLoan}
            onOpenTeamManagement={() => setCurrentView('team_management')}
            onOpenPartnerManagement={() => handleSelectNexusCenter('partner_management')}
            showLegacyClaimedLeads={currentRole !== 'agent'}
            onOpenNewLead={() => setIsChoiceModalOpen(true)}
          />
        ) : currentView === 'leads_list' ? (
          /* Full Lead Management Screen (Answers: "Show me all my leads") */
          <div className="space-y-4">
            {/* Financial Summary Boxes - Top of Lead Management */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg border border-emerald-200">
                <div className="text-xs font-semibold text-emerald-700 uppercase">Total Commission</div>
                <div className="text-2xl font-bold text-emerald-900 mt-1">₹44.2L</div>
              </div>
              <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                <div className="text-xs font-semibold text-blue-700 uppercase">Total Pipeline</div>
                <div className="text-2xl font-bold text-blue-900 mt-1">₹2.09 Cr</div>
              </div>
              <div className="p-3 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
                <div className="text-xs font-semibold text-purple-700 uppercase">Pending to Partners</div>
                <div className="text-2xl font-bold text-purple-900 mt-1">₹15.8L</div>
              </div>
            </div>

            {/* Context breadcrumb & switch back to Dashboard */}
            <div className="flex items-center justify-between bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBackToDashboard}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>← Back to Dashboard</span>
                </button>
                <span className="text-xs text-slate-400">|</span>
                <span className="text-xs font-bold text-slate-900">
                  Lead Management — All Active Leads (128)
                </span>
                {kpiFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-50 text-[#2563EB] border border-blue-200 px-2 py-0.5 rounded-md">
                    <Filter className="w-3 h-3" />
                    <span>Filtered by: {getKpiFilterLabel()}</span>
                    <button
                      onClick={() => setKpiFilter('all')}
                      className="ml-1 hover:underline text-xs"
                    >
                      ✕
                    </button>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsNewLeadOpen(true)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                >
                  + Create Lead
                </button>
              </div>
            </div>

            {/* Clean, High-Density Master Table */}
            <LeadTable
              leads={displayLeads}
              onSelectLead={handleSelectLead}
              showClaimOwnership
              kpiFilterLabel={getKpiFilterLabel()}
              onClearKpiFilter={() => setKpiFilter('all')}
            />
          </div>
        ) : currentView === 'team_management' ? (
          /* Team Management Page */
          <TeamManagementPage
            teamMembers={centerScopedTeamMembers}
            onSelectTeamMember={(member) => {
              setSelectedTeamMemberId(member.id);
              setCurrentView('team_member_detail');
            }}
            onEditTeamMember={(member) => {
              alert(`Edit team member: ${member.name}`);
            }}
            onDeactivateTeamMember={(memberId) => {
              setTeamMembers(prev =>
                prev.map(m =>
                  m.id === memberId
                    ? { ...m, status: m.status === 'Active' ? 'Pending Approval' : 'Active' }
                    : m
                )
              );
            }}
            onReassignTeamMember={(memberId, newManagerId) => {
              alert(`Reassign member ${memberId} to manager ${newManagerId}`);
            }}
            onOpenTeamOnboarding={() => setIsTeamOnboardingOpen(true)}
          />
        ) : currentView === 'partner_management' && currentRole === 'finance' ? (
          <FinanceWorkspace partners={partners} invoices={invoices} records={commissionRecords} financeName="Finance Team" onUpdateStatus={handleInvoiceStatus} />
        ) : currentView === 'partner_management' ? (
          /* Partner Management Page */
          <PartnerManagementCenter
            role={currentRole === 'head' ? 'head' : currentRole === 'manager' ? 'manager' : 'rm'}
            partners={centerScopedPartners}
            activeSection={partnerSection}
            onSectionChange={setPartnerSection}
            onSelectPartner={(partner) => {
              setSelectedPartnerId(partner.id);
              setCurrentView('partner_detail');
            }}
            onEditPartner={(partner) => {
              setEditingPartner(partner as unknown as PartnerMaster);
              setCurrentView('partner_form' as any);
            }}
            onApprovePartner={(partnerId) => {
              const now = new Date().toISOString();
              setPartners(prev =>
                prev.map(p =>
                  p.id === partnerId
                    ? {
                        ...p,
                        headApprovedAt: now,
                        headApprovedBy: 'Head',
                        status: 'Active',
                        partnerCode: p.partnerCode || generatePartnerCode(prev),
                        activityHistory: [
                          ...(p.activityHistory || []),
                          { id: `activity-${partnerId}-${now}`, type: 'approved', title: 'Partner approved', description: 'Partner onboarding approved by Head.', actor: 'Head User', timestamp: now },
                        ],
                      }
                    : p
                )
              );
            }}
            onRejectPartner={(partnerId, reason) => {
              const now = new Date().toISOString();
              setPartners(prev =>
                prev.map(p =>
                  p.id === partnerId
                    ? {
                        ...p,
                        headRejectionReason: reason,
                        status: 'Rejected by Head',
                        activityHistory: [
                          ...(p.activityHistory || []),
                          { id: `activity-${partnerId}-${now}`, type: 'rejected', title: 'Partner rejected', description: reason, actor: 'Head User', timestamp: now },
                        ],
                      }
                    : p
                )
              );
            }}
            onOpenPartnerOnboarding={() => {
              setEditingPartner(null);
              setCurrentView('partner_form' as any);
            }}
            currentUserId={currentRole === 'head' ? 'HEAD' : currentRole === 'manager' ? CHECKER_ONE.id : 'U1001'}
          />
        ) : currentView === 'team_member_detail' ? (
          /* Team Member Detail View */
          selectedTeamMemberId ? (
            <TeamMemberDetailView
              member={teamMembers.find(m => m.id === selectedTeamMemberId)!}
              memberLeads={leads.filter(l => l.leadOwner === selectedTeamMemberId)}
              onBack={() => setCurrentView('team_management')}
              onEdit={(member) => {
                alert(`Edit team member: ${member.name}`);
              }}
              onDeactivate={(memberId) => {
                setTeamMembers(prev =>
                  prev.map(m =>
                    m.id === memberId
                      ? { ...m, status: m.status === 'Active' ? 'Pending Approval' : 'Active' }
                      : m
                  )
                );
              }}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <p className="text-sm text-slate-600">Team member not found</p>
            </div>
          )
        ) : currentView === 'partner_form' ? (
          <PartnerOnboardingModal
            onClose={() => {
              setEditingPartner(null);
              setCurrentView(currentRole === 'bde' ? 'bde' : 'partner_management');
            }}
            bdOwnerId={currentRole === 'bde' ? 'bde_001' : 'U1001'}
            bdOwnerName={currentRole === 'bde' ? 'BDE User' : 'Arun'}
            initialPartner={editingPartner || undefined}
            existingPartnerId={editingPartner?.id}
            headOffices={partners.map((p) => ({
              id: p.id,
              name: p.businessName,
              panNumber: p.pan || p.panNumber || '',
              gstNumber: p.gst || p.gstNumber,
              cin: p.cin,
            }))}
            onSubmit={(master, commissions, documents, existingPartnerId, submit) => {
              if (!submit) {
                const contact = master.contactSameAsOwner
                  ? { name: master.ownerName, email: master.ownerEmail, phone: master.ownerPhone }
                  : master.contacts[0] || { name: '', email: '', phone: '' };
                const draftPartner: Partner = {
                  id: existingPartnerId || `draft_${Date.now()}`,
                  partnerCode: '',
                  status: 'Draft',
                  businessName: master.legalBusinessName || 'Untitled Partner',
                  partnerType: master.partnerType,
                  pan: master.panNumber,
                  panNumber: master.panNumber,
                  cin: master.cin,
                  gstNumber: master.gstNumber,
                  ownerName: master.ownerName,
                  ownerEmail: master.ownerEmail,
                  ownerPhone: master.ownerPhone,
                  contactPersonName: contact.name,
                  contactPersonEmail: contact.email,
                  contactPersonPhone: contact.phone,
                  registeredAddress: { ...master.registeredAddress, street: master.registeredAddress.addressLine1 },
                  operatingAddress: master.operatingAddress ? { ...master.operatingAddress, street: master.operatingAddress.addressLine1 } : undefined,
                  bdeUserId: master.bdOwnerId,
                  bdeName: master.bdOwnerName,
                  ...draftTeamOf(master.bdOwnerId),
                  locationId: '',
                  sourceCode: 'PARTNER_DRAFT',
                  createdAt: new Date().toISOString(),
                  eligibleProducts: [],
                  commissions: [],
                  documents: [],
                  totalLeadsGenerated: 0,
                  leadsConverted: 0,
                  activeLeads: 0,
                  approvalHistory: [],
                  draftCreatedBy: master.bdOwnerId,
                };
                setPartners((previous) => [draftPartner, ...previous.filter((p) => p.id !== draftPartner.id)]);
                setCurrentView('partner_management');
                return;
              }

              if (existingPartnerId && currentRole === 'bde') {
                const now = new Date().toISOString();
                const existing = partners.find((partner) => partner.id === existingPartnerId);
                if (existing) {
                  const contact = master.contactSameAsOwner
                    ? { name: master.ownerName, email: master.ownerEmail, phone: master.ownerPhone }
                    : master.contacts[0] || { name: '', email: '', phone: '' };
                  const changes: Partial<Partner> = {
                    businessName: master.legalBusinessName,
                    partnerType: master.partnerType,
                    pan: master.panNumber,
                    panNumber: master.panNumber,
                    cin: master.cin,
                    gstNumber: master.gstNumber,
                    ownerName: master.ownerName,
                    ownerEmail: master.ownerEmail,
                    ownerPhone: master.ownerPhone,
                    contactPersonName: contact.name,
                    contactPersonEmail: contact.email,
                    contactPersonPhone: contact.phone,
                    registeredAddress: { ...master.registeredAddress, street: master.registeredAddress.addressLine1 },
                    operatingAddress: master.operatingAddress ? { ...master.operatingAddress, street: master.operatingAddress.addressLine1 } : undefined,
                    countryPotential: master.countryPotential,
                    productRestrictions: master.productRestrictions,
                    eligibleProducts: commissions.map((commission) => commission.product),
                    commissions: commissions.map((commission) => ({
                      product: commission.product,
                      type: commission.commissionType === 'Percentage' ? 'Percentage' : 'Fixed',
                      value: commission.tiers[0]?.commissionValue || 0,
                    })),
                  };
                  const request: PartnerEditRequest = {
                    id: `edit-request-${existingPartnerId}-${now}`,
                    status: 'Pending',
                    requestedBy: 'BDE User',
                    requestedAt: now,
                    changes,
                  };
                  setPartners((previous) => previous.map((partner) => partner.id === existingPartnerId
                    ? {
                        ...partner,
                        pendingEditRequest: request,
                        editRequests: [...(partner.editRequests || []), request],
                        activityHistory: [
                          ...(partner.activityHistory || []),
                          {
                            id: `activity-${existingPartnerId}-${now}`,
                            type: 'edit_requested',
                            title: 'Partner edit requested',
                            description: 'BDE submitted partner changes for approval.',
                            actor: 'BDE User',
                            timestamp: now,
                          },
                        ],
                      }
                    : partner));
                }
                setEditingPartner(null);
                setCurrentView('bde');
                return;
              }

              if (existingPartnerId) {
                const result = submit
                  ? partnersDb.submitPartner(existingPartnerId, 'BD')
                  : partnersDb.updatePartner(existingPartnerId, master);
                if (result.success) {
                  setEditingPartner(null);
                  setCurrentView('partner_detail');
                }
                return;
              }
              const result = partnersDb.createPartner({ ...master, submit: Boolean(submit), skipValidation: !submit });
              if (result.success && result.data) {
                commissions.forEach((c) => partnersDb.setCommission(result.data!.id, { partnerId: result.data!.id, product: c.product, tierMetric: c.tierMetric, commissionType: c.commissionType, effectiveFrom: c.effectiveFrom, status: 'Active', tiers: c.tiers }));
                documents.forEach((d) => partnersDb.addDocument(result.data!.id, { documentType: d.type, fileName: d.fileName, fileUrl: '#', uploadedBy: 'U1001' }));
                setCurrentView('partner_management');
              }
            }}
            onSaveSection={(section, master, commissions, documents, existingPartnerId) => {
              const contact = master.contactSameAsOwner
                ? { name: master.ownerName, email: master.ownerEmail, phone: master.ownerPhone }
                : master.contacts[0] || { name: '', email: '', phone: '' };
              const draftPartner: Partner = {
                id: existingPartnerId || `draft_${Date.now()}`,
                partnerCode: '', status: 'Draft', businessName: master.legalBusinessName || 'Untitled Partner',
                partnerType: master.partnerType, pan: master.panNumber, panNumber: master.panNumber, cin: master.cin, gstNumber: master.gstNumber,
                ownerName: master.ownerName, ownerEmail: master.ownerEmail, ownerPhone: master.ownerPhone,
                contactPersonName: contact.name, contactPersonEmail: contact.email, contactPersonPhone: contact.phone,
                registeredAddress: { ...master.registeredAddress, street: master.registeredAddress.addressLine1 },
                operatingAddress: master.operatingAddress ? { ...master.operatingAddress, street: master.operatingAddress.addressLine1 } : undefined,
                bdeUserId: master.bdOwnerId, bdeName: master.bdOwnerName, ...draftTeamOf(master.bdOwnerId), locationId: '', sourceCode: 'PARTNER_DRAFT',
                createdAt: new Date().toISOString(), eligibleProducts: [], commissions: [], documents: [], totalLeadsGenerated: 0, leadsConverted: 0, activeLeads: 0,
                approvalHistory: [], draftCreatedBy: master.bdOwnerId,
              };
              setPartners((previous) => [draftPartner, ...previous.filter((p) => p.id !== draftPartner.id)]);
            }}
          />
        ) : currentView === 'partner_detail' ? (
          selectedPartnerId ? (
            <PartnerDetailView
              commissionRecords={currentRole === 'agent' ? undefined : commissionRecords}
              invoices={invoices}
              partner={partners.find(p => p.id === selectedPartnerId)!}
              partnerLeads={leads.filter(l => l.partnerCode === partners.find(p => p.id === selectedPartnerId)?.partnerCode)}
              onBack={() => setCurrentView(currentRole === 'bde' ? 'bde' : 'partner_management')}
              readOnly={currentRole === 'bde'}
              onRequestEdit={(partner) => {
                setEditingPartner(toPartnerMasterForEdit(partner));
                setCurrentView('partner_form' as any);
              }}
              onApproveEditRequest={(partnerId) => {
                const now = new Date().toISOString();
                setPartners((previous) => previous.map((partner) => {
                  if (partner.id !== partnerId || !partner.pendingEditRequest) return partner;
                  const request = partner.pendingEditRequest;
                  return {
                    ...partner,
                    ...request.changes,
                    pendingEditRequest: undefined,
                    editRequests: (partner.editRequests || []).map((item) => item.id === request.id ? { ...item, status: 'Approved' as const, reviewedBy: 'Head User', reviewedAt: now } : item),
                    activityHistory: [
                      ...(partner.activityHistory || []),
                      { id: `activity-${partnerId}-${now}`, type: 'approved', title: 'Partner edit approved', description: 'Approved BDE changes are now active.', actor: 'Head User', timestamp: now },
                    ],
                  };
                }));
              }}
              onRejectEditRequest={(partnerId, comment) => {
                const now = new Date().toISOString();
                setPartners((previous) => previous.map((partner) => {
                  if (partner.id !== partnerId || !partner.pendingEditRequest) return partner;
                  const request = partner.pendingEditRequest;
                  return {
                    ...partner,
                    pendingEditRequest: undefined,
                    editRequests: (partner.editRequests || []).map((item) => item.id === request.id ? { ...item, status: 'Rejected' as const, reviewedBy: 'Head User', reviewedAt: now, comment } : item),
                    activityHistory: [
                      ...(partner.activityHistory || []),
                      { id: `activity-${partnerId}-${now}`, type: 'rejected', title: 'Partner edit rejected', description: comment, actor: 'Head User', timestamp: now },
                    ],
                  };
                }));
              }}
              onReviewDocument={(partnerId, fileName, decision) => {
                const now = new Date().toISOString();
                setPartners((previous) => previous.map((partner) => partner.id === partnerId ? {
                  ...partner,
                  documents: partner.documents.map((document) => document.fileName === fileName ? { ...document, status: decision === 'approve' ? 'Approved' : 'Rejected', reviewedBy: 'Head User', reviewedAt: now, rejectionReason: decision === 'reject' ? 'Document rejected for mock review.' : undefined } : document),
                  activityHistory: [
                    ...(partner.activityHistory || []),
                    { id: `activity-${partnerId}-${now}`, type: 'document_review', title: `Document ${decision === 'approve' ? 'approved' : 'rejected'}`, description: `${fileName} was reviewed.`, actor: 'Head User', timestamp: now },
                  ],
                } : partner));
              }}
              onEdit={(partner) => {
                setEditingPartner(partner as unknown as PartnerMaster);
                setCurrentView('partner_form' as any);
              }}
              onApprove={(partnerId) => {
                setPartners(prev =>
                  prev.map(p =>
                    p.id === partnerId
                      ? { ...p, headApprovedAt: new Date().toISOString(), headApprovedBy: 'Head', status: 'Active', partnerCode: p.partnerCode || generatePartnerCode(prev) }
                      : p
                  )
                );
              }}
              onReject={(partnerId, reason) => {
                setPartners(prev =>
                  prev.map(p =>
                    p.id === partnerId
                      ? { ...p, headRejectionReason: reason, status: 'Rejected by Head' }
                      : p
                  )
                );
              }}
              availableBds={[
                { id: 'bde_001', name: 'BDE User' },
                { id: 'bde_002', name: 'BDE User 2' },
                { id: 'bde_003', name: 'BDE User 3' },
              ]}
              onReassignBd={(partnerId, bdId, bdName) => {
                const now = new Date().toISOString();
                setPartners(prev =>
                  prev.map(p => {
                    if (p.id !== partnerId) return p;
                    return {
                      ...p,
                      bdeUserId: bdId,
                      bdeName: bdName,
                      ownershipHistory: [
                        ...(p.ownershipHistory || []),
                        {
                          id: `owner-${partnerId}-${now}`,
                          previousOwner: p.bdeName || p.bdeUserId,
                          newOwner: bdName,
                          changedBy: currentRole === 'head' ? 'Head User' : 'Manager Virendra',
                          changedAt: now,
                          reason: 'Partner reassigned',
                        },
                      ],
                      activityHistory: [
                        ...(p.activityHistory || []),
                        {
                          id: `activity-${partnerId}-${now}`,
                          type: 'reassigned',
                          title: 'Partner reassigned',
                          description: `Owner changed from ${p.bdeName || p.bdeUserId} to ${bdName}.`,
                          actor: currentRole === 'head' ? 'Head User' : 'Manager Virendra',
                          timestamp: now,
                        },
                      ],
                    };
                  })
                );
              }}
              onEditCommissions={(partner) => {
                setCommissionEditorPartnerId(partner.id);
              }}
              onSelectLead={(lead) => handleSelectLead(lead)}
              userRole={currentRole === 'head' ? 'head' : 'maker'}
              onReviewCommissionRequest={(partnerId, requestId, decision, comment) => {
                setPartners((prev) =>
                  prev.map((p) => {
                    if (p.id !== partnerId) return p;
                    const requests = (p.commissionChangeRequests || []).map((r) => {
                      if (r.id !== requestId) return r;
                      return {
                        ...r,
                        status: decision === 'approve' ? ('Approved' as const) : ('Rejected' as const),
                        reviewedBy: 'Head',
                        reviewedAt: new Date().toISOString(),
                        comment,
                      };
                    });
                    const approved = decision === 'approve'
                      ? requests.find((r) => r.id === requestId)
                      : undefined;
                    return {
                      ...p,
                      commissionChangeRequests: requests,
                      ...(approved
                        ? {
                            commissionSlabs: approved.proposedTerms,
                            commissions: approved.proposedTerms.map((c) => ({
                              product: c.product,
                              type: c.commissionType,
                              value: c.slabs[0]?.value ?? 0,
                            })),
                          }
                        : {}),
                    };
                  })
                );
              }}
              onReviewProductRestrictions={(partnerId, decision, reason) => {
                setPartners((prev) => prev.map((p) => {
                  if (p.id !== partnerId || !p.productRestrictions) return p;
                  return {
                    ...p,
                    productRestrictions: {
                      ...p.productRestrictions,
                      status: decision === 'approve' ? 'Approved' : 'Rejected',
                      approvedBy: 'Head',
                      approvedAt: new Date().toISOString(),
                      rejectionReason: decision === 'reject' ? reason : undefined,
                    },
                  };
                }));
              }}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <p className="text-sm text-slate-600">Partner not found</p>
            </div>
          )
        ) : currentView === 'education_loan_journey' ? (
          /* Dedicated Education Loan Journey - Multi-stage Application */
          currentLead ? (
            <EducationLoanJourneyPage
              lead={currentLead}
              opportunityId="opp_placeholder" // TODO: Pass actual opportunity ID
              applicationId={selectedEducationLoanApplicationId || undefined}
              loanProductFlow={selectedLoanProductFlow}
              onBack={() => setCurrentView('detail')}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700">No lead selected for Education Loan Journey</p>
              <button
                onClick={handleBackToDashboard}
                className="px-4 py-2 bg-[#2563EB] text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Return to Dashboard
              </button>
            </div>
          )
        ) : currentView === 'education_loan' ? (
          /* Dedicated Education Loan Processing & Underwriting View */
          currentLead ? (
            <EducationLoanDetailView
              lead={currentLead}
              onBack={() => setCurrentView('detail')}
              onUpdateLead={handleUpdateLead}
              onInitiateCall={handleInitiateCall}
              actor={actor}
              onDisbursementApproved={handleDisbursementApproved}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700">No lead selected for Education Loan View</p>
              <button
                onClick={handleBackToDashboard}
                className="px-4 py-2 bg-[#2563EB] text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Return to Dashboard
              </button>
            </div>
          )
        ) : (
          /* Single Lead 360-degree Detail View */
          currentLead && (
            <LeadDetailViewRefactored
              lead={currentLead}
              onBack={handleBackToDashboard}
              onUpdateLead={handleUpdateLead}
              onClaimLead={handleClaimLead}
              readOnly={currentRole === 'bde'}
              onOpenEducationLoan={handleOpenEducationLoan}
              onOpenZChat={handleOpenZChatFromDetail}
              detailContext={lastDashboardView === 'monetization' ? 'monetization' : 'qualification'}
              actor={actor}
              onSaleApproved={handleSaleApproved}
            />
          )
        )}
      </main>

      {/* Create Lead Choice Modal (Popup to select Bulk or Manual) */}
      <CreateLeadChoiceModal
        isOpen={isChoiceModalOpen}
        onClose={() => setIsChoiceModalOpen(false)}
        onSelectManual={() => setIsNewLeadOpen(true)}
        onSelectBulk={() => setIsBulkUploadOpen(true)}
      />

      {/* Bulk Upload CSV Modal */}
      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onImportLeads={handleImportLeads}
      />

      {/* New Lead Modal (Fast CRM intake with Self / Unassigned radio) */}
      <NewLeadModal
        isOpen={isNewLeadOpen}
        onClose={() => setIsNewLeadOpen(false)}
        onCreateLead={handleCreateLead}
        existingLeads={leads}
      />

      {/* Commission Editor Modal */}
      <CommissionEditorModal
        isOpen={commissionEditorPartnerId !== null}
        onClose={() => setCommissionEditorPartnerId(null)}
        partner={partners.find((p) => p.id === commissionEditorPartnerId) || null}
        userRole={currentRole === 'head' ? 'head' : 'maker'}
        hasPendingRequest={
          (partners.find((p) => p.id === commissionEditorPartnerId)?.commissionChangeRequests || [])
            .some((r) => r.status === 'Pending')
        }
        onSave={(partnerId, slabCommissions) => {
          setPartners((prev) =>
            prev.map((p) => {
              if (p.id !== partnerId) return p;

              if (currentRole === 'head') {
                // Head applies directly
                return {
                  ...p,
                  commissionSlabs: slabCommissions,
                  commissions: slabCommissions.map((c) => ({
                    product: c.product,
                    type: c.commissionType,
                    value: c.slabs[0]?.value ?? 0,
                  })),
                };
              }

              // Maker (BDE/TL) submits a change request for Head approval
              const request = {
                id: `ccr_${Date.now()}`,
                partnerId,
                status: 'Pending' as const,
                existingTerms: p.commissionSlabs || [],
                proposedTerms: slabCommissions,
                requestedBy: currentRole === 'bde' ? 'BDE User' : 'Team Lead',
                requestedByRole: (currentRole === 'bde' ? 'BDE' : 'TL') as 'BDE' | 'TL',
                requestedAt: new Date().toISOString(),
              };
              return {
                ...p,
                commissionChangeRequests: [...(p.commissionChangeRequests || []), request],
              };
            })
          );
        }}
      />

      {/* Team Onboarding Modal */}
      <TeamOnboardingModal
        isOpen={isTeamOnboardingOpen}
        onClose={() => setIsTeamOnboardingOpen(false)}
        onCreateTeamMember={handleCreateTeamMember}
        currentUserRole={currentRole === 'head' ? ('Head' as any) : 'Team Lead'}
        currentUserId="user_001"
        currentUserName={currentRole === 'head' ? 'Head User' : 'Manager Virendra'}
        locationId="loc_001"
        locationName="Delhi NCR"
        managerId="mgr_001"
        managerName="Manager Virendra"
        availableManagers={[
          { id: 'mgr_001', name: 'Manager Virendra' },
          { id: 'mgr_002', name: 'Manager Rajesh' },
          { id: 'mgr_003', name: 'Manager Priya' },
        ]}
      />
    </div>
  );
}
