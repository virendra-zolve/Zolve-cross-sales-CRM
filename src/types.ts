// Based on Zolve Lead Management System V1 PRD

export type JourneyStage = 
  | 'Pre-Test'
  | 'Test Preparation'
  | 'Counseling'
  | 'Application'
  | 'Admission Confirmed'
  | 'Pre-Departure'
  | 'Visa'
  | 'Travel'
  | 'Post-Arrival'
  | 'Other'
  | 'Unknown';

export type MasterProduct = 
  | 'Education Loan'
  | 'Refinance'
  | 'Test Prep'
  | 'Test Voucher'
  | 'Admissions'
  | 'Accommodation'
  | 'eSIM'
  | 'Travel / Flights'
  | 'Bank Account'
  | 'Credit Card'
  | 'Money Transfer'
  | 'NRE/NRO Account'
  | 'Insurance';

export type ProductOpportunityStatus = 
  | 'Not Started'
  | 'Interested'
  | 'In Progress'
  | 'Completed / Sold'
  | 'Not Interested'
  | 'Failed / Rejected'
  | 'Cancelled'
  | 'Closed';

export interface ProductOpportunity {
  id: string;
  product: MasterProduct;
  status: ProductOpportunityStatus;
  productOwner?: string;
  amount?: string;
  partner?: string;
  details?: string;
  transactionId?: string;
  createdAt: string;
  completedSoldAt?: string;
  // Maker-checker: marking a product sold needs a Manager or Head to approve it.
  saleApproval?: {
    status: 'Pending' | 'Approved' | 'Rejected' | 'Sent Back';
    submittedBy: string;
    submittedAt: string;
    reviewedBy?: string;
    reviewedAt?: string;
    rejectionReason?: string;
    /** Checker's comment when the sale is sent back to the RM for review. */
    reviewNote?: string;
  };
}

export type CallingStatus = 
  | 'Not Attempted'
  | 'Connected'
  | 'RNR'
  | 'Switch Off'
  | 'Busy'
  | 'Callback Scheduled'
  | 'Not Interested'
  | 'Invalid Number';

export type LastCallOutcome = 
  | 'Connected'
  | 'Converted'
  | 'Deferred'
  | 'RNR'
  | 'Switch Off'
  | 'Busy'
  | 'Callback Requested'
  | 'Not Interested'
  | 'Invalid Number'
  | 'Other';

export type QualificationStatus = 
  | 'Pending'
  | 'Qualified'
  | 'Not Qualified'
  | 'Not Required';

export type FundingPlan = 'Will Need Loan' | 'Self Fund' | 'Unknown';

export type LeadStatus = 'Active' | 'Closed' | 'Archived';

export type ClosureReason = 
  | 'Not Interested'
  | 'Not Qualified'
  | 'Invalid Contact'
  | 'Wrong Number'
  | 'Unreachable'
  | 'Duplicate'
  | 'Journey Completed'
  | 'Other';

export type KPIStatus = 'On Track' | 'Overdue';
export type EscalationStatus = 'Not Escalated' | 'Escalated';

export type WorkspaceRole =
  | 'qualification_agent'
  | 'rm'
  | 'manager'
  | 'head';

export type PortalState =
  | 'Qualification Queue'
  | 'Acquire History'
  | 'Signup Pending'
  | 'Monetization'
  | 'Handoff History';

export interface PortalUser {
  id: string;
  name: string;
  role: WorkspaceRole;
}

export interface QualificationInput {
  status: 'Qualified' | 'Not Qualified';
  reason?: string;
  notes?: string;
}

export interface SignupConfirmationInput {
  customerId: string;
  accountMobile?: string;
  accountEmail?: string;
  consentAccepted: boolean;
}

export interface QualificationHistoryEntry {
  id: string;
  status: 'Qualified' | 'Not Qualified';
  reason?: string;
  notes?: string;
  actor: string;
  timestamp: string;
}

export interface SignupVerification {
  status: 'Not Started' | 'Unknown' | 'Confirmed';
  customerId?: string;
  accountMobile?: string;
  accountEmail?: string;
  consentAcceptedAt?: string;
  confirmedAt?: string;
  confirmedBy?: string;
}

export interface HandoffState {
  status: 'Not Eligible' | 'Eligible' | 'Completed' | 'Failed';
  handedOffAt?: string;
  handedOffBy?: string;
  failureReason?: string;
  monetizationOwnerSnapshot?: string;
}

export interface AcquireLifecycle {
  portalState: PortalState;
  /** Single RM owner shared across Qualification, Signup Pending, and Monetization. */
  owner?: string;
  ownerAssignedAt?: string;
  /** Legacy qualification-only ownership fields retained for old records. */
  qualificationOwner?: string;
  qualificationOwnerAssignedAt?: string;
  submittedAt?: string;
  qualificationHistory: QualificationHistoryEntry[];
  signup: SignupVerification;
  handoff: HandoffState;
}

export interface OperationResult {
  success: boolean;
  lead?: StudentLead;
  error?: string;
}

export interface CallLogItem {
  id: string;
  timestamp: string;
  rmName: string;
  durationSeconds: number;
  outcome: LastCallOutcome | string;
  notes: string;
  scheduledNextCall?: string;
}

export interface ActivityItem {
  id: string;
  timestamp: string;
  actor: string;
  type: 'call' | 'stage_change' | 'product_update' | 'assignment' | 'qualification' | 'system';
  title: string;
  description: string;
}

export interface AssignmentHistory {
  id: string;
  assignedAt: string;
  assignedBy: string;
  team: string;
  owner: string;
}

export type LoanStage = 
  | 'Draft / Ingestion'
  | 'Profile & KYC'
  | 'Credit Underwriting'
  | 'Sanctioned'
  | 'Agreement Executed'
  | 'Partially Disbursed'
  | 'Fully Disbursed'
  | 'Rejected'
  | 'On Hold';

export interface LoanTranche {
  id: string;
  trancheNumber: number;
  description: string;
  amount: string;
  targetDate: string;
  status: 'Pending' | 'Scheduled' | 'Disbursed' | 'Pending Approval' | 'Rejected' | 'Sent Back';
  disbursedDate?: string;
  beneficiary: string;
  // Maker-checker: the RM submits a tranche, a Manager or the Head approves it before it counts as disbursed.
  lender?: string;
  submittedBy?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  /** Checker's comment when the tranche is sent back to the RM for review. */
  reviewNote?: string;
}

export type LenderName = 'Credila' | 'InCred' | 'SBI' | 'PNB';
export type LenderStageStatus = 'Doc Pending' | 'Logged In' | 'Sanctioned' | 'PF Paid' | 'Disbursed' | 'Rejected' | 'Closed';
export interface LenderTransition {
  id: string;
  lender: LenderName;
  from: LenderStageStatus | null;
  to: LenderStageStatus;
  by: string;
  at: string;
  reason: string;
}

export interface LoanDocument {
  id: string;
  category: 'Student KYC' | 'Academic' | 'Financials / ITR' | 'Collateral / Property' | 'University & Visa';
  name: string;
  status: 'Verified' | 'Submitted' | 'Pending' | 'Rejected';
  verifiedAt?: string;
  required: boolean;
  fileName?: string;
}

export type LoanDocStatus = 'Pending' | 'Submitted' | 'Verified' | 'Rejected';
export interface LoanUniversity { id: string; university_name?: string; field_of_study?: string; intake_season?: string; degree_type?: string }
export interface LoanCoApplicant {
  id: string;
  co_first_name?: string; co_last_name?: string; co_dob?: string; co_relationship?: string;
  co_pan?: string; co_aadhar?: string; co_employment_status?: string; co_monthly_income?: string;
  co_credit_score?: string; co_savings?: string;
}
/** Answers from the app's education loan application (field names follow the dynamic form JSONs). */
export interface LoanApplicationData {
  universities: LoanUniversity[];
  loan_type?: string; has_coapplicant?: string;
  first_name?: string; last_name?: string; dob?: string;
  aadhar_number?: string; pan_number?: string; marital_status?: string; employment_status?: string;
  work_experience?: string; monthly_salary?: string;
  highest_qualification?: string; has_scholarship?: string; scholarship_amount?: string;
  ug_college_name?: string; ug_graduation_year?: string; ug_backlogs?: string;
  pg_college_name?: string; pg_graduation_year?: string; pg_backlogs?: string;
  father_first_name?: string; father_last_name?: string; father_phone?: string; father_email?: string;
  mother_first_name?: string; mother_last_name?: string; mother_phone?: string; mother_email?: string;
  coapplicants: LoanCoApplicant[];
  /** Document key (for co-applicants "<coapplicant id>.<key>") to status. */
  uploaded_documents: Record<string, LoanDocStatus>;
}

export interface EducationLoanProfile {
  loanFileId: string;
  lender: string;
  lenderBranch?: string;
  lenderRmName?: string;
  lenderRmContact?: string;
  loanType: 'Unsecured (No Collateral)' | 'Secured (Collateral)';
  loanStage: LoanStage;
  requestedAmount: string;
  loanAmount?: string;
  sanctionedAmount?: string;
  disbursedAmount?: string;
  interestRate?: string;
  interestType?: 'Floating' | 'Fixed';
  tenureYears?: number;
  moratoriumPeriod?: string;
  repaymentType?: 'Simple Interest' | 'Partial Simple Interest' | 'Full EMI';
  processingFee?: string;
  marginMoney?: string;
  
  // Co-Applicant
  coApplicantName?: string;
  coApplicantRelation?: string;
  coApplicantNumber?: string;
  coApplicantIncomeAnnual?: string;
  coApplicantCreditScore?: number;
  coApplicantOccupation?: string;

  // Lenders Applied
  lendersAppliedTo?: LenderName[];
  lenderStatusMap?: Partial<Record<LenderName, LenderStageStatus>>;
  /** Optional PF amount per lender (not required to move to the next step). */
  /** Loan RM contact for each lender. */
  lenderContacts?: Partial<Record<LenderName, { rmName?: string; phone?: string }>>;
  lenderPfAmounts?: Partial<Record<LenderName, string>>;
  /** Status a lender held before it was closed, restored when it is reopened. */
  lenderClosedFrom?: Partial<Record<LenderName, LenderStageStatus>>;
  /** Every lender status change, including automatic Closed. */
  lenderTransitions?: LenderTransition[];

  // University Cost
  tuitionFee?: string;
  livingExpenses?: string;
  totalCostOfAttendance?: string;

  /** The student's application answers. */
  application?: LoanApplicationData;

  // Documents & Tranches
  documents: LoanDocument[];
  tranches: LoanTranche[];

  // Lender & RM Notes
  lenderNotes?: string[];
  sanctionLetterIssuedDate?: string;
  expectedDisbursalDate?: string;
  disbursalRemarks?: string;
}

export interface StudentLead {
  // Master Lead Table fields
  id: string; // e.g. L000123 (displayed cleanly without #)
  sourceCode: string;
  partnerCode?: string; // Partner from which lead originated (e.g. KC_OVERSEAS_P01)
  bdeCode?: string; // BD Executive linked to partner (e.g. BDE_PRIYA)
  studentName: string;
  mobileNumber: string;
  mobileCountryCode: string;
  email: string;
  destinationCountry: string;
  finalCountry?: string;
  universitiesOfInterest: string[];
  finalUniversity?: string;
  course: string;
  intake: string;
  journeyStage: JourneyStage;
  testsInterestedIn: string[];
  fundingPlan: FundingPlan;
  isInboundRaw?: boolean; // True when received with only the 6 core inbound fields
  inboundCompletionPct?: number; // Calculated completion % of total fields
  
  // System fields
  createdAt: string;
  signupStatus: 'Not Signed Up' | 'Signed Up';
  customerId?: string;
  acquireLifecycle?: AcquireLifecycle;

  // Manager & Ownership
  leadOwnerTeam: string;
  leadOwner: string;
  leadAssignedAt: string;
  leadAssignedBy: string;
  assignmentHistory: AssignmentHistory[];

  // Qualification
  qualificationStatus: QualificationStatus;
  qualifiedBy?: string;
  qualificationCompletedAt?: string;
  qualificationNotes?: string;
  educationLoan?: string;
  claimStatus?: 'Claimed' | 'Not Claimed';
  loanProfile?: EducationLoanProfile;
  readinessChecklist: {
    passportValid: boolean;
    admitLetterReceived: boolean;
    fundingPlanReady: boolean;
    englishTestPassed: boolean;
  };
  coSignerIncome?: string;
  academicScore?: string;
  academicBackground?: {
    tenthGrade: { board: string; schoolName: string; passingYear: string; percentage: string };
    twelfthGrade: { board: string; schoolName: string; stream: string; passingYear: string; percentage: string };
    undergraduate: { college: string; degree: string; specialisation: string; startYear: string; graduationYear: string; percentage: string };
    postgraduate: { college: string; degree: string; specialisation: string; startYear: string; graduationYear: string; percentage: string };
    workExperience: { totalExperience: string; currentEmployer: string; role: string; details: string };
    tests: {
      english: { testName: string; score: string; testDate: string };
      aptitude: { testName: string; score: string; testDate: string };
    };
    achievements: string;
  };

  // Calling Operational Fields
  callingStatus: CallingStatus;
  noOfAttempts: number;
  lastCallAt?: string;
  lastCallOutcome?: LastCallOutcome;
  nextCallAt: string;
  callLogs: CallLogItem[];

  // Product Opportunities
  masterProducts: Record<MasterProduct, boolean>;
  productOpportunities: ProductOpportunity[];

  // Lifecycle & Closure
  leadStatus: LeadStatus;
  closureReason?: ClosureReason;
  closedAt?: string;
  closedBy?: string;
  closureNotes?: string;

  // KPI & Inactivity Monitoring
  kpiStatus: KPIStatus;
  lastActionAt: string;
  lastActionBy: string;
  noActionSince: string;
  escalationStatus: EscalationStatus;
  escalatedTo?: string;
  kpiOverdueMinutes?: number;

  // Activities & Notes
  activities: ActivityItem[];
  notes: string[];
}

export interface RmMember {
  id: string;
  name: string;
  avatar: string;
  role: string;
  team: string;
  status: 'Available' | 'In Call' | 'Break' | 'Offline';
  activeLeadsCount: number;
  callsToday: number;
  connectRatePercent: number;
  qualifiedToday: number;
  kpiBreachedCount: number;
  dealsClosedMonth: number;
  capacityPercent: number;
  email: string;
  phone: string;
}

// Partner Onboarding
export const CROSS_SELL_PRODUCTS = [
  'Test Prep', 'Test Voucher', 'Admission Counselling', 'Visa Consulting',
  'Education Loan', 'Refinance', 'Accommodation', 'SIM', 'Travel / Flights',
  'USA Credit Card', 'UK Credit Card', 'Money Transfer', 'NRE/NRO Account',
  'Insurance', 'Forex Card', 'USA Bank Account', 'GIC Account',
  'Canada Blocked Account', 'Germany Bank Account', 'Europe Bank Account',
  'Australia Bank Account',
] as const;

export type CrossSellProduct = typeof CROSS_SELL_PRODUCTS[number];

export interface PartnerProductRestrictions {
  restrictedProducts: CrossSellProduct[];
  status: 'None' | 'Pending Head Approval' | 'Approved' | 'Rejected';
  submittedBy?: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
}


export interface PartnerDocument {
  type: 'PAN' | 'CIN' | 'GST' | 'Agreement' | 'Other';
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  uploadedBy: string;
  status?: 'Pending' | 'Uploaded' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface PartnerApprovalAction {
  timestamp: string;
  action: 'submitted' | 'approved' | 'rejected' | 'commission_updated';
  actor: string;
  actorRole: 'BDE' | 'Manager' | 'Head' | 'Partner';
  reason?: string;
  commissionsChanged?: Array<{ product: MasterProduct; oldValue: number; newValue: number }>;
}

export type PartnerType =
  | 'Education Loan'
  | 'eSIM'
  | 'Accommodation'
  | 'Insurance'
  | 'Bank Account'
  | 'Credit Card';

export interface PartnerAddress {
  addressLine1: string;
  addressLine2?: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface PartnerCommission {
  product: MasterProduct;
  type: 'Percentage' | 'Fixed';
  value: number; // percentage or fixed amount
}

// Richer slab-based commission (PRD-aligned). Optional on the legacy Partner so
// the existing flat `commissions` array keeps working for the list view.
export interface PartnerCommissionSlab {
  from: number;
  to: number | null; // null = no upper limit (last slab)
  value: number; // percent or flat per unit
}

export interface PartnerProductCommission {
  product: MasterProduct;
  commissionType: 'Percentage' | 'Fixed';
  tierMetric: string;
  slabs: PartnerCommissionSlab[];
}

// Commission change request (BDE requests → Head approves). History preserved.
export interface CommissionChangeRequest {
  id: string;
  partnerId: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  existingTerms: PartnerProductCommission[]; // snapshot before change
  proposedTerms: PartnerProductCommission[];
  requestedBy: string;
  requestedByRole: 'BDE' | 'TL';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  comment?: string;
}

export interface PartnerOwnershipHistory {
  id: string;
  previousOwner?: string;
  newOwner: string;
  changedBy: string;
  changedAt: string;
  reason?: string;
}

export interface PartnerActivity {
  id: string;
  type: 'created' | 'updated' | 'submitted' | 'approved' | 'rejected' | 'reassigned' | 'document_review' | 'edit_requested' | 'commission_approved' | 'invoice_raised' | 'payment_updated';
  title: string;
  description?: string;
  actor: string;
  timestamp: string;
}

export interface PartnerEditRequest {
  id: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedBy: string;
  requestedAt: string;
  changes: Partial<Partner>;
  reviewedBy?: string;
  reviewedAt?: string;
  comment?: string;
}

export interface Partner {
  id: string;
  partnerCode: string; // system-generated, e.g., PART_00123
  status: PartnerStatus;
  
  // Business Legal
  businessName: string;
  partnerType: PartnerType;
  pan: string;
  panNumber?: string; // for invoice generation
  cin?: string;
  gst?: string;
  gstNumber?: string; // for invoice generation
  
  // Owner
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  
  // Contact Person
  contactPersonName: string;
  contactPersonEmail: string;
  contactPersonPhone: string;
  
  // Registered Address
  registeredAddress: PartnerAddress;
  
  // Operating Address (optional, if different)
  operatingAddress?: PartnerAddress;
  
  // Draft visibility and ownership
  draftCreatedBy?: string;

  // Ownership & Location
  bdeUserId: string;
  bdeName?: string;
  managerId: string; // Manager of the location
  managerName?: string;
  locationId: string;
  locationName?: string;
  
  // Source & Tracking
  sourceCode: string;
  createdAt: string;
  
  // Product restrictions submitted during partner onboarding and approved by Head
  productRestrictions?: PartnerProductRestrictions;

  // Products & Commission
  eligibleProducts: MasterProduct[];
  /** Products the partner asked to sell in the portal profile. Zolve sets the approved products and commissions. */
  requestedProducts?: string[];
  commissions: PartnerCommission[];
  commissionSlabs?: PartnerProductCommission[]; // richer slab-based structure (optional)
  commissionChangeRequests?: CommissionChangeRequest[]; // pending/approved/rejected change requests

  // Multi-branch linking (optional, legacy-compatible)
  officeType?: 'Head Office' | 'Branch';
  parentPartnerId?: string;

  // Self-service profile details (captured from the partner portal)
  website?: string;
  heardAbout?: string;
  referralCode?: string;
  partnerCountry?: string;
  partnerUserType?: string;
  partnerScale?: 'Single Branch' | 'Multi Branch' | 'Franchise';
  bankDetails?: { accountOwnerName?: string; bankName?: string; accountNumber?: string; ifscCode?: string; accountType?: string };
  contacts?: Array<{ name: string; designation: string; email: string; phone: string }>;
  // Country-wise business potential (students per year by destination country)
  countryPotential?: { country: string; studentsPerYear: number }[];
  
  // Documents
  documents: PartnerDocument[];
  
  // Performance Metrics
  totalLeadsGenerated: number;
  leadsConverted: number;
  activeLeads: number;
  
  // Approval Workflow
  approvalHistory: PartnerApprovalAction[];
  ownershipHistory?: PartnerOwnershipHistory[];
  activityHistory?: PartnerActivity[];
  editRequests?: PartnerEditRequest[];
  pendingEditRequest?: PartnerEditRequest;
  
  // Approval Details
  managerApprovedAt?: string;
  managerApprovedBy?: string;
  managerRejectionReason?: string;
  
  headApprovedAt?: string;
  headApprovedBy?: string;
  headRejectionReason?: string;
  
  agreementUploadedAt?: string;
  agreementUploadedBy?: string;
}

// Team Onboarding
export type TeamMemberRole = 'Agent' | 'Team Lead' | 'Manager' | 'BDE';
export type TeamMemberStatus = 'Pending Approval' | 'Active' | 'Inactive';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Freelance';
export type ExperienceLevel = 'Fresher' | 'Junior' | 'Mid' | 'Senior' | 'Lead';

export interface TeamMemberApprovalAction {
  timestamp: string;
  action: 'submitted' | 'approved' | 'rejected';
  actor: string;
  actorRole: 'Manager' | 'Head';
  reason?: string;
}

export interface TeamMember {
  id: string;
  userId: string; // system-generated unique user ID
  status: TeamMemberStatus;
  
  // Basic Info
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  
  // Role & Location
  role: TeamMemberRole;
  location: string;
  locationId: string;
  managerId: string;
  managerName?: string;
  
  // Product & Capacity
  product: MasterProduct;
  monthlyTarget: number;
  capacityPercent: number;
  
  // Employment & Joining
  employmentType: EmploymentType;
  joiningDate: string;
  experienceLevel: ExperienceLevel;
  
  // Bank Details (optional, for commission payouts)
  bankAccountNumber?: string;
  bankIfscCode?: string;
  
  // Metadata
  createdAt: string;
  createdBy: string;
  approvalHistory: TeamMemberApprovalAction[];
  
  // Approval Details
  headApprovedAt?: string;
  headApprovedBy?: string;
  headRejectionReason?: string;
}
