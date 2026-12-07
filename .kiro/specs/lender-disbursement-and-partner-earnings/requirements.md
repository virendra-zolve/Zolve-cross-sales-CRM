# Requirements Document

## Introduction

This feature covers three areas of the Zolve RM Dashboard (mock prototype, in-memory data):

- **Area A:** Per-lender status cards in the Loan Details view, with a PF Paid status, a rule that closes all other lenders once a lender reaches a post-sanction event, a reopen action, and activity logging of every status transition.
- **Area B:** A maker-checker approval flow for education loan disbursement (by auto-numbered tranche) and for the sold or final-success event of every other product, plus a redesigned Disbursement page whose top cards show total sanctioned, total applications sanctioned, total disbursed, and per-lender status.
- **Area C:** Partner earnings and invoicing.
  - The external Partner Portal gets an Earnings tab with earnings grouped by the month in which the commission was approved, and a Raise Invoice action per month.
  - A Finance login exists only in Nexus Partner Management. A Finance user sees raised invoices and totals, downloads invoices, verifies the per-lead per-product breakup of each invoice, and sets the Invoice_Status to Paid or Rejected. The Finance login is built as a mockup inside Partner Management.
  - The Partner Detail View in Partner Management gets an Earnings tab for BDE, Manager and Head users.
  - Invoice approval and payment processing happen offline in finance's internal systems. The portal provides the data and records the Invoice_Status that finance enters. No money moves from the portal.

Existing code this builds on:

- `LenderApplicationProgress`, `LenderStatus` (INTERESTED, APPLIED, UNDER_REVIEW, APPROVED, REJECTED, DISBURSED, WITHDRAWN) and `LoanStage` in `src/types/normalized.ts`. This feature adds the values PF Paid and Closed.
- `LenderManagementPanel.tsx` and `LenderManagementCard.tsx`, which already hold `sanctionDetails`, `disbursementDetails` and `statusHistory`.
- `PartnerDetailView.tsx`, whose V1 tabs are Partner Details, Product Restrictions, Documents, Commissions & Products, Leads and Activity.
- `PartnerActivity` in `src/types.ts`.
- `.kiro/specs/partner-onboarding`, which deferred Earnings, Invoices and Payment History to V2 and left invoice generation and payment execution out of scope. This feature fulfils part of that V2 deferral.

## Glossary

- **System**: The Zolve RM Dashboard prototype, including the Partner Portal screens.
- **Zolve_Team_Member**: A user with the role RM, BDE, Manager or Head.
- **Loan_Details_View**: The education loan detail screen (`EducationLoanDetailView`) that hosts the lender cards.
- **Lender_Card**: A card in the Loan_Details_View that shows one lender's name and individual Lender_Status.
- **Lender_Status**: The status of one lender for one loan. Values are Interested, Applied, Under Review, Approved (sanction), PF Paid, Disbursed, Rejected, Withdrawn and Closed. PF Paid and Closed are added by this feature.
- **Pre_Sanction_Stage**: Any Lender_Status before sanction is recorded: Interested, Applied, Under Review.
- **Sanction_Stage**: The Lender_Status Approved, where `sanctionDetails` are recorded.
- **PF_Paid_Status**: The Lender_Status PF Paid, which a Zolve_Team_Member sets to record that the processing fee (PF) has been paid for a lender. It carries an optional PF amount.
- **Post_Sanction_Trigger**: The event that a lender is set to PF_Paid_Status, or that a disbursement is approved for a lender, whichever happens first on the loan.
- **Selected_Lender**: The lender for which a Post_Sanction_Trigger occurred.
- **Closed**: A Lender_Status shown on every lender other than the Selected_Lender after a Post_Sanction_Trigger. A Closed lender can be reopened.
- **Pre_Closed_Status**: The Lender_Status a lender held immediately before it was set to Closed.
- **Loan_Activity_Log**: The immutable activity trail for a lead's loan (`LeadActivity`).
- **Maker**: A Zolve_Team_Member who submits a Disbursement_Request or Product_Confirmation_Request. The RM is the usual Maker for loan and product requests. The BDE is the usual Maker for partner-side items.
- **Checker**: A Manager or the Head who approves or rejects a request. One approval is sufficient.
- **Tranche**: One instalment of a loan disbursement. The System assigns its tranche number automatically in sequence (1st, 2nd, 3rd, and so on).
- **Disbursement_Request**: A Maker's submission containing the lender, auto-assigned tranche number, tranche amount and optional note. It has a status of Pending, Approved or Rejected.
- **Partner_System**: The Partner Portal and Partner Detail View, which show disbursement and sale outcomes to the partner.
- **Product_Confirmation_Request**: The maker-checker request for the sold or final-success status of a non-loan product (for example, Insurance Sold), following the same pattern as a Disbursement_Request.
- **Disbursement_Page**: The redesigned page that lists a loan's disbursement information.
- **Summary_Cards**: The cards at the top of the Disbursement_Page.
- **Total_Sanctioned**: The sum of `sanctionAmount` across lenders that have a sanction recorded for the loan and are not Closed.
- **Total_Applications_Sanctioned**: The count of lender applications that have a sanction recorded, with each application counted separately, including more than one application for the same lead and including Closed lenders.
- **Total_Disbursed**: The sum of amounts of Approved Disbursement_Requests for the loan.
- **Commission_Record**: One commission amount earned by a partner for one lead, one product and, for education loans, one tranche, created when the underlying tranche or product sale is approved by a Checker.
- **Commission_Approval_Date**: The date on which a Checker approves the tranche or product sale underlying a Commission_Record.
- **Partner_Portal**: The external dashboard used by partners.
- **Portal_Earnings_Tab**: The Earnings tab in the Partner_Portal.
- **Internal_Earnings_Tab**: The Earnings tab in the Partner_Detail_View.
- **Earnings_Month**: A calendar month used to group a partner's Commission_Records by Commission_Approval_Date.
- **Invoice**: A document covering one Earnings_Month's payable Commission_Records, raised by the partner. It has an invoice number, Earnings_Month, total amount, currency, raised-by user, raised date and Invoice_Status.
- **Invoice_Line_Item**: One row in an Invoice's breakup, naming the lead (student), the product, the tranche where applicable, and the commission amount.
- **Invoice_Status**: The status of one Invoice. Values are Raised, Paid and Rejected. The System sets Raised when the Invoice is created. A Finance_User sets Paid or Rejected after finance decides offline.
- **Finance_User**: A user with a Finance login, provisioned from the backend, who works only in Partner Management.
- **Finance_Workspace**: The Finance tab in Partner Management where a Finance_User works.
- **Partner_Activity_Log**: The activity trail on the Partner_Detail_View (`PartnerActivity`), read-only.
- **Partner_Detail_View**: `PartnerDetailView.tsx`.

## Requirements

### Requirement 1: Per-Lender Status Cards and PF Paid Status

**User Story:** As an RM, I want a separate status card for each lender in the loan details, so that I can see where each lender stands at a glance.

#### Acceptance Criteria

1. THE Loan_Details_View SHALL display one Lender_Card for each lender attached to the loan.
2. THE Lender_Card SHALL display the lender name and that lender's own Lender_Status.
3. WHILE no Post_Sanction_Trigger has occurred on a loan, THE System SHALL allow every lender on the loan to hold the same Lender_Status as the other lenders.
4. WHEN a Zolve_Team_Member updates the Lender_Status of one lender, THE System SHALL change only that lender's Lender_Status, except as set by Requirement 2.
5. WHILE a lender is in Sanction_Stage, THE Lender_Card SHALL display the sanction amount, ROI, processing fee and sanction validity from `sanctionDetails`.
6. WHEN a lender has no sanction recorded, THE Lender_Card SHALL omit the sanction details section.
7. WHEN a Zolve_Team_Member sets a lender to PF_Paid_Status, THE System SHALL display an optional PF amount field.
8. WHEN a Zolve_Team_Member sets a lender to PF_Paid_Status with the PF amount field empty, THE System SHALL save the status and allow the lender to move to the next step.
9. WHEN a Zolve_Team_Member enters a PF amount, THE System SHALL store the amount on the lender and show it on the Lender_Card.
10. IF a PF amount entered is negative, THEN THE System SHALL reject the entry and display a validation message on the PF amount field.

### Requirement 2: Post-Sanction Closed Rule and Reopening

**User Story:** As an RM, I want other lenders to show Closed once the borrower commits to one lender, so that the right pipeline is identified and competing lenders do not look active.

#### Acceptance Criteria

1. WHEN a Post_Sanction_Trigger occurs for a lender, THE System SHALL set the Lender_Status of every other lender on the same loan to Closed, regardless of the previous Lender_Status of that other lender.
2. WHEN the System sets a lender to Closed, THE System SHALL store the previous Lender_Status of that lender as its Pre_Closed_Status.
3. WHEN a Post_Sanction_Trigger occurs for a lender, THE System SHALL keep the Lender_Status of the Selected_Lender unchanged by the Closed rule.
4. WHILE a lender is Closed, THE Lender_Card SHALL display the status "Closed".
5. IF a user attempts to change the Lender_Status of a Closed lender to any value other than through the reopen action, THEN THE System SHALL reject the change and display the message "This lender is closed because another lender was selected. Reopen the lender to change its status."
6. WHEN a Zolve_Team_Member reopens a Closed lender, THE System SHALL set the Lender_Status of that lender to its Pre_Closed_Status.
7. WHEN a Zolve_Team_Member reopens a Closed lender, THE System SHALL create a Loan_Activity_Log record containing the lender name, the Closed and restored statuses, the actor, the actor's role and the ISO timestamp.
8. IF a user who is not a Zolve_Team_Member attempts to reopen a Closed lender, THEN THE System SHALL deny the action.
9. THE System SHALL apply the Closed rule per loan, so that lenders of other loans for the same lead are unaffected.

### Requirement 3: Lender Status Transition Activity Logging

**User Story:** As a Team Lead, I want every lender status change recorded in the activity log, so that I can audit how a loan progressed.

#### Acceptance Criteria

1. WHEN a Lender_Status changes, THE System SHALL create a Loan_Activity_Log record containing the lender name, previous status, new status, actor, and ISO timestamp.
2. WHEN the System sets a lender to Closed through Requirement 2, THE System SHALL create a Loan_Activity_Log record for each affected lender that names the Selected_Lender and the Post_Sanction_Trigger as the reason and records the actor as "System".
3. WHEN a Lender_Status changes, THE System SHALL append the transition to the lender's `statusHistory`.
4. WHEN a lender is set to PF_Paid_Status, THE System SHALL include the PF amount in the Loan_Activity_Log record when a PF amount was entered.
5. THE System SHALL prevent editing or deleting a Loan_Activity_Log record after creation.
6. THE System SHALL display Loan_Activity_Log records for lender transitions in the loan's activity view in reverse chronological order.

### Requirement 4: Disbursement Request Submission and Tranches (Maker)

**User Story:** As an RM, I want to add tranches that are numbered automatically and submit each tranche amount, so that every disbursement can be reviewed before it is treated as final.

#### Acceptance Criteria

1. WHEN a Maker selects Disbursed for a lender that has a sanction recorded, THE System SHALL display an Add tranche action and the list of existing tranches for that lender.
2. WHEN a Maker selects Add tranche, THE System SHALL add a tranche row numbered with the next number in sequence (1st, 2nd, 3rd, and so on), a tranche amount field and a submit button.
3. THE System SHALL assign the tranche number automatically and SHALL provide no field for the Maker to choose or edit the tranche number.
4. WHEN a Maker submits a tranche with an amount, THE System SHALL create a Disbursement_Request with status Pending that records the lender, tranche number, amount, Maker identity and timestamp.
5. IF the tranche amount is empty, zero or negative, THEN THE System SHALL reject the submission and display a validation message on the amount field.
6. IF the tranche amount plus Total_Disbursed plus the sum of Pending Disbursement_Request amounts on the loan exceeds Total_Sanctioned, THEN THE System SHALL reject the submission and display the remaining sanctioned amount.
7. WHILE a Disbursement_Request is Pending, THE System SHALL keep the lender's Lender_Status unchanged and show the request as "Pending approval" on the Lender_Card and on the Disbursement_Page.
8. WHEN a Disbursement_Request is Rejected, THE System SHALL keep the rejected tranche number in the list with status Rejected, and the next Add tranche action SHALL receive the next unused number.
9. WHEN a Disbursement_Request is created, THE System SHALL create a Loan_Activity_Log record with the Maker identity, lender, tranche number and amount, for example "Disbursed 1st tranche, 15 lakh".
10. THE System SHALL display tranche amounts in the same currency as the sanction for that lender.

### Requirement 5: Disbursement Approval (Checker)

**User Story:** As a Manager or Head, I want to approve or reject a disbursement request, so that only verified money movements reach the partner system.

#### Acceptance Criteria

1. THE System SHALL allow a Manager or the Head to approve or reject a Pending Disbursement_Request.
2. WHEN a Checker approves a Disbursement_Request, THE System SHALL record the approver identity, role and timestamp on the request.
3. WHEN a Checker approves a Disbursement_Request, THE System SHALL set the request to Approved, set the lender to Disbursed, trigger the Post_Sanction_Trigger rule in Requirement 2 if no Selected_Lender exists, and add the amount to Total_Disbursed.
4. WHEN a Checker approves a Disbursement_Request, THE System SHALL make the disbursement visible in the Partner_System.
5. WHILE a Disbursement_Request is not Approved, THE System SHALL keep the disbursement out of the Partner_System.
6. WHEN a Checker rejects a Disbursement_Request, THE System SHALL require a rejection reason, set the request to Rejected, and leave Total_Disbursed unchanged.
7. IF the Maker of a Disbursement_Request holds the role Manager and attempts to approve or reject the same request, THEN THE System SHALL deny the action.
8. WHERE the Maker of a Disbursement_Request holds the role Head, THE System SHALL allow the Head to approve or reject the same request.
9. IF a user whose role is neither Manager nor Head attempts to approve or reject a Disbursement_Request, THEN THE System SHALL deny the action.
10. WHEN a Disbursement_Request is created, approved or rejected, THE System SHALL create a Loan_Activity_Log record that contains the actor, role, action and timestamp.
11. THE System SHALL apply Checker approval to the disbursement stage only. Other Lender_Status changes (Applied, Under Review, Approved, PF Paid, Rejected, Withdrawn) SHALL take effect without Checker approval.

### Requirement 6: Maker-Checker for All Other Products

**User Story:** As an RM, I want the same submit-and-approve flow for every product I mark as sold or final success, so that sales are confirmed consistently before they reach partner reporting.

#### Acceptance Criteria

1. WHEN a Maker updates a non-loan product opportunity to its sold or final-success status, THE System SHALL create a Product_Confirmation_Request with status Pending that records the product, amount, Maker identity and timestamp.
2. THE System SHALL route each Product_Confirmation_Request through the same single-Checker approval, rejection-reason rule, Manager self-approval denial and Head self-approval allowance as a Disbursement_Request.
3. WHILE a Product_Confirmation_Request is Pending, THE System SHALL keep the product opportunity out of sold or final-success status and out of the Partner_System.
4. WHEN a Checker approves a Product_Confirmation_Request, THE System SHALL set the product opportunity status to the sold or final-success status, link the transaction, and make the outcome visible in the Partner_System.
5. WHEN a Product_Confirmation_Request is created, approved or rejected, THE System SHALL create an activity record with the actor, role, action and timestamp.
6. THE System SHALL apply maker-checker to the sold or final-success event of every product and to no earlier stage of any product.

### Requirement 7: Disbursement Page Summary Cards

**User Story:** As an RM or Checker, I want the top of the Disbursement page to show sanctioned, disbursed and per-lender status, so that I can see the loan's money position without scrolling.

#### Acceptance Criteria

1. THE Disbursement_Page SHALL display Summary_Cards at the top of the page.
2. THE Summary_Cards SHALL include a Total_Sanctioned card showing the Total_Sanctioned amount.
3. THE Summary_Cards SHALL include a Total_Applications_Sanctioned card showing the count of sanctioned applications.
4. THE Summary_Cards SHALL include a Total_Disbursed card showing the Total_Disbursed amount.
5. THE Summary_Cards SHALL include one card per lender showing the lender name, Lender_Status, sanctioned amount and disbursed amount.
6. WHEN a Disbursement_Request is approved, THE System SHALL update Total_Disbursed and the affected lender card without a page reload.
7. THE Summary_Cards SHALL count only Approved Disbursement_Requests in Total_Disbursed and SHALL show Pending requests as a separate "Pending approval" amount.
8. THE Disbursement_Page SHALL display a tranche list below the Summary_Cards showing tranche number, amount, status, Maker, approver and timestamps.
9. WHEN a lender is Closed, THE Disbursement_Page SHALL show that lender's card with status "Closed" and a sanctioned amount that is excluded from Total_Sanctioned and included in Total_Applications_Sanctioned.
10. IF the loan has no sanction recorded, THEN THE Disbursement_Page SHALL show zero for Total_Sanctioned, Total_Applications_Sanctioned and Total_Disbursed and a message that no sanction exists.
11. WHEN a Checker opens the Disbursement_Page, THE System SHALL display Pending Disbursement_Requests with approve and reject actions.

### Requirement 8: Partner Portal Earnings and Invoice Raising

**User Story:** As a partner, I want to see my earnings by month and raise an invoice for each month, so that I can get paid without sending manual reports.

#### Acceptance Criteria

1. THE Partner_Portal SHALL include a Portal_Earnings_Tab.
2. THE Portal_Earnings_Tab SHALL list earnings grouped by Earnings_Month, showing the total commission, and the Invoice_Status of the Invoice for each month.
3. WHEN a tranche or product sale linked to a partner's lead is approved under Requirement 5 or 6, THE System SHALL create a Commission_Record for that partner with the lead, product, tranche number where applicable, amount and Commission_Approval_Date.
4. THE System SHALL calculate education loan commission per tranche and SHALL create one Commission_Record for each Approved Disbursement_Request.
5. THE System SHALL assign each Commission_Record to the Earnings_Month that contains its Commission_Approval_Date, regardless of the month in which the product was sold or disbursed.
6. THE System SHALL treat a Commission_Record as payable only after the underlying tranche or product sale is approved.
7. THE System SHALL derive Commission_Record values from lead, product, transaction and commission-slab records and SHALL NOT store them as Partner Master fields.
8. WHEN a partner user selects Raise Invoice for a completed Earnings_Month that has payable Commission_Records and no Invoice, THE System SHALL create an Invoice with Invoice_Status Raised, containing one Invoice_Line_Item per payable Commission_Record, the total amount, the raising user's identity and role, and the timestamp.
9. IF an Invoice already exists for the partner and Earnings_Month, THEN THE System SHALL reject the Raise Invoice action and display the existing invoice number.
10. IF an Earnings_Month has no payable Commission_Records or has not yet ended, THEN THE Portal_Earnings_Tab SHALL disable Raise Invoice for that month.
11. WHEN a Commission_Record is approved in an Earnings_Month that has not ended, THE System SHALL include the Commission_Record in that Earnings_Month's total.
12. WHEN a partner user selects the download action on an Invoice, THE System SHALL download the invoice file with the placeholder layout defined in Confirmed Decisions.
13. THE Portal_Earnings_Tab SHALL display the current Invoice_Status of each Invoice.
14. IF the partner has no earnings, THEN THE Portal_Earnings_Tab SHALL display an empty state.

### Requirement 9: Finance Workspace in Partner Management

**User Story:** As a Finance_User, I want to see raised invoices and totals, verify each invoice's breakup and record the invoice status, so that partner payouts are tracked in one place.

#### Acceptance Criteria

1. THE Finance_Workspace SHALL be a Finance tab in Partner Management, built as the Finance login mockup.
2. THE Finance_Workspace SHALL list all raised Invoices with invoice number, partner, Earnings_Month, amount, currency, raised date and Invoice_Status.
3. THE Finance_Workspace SHALL display total invoiced, total paid and total awaiting decision (Invoices in Raised status) across the listed Invoices.
4. WHEN a Finance_User selects an Invoice, THE Finance_Workspace SHALL display the Invoice_Line_Items showing the lead (student), the product, the tranche where applicable and the commission amount of each line.
5. WHEN a Finance_User selects the download-all action, THE System SHALL download every raised Invoice in the Finance_Workspace listing.
6. WHEN a Finance_User sets the Invoice_Status of a Raised Invoice to Paid or Rejected, THE System SHALL save the new Invoice_Status and record the updating user's identity, role and timestamp.
7. THE System SHALL record Invoice_Status as an entry made by finance and SHALL NOT move money from the portal.
8. THE System SHALL provide no invoice approval step in the portal.
9. WHEN an Invoice_Status is updated, THE System SHALL show the new Invoice_Status on the Portal_Earnings_Tab for the partner and on the Internal_Earnings_Tab for BDE, Manager and Head users.

### Requirement 10: Internal Earnings Tab

**User Story:** As a BDE, Manager or Head, I want an Earnings tab in the Partner Detail View, so that I can see what a partner has earned, which invoices are raised and what status finance has set.

#### Acceptance Criteria

1. THE Partner_Detail_View SHALL include an Internal_Earnings_Tab for users with the role BDE, Manager or Head.
2. THE Partner_Detail_View SHALL omit the Internal_Earnings_Tab for users with the role RM.
3. THE Internal_Earnings_Tab SHALL show the same month-wise earnings, Invoices and Invoice_Status values as the Portal_Earnings_Tab for that partner.
4. THE Internal_Earnings_Tab SHALL list Commission_Records with lead, product, tranche number where applicable, Commission_Approval_Date, commission amount and the Invoice_Status of the related Invoice.
5. WHEN a user selects an Invoice in the Internal_Earnings_Tab, THE System SHALL display the Invoice_Line_Items and allow the invoice file to be downloaded.
6. THE Internal_Earnings_Tab SHALL provide no action to raise an Invoice or to update Invoice_Status.
7. IF the partner has no earnings, THEN THE Internal_Earnings_Tab SHALL display an empty state.

### Requirement 11: Finance Access Provisioning

**User Story:** As a Head, I want finance access to be provisioned from the backend, so that portal screens do not expose access management.

#### Acceptance Criteria

1. THE System SHALL treat a user as a Finance_User only when the backend has provisioned a Finance login for that user.
2. THE System SHALL provide no Finance login or Finance_Workspace in the Partner_Portal.
3. THE System SHALL provide no screen in the Partner_Portal or Partner Management for granting or revoking Finance_User access.
4. IF a user who is not a Finance_User attempts to open the Finance_Workspace, THEN THE System SHALL deny access and display a message that the user lacks permission.
5. IF a user who is not a Finance_User attempts to update an Invoice_Status, THEN THE System SHALL deny the action.

### Requirement 12: Activity Records for Approvals, Invoices and Status Updates

**User Story:** As a compliance reviewer, I want activity records showing who submitted, approved or updated each item, so that I can audit disbursements and partner payouts.

#### Acceptance Criteria

1. THE System SHALL add the following activity types to the Partner_Activity_Log: invoice raised and invoice status updated.
2. WHEN an Invoice is raised, THE System SHALL create a Partner_Activity_Log record containing the raising user's name, role, invoice number, Earnings_Month and timestamp.
3. WHEN an Invoice_Status is updated, THE System SHALL create a Partner_Activity_Log record containing the updating user's name, role, invoice number, previous Invoice_Status, new Invoice_Status and timestamp.
4. WHEN a tranche or product sale linked to a partner is approved, THE System SHALL create a Partner_Activity_Log record containing the approver's name, role, product, amount and timestamp.
5. THE System SHALL prevent editing or deleting Partner_Activity_Log records after creation.
6. THE Partner_Detail_View Activity tab SHALL display the new activity types with the actor and role of each record.
7. THE Internal_Earnings_Tab and Finance_Workspace SHALL show, for each Invoice, the user who raised it and the user who last updated its Invoice_Status.

### Requirement 13: RM Approval-Status Visibility

**User Story:** As an RM, I want to see whether the tranche or product sale I submitted has been approved, so that I know when my update is final without seeing partner earnings data.

#### Acceptance Criteria

1. WHEN a Disbursement_Request or Product_Confirmation_Request changes status, THE System SHALL show the RM who submitted it the status Pending approval, Approved or Rejected on the related Lender_Card or product card.
2. WHEN a request is Rejected, THE System SHALL show the rejection reason to the RM who submitted it.
3. THE System SHALL show no Invoice, Invoice_Status or earnings data to users with the role RM.

### Requirement 14: Sanction Totals

**User Story:** As a Manager or Head, I want a count of sanctioned applications alongside the sanctioned amount, so that I can see how many applications were sanctioned even when one lead has several.

#### Acceptance Criteria

1. THE System SHALL calculate Total_Applications_Sanctioned by counting each lender application with a sanction recorded as one, including multiple applications for the same lead.
2. WHILE a lender is Closed and has a sanction recorded, THE System SHALL include that lender's application in Total_Applications_Sanctioned.
3. WHEN a sanction is recorded for a lender application, THE System SHALL increase Total_Applications_Sanctioned by one.

## Confirmed Decisions

| # | Topic | Decision |
|---|-------|----------|
| 1 | Maker-checker approvers | Any one Manager who is not the submitter, or the Head, can approve or reject. One approval is enough and there is no chain. The no-self-approval rule applies only to a Manager. The Head can submit and approve their own request. |
| 2 | Commission timing | Commission becomes payable only after the tranche or product-sold event is approved. |
| 3 | Earnings and invoice model | The Partner_Portal has an Earnings tab with Raise Invoice per month. The Finance login sees invoices and totals, downloads invoices, verifies the per-lead per-product breakup, and sets Invoice_Status. Payment is done offline. The portal only records the status. |
| 4 | Invoice format | To be decided later. A downloadable invoice with a placeholder layout is enough. The placeholder shows invoice number, partner name, Earnings_Month, Invoice_Line_Items and total amount. |
| 5 | Finance access | Granted from the backend. There is no in-portal access-management screen. The Finance login exists only in Nexus Partner Management, not in the Partner_Portal and not as a separate screen. The Finance login mockup is built inside Partner Management. |
| 6 | Closed rule | After PF Paid or disbursement approval, every other lender on that loan shows Closed regardless of previous status. Before sanction, all lenders can share the same status. |
| 7 | Over-disbursement | Total disbursed can never exceed total sanctioned. A tranche that would exceed it is rejected at submission. |
| 8 | Invoice approval and payment processing | Both happen offline in finance's internal systems. There is no invoice approval workflow in the portal. Finance updates the portal with the outcome. |
| 9 | Activity records | Records capture who submitted, approved, raised an invoice and updated Invoice_Status. |
| 10 | Maker-checker scope | Maker-checker applies to the education loan disbursement (by tranche) and to the sold or final-success status of every other product. It does not apply to earlier stages. |
| 11 | Invoice_Status values | Fixed values: Raised, Paid, Rejected. Finance sets Paid or Rejected after an offline decision. Replaces Pending and Paid. |
| 12 | Invoice_Status visibility | Partner sees it in the Portal_Earnings_Tab. BDE, Manager and Head see it in the Earnings tab of the partner's detailed view in Partner Management. The RM sees only the approval status of the tranche or product sale the RM updated. |
| 13 | Reopening a Closed lender | Any Zolve_Team_Member (RM, BDE, Manager, Head) can reopen. The reopening is logged. |
| 14 | PF Paid | PF Paid is a Lender_Status that any Zolve_Team_Member can set. The PF amount field is optional and does not block moving to the next step. Setting PF Paid is a Post_Sanction_Trigger. |
| 15 | Commission basis | Commission is calculated per tranche only, not on the total loan. |
| 16 | Tranche entry | When the RM selects Disbursed, an Add tranche action appears. Tranches are numbered automatically (1st, 2nd, 3rd, and so on). The RM enters a value for each tranche and submits. There is no fixed tranche list. |
| 17 | Earnings month | Commission is grouped by the month in which it is approved (Commission_Approval_Date), not the product sale month. A commission approved after an earlier month was invoiced falls into its own approval month. |
| 18 | Sanction totals | Both Total_Sanctioned (amount) and Total_Applications_Sanctioned (count, multiple applications per lead counted separately) are needed. The lead-level split of approved, rejected and disbursed is deferred to Phase 2. |
| 19 | Working assumption: reopen result | Reopening restores the Pre_Closed_Status. |
| 20 | Working assumption: Commission_Approval_Date | The Checker's approval of the tranche or product sale is the commission approval. No separate commission approval step exists. |
| 21 | Working assumption: Raise Invoice timing | An Invoice can be raised only for a completed Earnings_Month, so the month's commission total is fixed before invoicing. |
| 22 | Working assumption: Invoice_Status changes | Finance can set Paid or Rejected only on an Invoice in Raised status. |
| 23 | Working assumption: Closed lenders in totals | Closed lenders still count in Total_Applications_Sanctioned. Total_Sanctioned (amount) continues to exclude Closed lenders. |

## Deferred (Phase 2)

- Lead-level split of approved, rejected and disbursed counts. Requirement 14 covers only application-level sanction counts.

## Open Questions

1. **Invoice layout:** What are the final invoice layout and required fields (for example GST, PAN)? Decision 4 uses a placeholder until this is known.
2. **Lead-level split:** What exactly do lender-level "approved, rejected, disbursed" mean in the deferred lead-level split (for example, how a lead with one approved and one rejected application is classified)?
3. **Closed lenders in totals:** Do Closed lenders' sanctions count in the totals? Decision 23 assumes they count in Total_Applications_Sanctioned and not in Total_Sanctioned (amount). Confirm or correct.
4. **Rejected invoices:** After finance sets an Invoice to Rejected, can the partner raise a new Invoice for the same Earnings_Month? Requirement 8.9 currently blocks a second Invoice. This question is new, raised by the Rejected status.

## Out of Scope

- Real money movement, real file storage, real authentication, and real email or notification delivery. The prototype uses in-memory data.
- Invoice approval and payment processing, which happen offline in finance's internal systems.
- In-portal screens for granting or revoking finance access.
- A Finance login or Finance workspace in the external Partner_Portal.
- Final invoice layout and fields.
- Changes to maker-checker for partner onboarding and commission change requests, which stay as defined in `.kiro/specs/partner-onboarding`.
