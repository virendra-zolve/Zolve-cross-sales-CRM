# Requirements Document

## Introduction

The RM-facing Monetization Center is a new workspace for discovering, claiming, and managing product opportunities. The first release uses current mock or in-memory data and existing assignment and product APIs where possible. The supplied Nexus screenshot is a visual reference for a left-side navigation shell, not an exact reproduction.

## Glossary

- **Monetization Center**: RM workspace for discovering, claiming, managing, and tracking product opportunities.
- **Relationship Manager (RM)**: User who manages lead product opportunities.
- **Current RM**: Authenticated RM using the Monetization Center.
- **Lead Pool**: View of product opportunities available for the Current RM to claim.
- **My Leads**: View of leads where the Current RM owns at least one product opportunity.
- **Product Opportunity**: A lead's opportunity for one specific product, such as Education Loan or Credit Card.
- **Product Tab**: View of Product Opportunities owned by the Current RM for one product.
- **Existing Lead Detail Experience**: The existing LeadDetailView or LeadDetailViewRefactored flow and its supported lead actions.
- **Existing RM Dashboard**: RmDashboard and its current metrics and behavior.
- **Existing APIs**: Current assignment and product APIs backed by the application's mock or in-memory data.

## Requirements

### Requirement 1: Monetization Center Navigation

**User Story:** As an RM, I want one workspace for monetization work, so that I can move between performance tracking and product opportunities from a consistent shell.

#### Acceptance Criteria

1. WHEN the Current RM opens the Monetization Center, THE Monetization Center SHALL display a left-side Primary Navigation with Dashboard, Lead Pool, and My Leads as lead-management items.
2. WHEN the Current RM views the Primary Navigation, THE Monetization Center SHALL display a separate Products section containing Education Loan and Credit Card for the first release.
3. WHEN the Current RM selects a navigation item, THE Monetization Center SHALL show a clear active state for the selected item.
4. THE Monetization Center SHALL use the Nexus screenshot as visual reference for left-side navigation hierarchy and layout without requiring an exact reproduction.
5. WHEN the Current RM changes navigation sections, THE Monetization Center SHALL preserve the selected section and the lead context required to return to the prior view.

### Requirement 2: Lead Pool

**User Story:** As an RM, I want to see product opportunities available to me, so that I can choose new work to claim.

#### Acceptance Criteria

1. WHEN the Current RM opens Lead Pool, THE Lead Pool SHALL show available Product Opportunities that the Current RM can claim.
2. WHEN a Product Opportunity is owned by an RM, THE Lead Pool SHALL exclude that Product Opportunity from the Current RM's available opportunities.
3. WHEN the Current RM selects an available Product Opportunity, THE Monetization Center SHALL provide access to the associated lead information needed before claiming.
4. WHEN the Current RM claims an available Product Opportunity, THE Monetization Center SHALL claim only the selected Product Opportunity without a confirmation step.
5. WHEN the Lead Pool contains no available Product Opportunities, THE Lead Pool SHALL show an empty state explaining that no opportunities are currently available.

### Requirement 3: Product-Opportunity Ownership

**User Story:** As an RM, I want ownership to apply to a specific product opportunity, so that different RMs can manage different products for the same lead.

#### Acceptance Criteria

1. THE Monetization Center SHALL represent ownership independently for each Product Opportunity on a lead.
2. WHEN one lead has Education Loan and Credit Card Product Opportunities, THE Monetization Center SHALL allow the Education Loan opportunity and Credit Card opportunity to have different RM owners.
3. WHEN the Current RM claims a Product Opportunity, THE Monetization Center SHALL associate the Current RM with that Product Opportunity only.
4. WHEN a claim succeeds, THE Monetization Center SHALL immediately remove the Product Opportunity from Lead Pool and show the associated lead in My Leads when the Current RM owns no other opportunity on that lead.
5. WHEN a Product Opportunity cannot be claimed, THE Monetization Center SHALL explain the failure and preserve the Product Opportunity's current owner and claim state.

### Requirement 4: My Leads

**User Story:** As an RM, I want to see leads in which I own work, so that I can manage my active portfolio.

#### Acceptance Criteria

1. WHEN the Current RM opens My Leads, THE My Leads view SHALL show each lead for which the Current RM owns at least one Product Opportunity.
2. WHEN the Current RM owns multiple Product Opportunities on one lead, THE My Leads view SHALL show that lead once and SHALL expose the owned Product Opportunities in the lead context.
3. WHEN no Product Opportunity on a lead is owned by the Current RM, THE My Leads view SHALL exclude that lead from the Current RM's portfolio.
4. WHEN the Current RM selects a lead in My Leads, THE Monetization Center SHALL open the Existing Lead Detail Experience with the selected lead context.
5. WHEN the Current RM owns no Product Opportunities, THE My Leads view SHALL show an empty state explaining that claiming an opportunity adds its lead to the portfolio.
6. WHEN existing lead data provides active, pending-action, or completed states, THE My Leads view SHALL display those states for the Current RM's owned opportunities.

### Requirement 5: Product Tabs

**User Story:** As an RM, I want product-specific views of my owned opportunities, so that I can focus work by product.

#### Acceptance Criteria

1. WHEN the Current RM opens Education Loan, THE Education Loan Product Tab SHALL show only Education Loan Product Opportunities owned by the Current RM.
2. WHEN the Current RM opens Credit Card, THE Credit Card Product Tab SHALL show only Credit Card Product Opportunities owned by the Current RM.
3. WHEN the Current RM selects a Product Opportunity in a Product Tab, THE Monetization Center SHALL preserve the associated lead context and open the Existing Lead Detail Experience.
4. WHEN a Product Tab has no Product Opportunities owned by the Current RM, THE Product Tab SHALL show a product-specific empty state.
5. WHEN the Current RM views a Product Tab, THE Product Tab SHALL retain existing product actions and relevant product journey access supported by the Existing Lead Detail Experience.

### Requirement 6: RM Dashboard

**User Story:** As an RM, I want the Monetization Center Dashboard to summarize my work, so that I can prioritize follow-up and track performance.

#### Acceptance Criteria

1. WHEN the Current RM opens Dashboard, THE Monetization Center Dashboard SHALL reuse or adapt the Existing RM Dashboard.
2. THE Monetization Center Dashboard SHALL retain the Existing RM Dashboard's current metrics and behavior as the source of truth.
3. WHEN an Existing RM Dashboard metric supports navigation, THE Monetization Center Dashboard SHALL provide a clear path to the related lead or product view.
4. WHEN the Existing RM Dashboard displays lead or product information, THE Monetization Center Dashboard SHALL apply the Current RM context without changing the metric definitions.

### Requirement 7: Existing Flow Compatibility

**User Story:** As an RM, I want the new shell to preserve useful existing capabilities, so that adopting the Monetization Center does not interrupt lead management.

#### Acceptance Criteria

1. THE Monetization Center SHALL reuse or adapt LeadTable, AllLeadsView, and the Existing Lead Detail Experience where those components provide the required lead views and actions.
2. THE Monetization Center SHALL retain access to ProductPerformancePage and EducationLoanJourneyPage where those existing views support product performance or Education Loan work.
3. WHEN the Current RM opens lead details from My Leads or a Product Tab, THE Existing Lead Detail Experience SHALL remain compatible with its existing lead actions and navigation behavior.
4. THE Monetization Center SHALL preserve existing lead information and in-scope actions unless an equivalent approved Monetization Center path is provided.
5. WHEN the first release reads or updates claim and product state, THE Monetization Center SHALL use Existing APIs and current mock or in-memory data where those capabilities are available.

### Requirement 8: Empty and Error States

**User Story:** As an RM, I want clear feedback when a queue has no work or an action fails, so that I know what to do next.

#### Acceptance Criteria

1. WHEN Lead Pool has no available Product Opportunities, THE Monetization Center SHALL present the Lead Pool empty state.
2. WHEN My Leads has no leads containing a Product Opportunity owned by the Current RM, THE Monetization Center SHALL present the My Leads empty state.
3. WHEN Education Loan has no Product Opportunities owned by the Current RM, THE Monetization Center SHALL present the Education Loan empty state.
4. WHEN Credit Card has no Product Opportunities owned by the Current RM, THE Monetization Center SHALL present the Credit Card empty state.
5. WHEN a claim or data operation returns an error, THE Monetization Center SHALL show a descriptive error state and SHALL preserve the last known ownership state.


## Approved State Model Update: Product Applications

Monetization Center SHALL separate lead lifecycle state from product application state. A Lead may have multiple Product Opportunities, but a Product Application record SHALL be created only after an RM starts work on that Product Opportunity.

### Product Opportunity

A Product Opportunity identifies a product the student may pursue. It does not by itself represent an active application.

| Field | Meaning |
|---|---|
| `lead_id` | Student lead associated with the opportunity |
| `product` | Product being considered |
| `opportunity_state` | Opportunity-level state such as `Interested`, `In Progress`, `Completed`, or `Closed` |
| `started_at` | Timestamp when an RM begins work |
| `started_by` | RM or system actor who began the work |

### Product Application

When an RM starts work on a Product Opportunity, the system SHALL create one Product Application record for that opportunity.

| Field | Allowed values / meaning |
|---|---|
| `application_state` | `Not Started`, `Details Pending`, `Documents Pending`, `Ready to Submit`, `Submitted`, `Under Process`, `Decisioned`, `Completed`, `Closed` |
| `application_status` | `Draft`, `Under Process`, `Approved / Sanctioned`, `PF Paid`, `Disbursed`, `Rejected`, `Withdrawn`, `Cancelled` |
| `product` | Product-specific application type |
| `lead_id` | Parent lead |
| `product_opportunity_id` | Parent opportunity |
| `application_id` | Unique application identifier |
| `started_at` | Application creation timestamp |
| `last_updated_at` | Latest application update timestamp |

### Application rules

1. A Product Application SHALL NOT be created when a Product Opportunity is only identified or interested.
2. An RM starting work on a Product Opportunity SHALL create exactly one active Product Application for that opportunity.
3. `application_state` SHALL describe the application workflow stage.
4. `application_status` SHALL describe the current business or lender outcome.
5. `Approved / Sanctioned`, `PF Paid`, `Disbursed`, and `Rejected` SHALL be application statuses, not lead states.
6. Multiple Product Applications on the same Lead SHALL have independent states, statuses, owners, documents, and activity histories.
7. A Product Application SHALL remain linked to its Product Opportunity and Lead for auditability.
8. Lead-level `lead_status`, `lead_state`, and `lead_state_reason_code` SHALL remain unchanged when a single Product Application changes state.

### Partner visibility

A partner-facing portal SHALL receive only the Product Application and product-specific activity associated with the partner's Product Opportunity link. It SHALL NOT receive other Product Opportunities, other Product Applications, or their activities.

For a partner-linked application, the portal MAY show:

- Product name
- Application state
- Application status
- Product-specific missing information
- Product-specific documents
- Product-specific requests from Nexus
- Product-specific activity timeline

The portal SHALL NOT show internal RM assignment, SLA data, qualification notes, internal CRM activity, or other products selected by the student.

### Product-specific activity

The first release SHALL support these partner-visible events where applicable:

- `DOCUMENTS_REQUESTED`
- `DOCUMENT_UPLOADED`
- `DETAILS_REQUIRED`
- `APPLICATION_SUBMITTED`
- `APPLICATION_UNDER_PROCESS`
- `APPLICATION_APPROVED_SANCTIONED`
- `PROCESSING_FEE_PAID`
- `APPLICATION_DISBURSED`
- `APPLICATION_REJECTED`
