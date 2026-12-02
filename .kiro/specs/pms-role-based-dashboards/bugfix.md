# Bugfix Requirements Document

## Introduction

The Partner Management System (PMS) did not follow the app-level role switcher (RM / Manager / Head) that drives the Monetization Center and the Qualification (Acquisition) Center. Partner Management was a single page with its own BDE/Head toggle, no left-pane navigation, and one flat metrics row and partner table for every role. Users could not see a role-appropriate PMS dashboard, a "My Partners" list, or team and manager performance. The BDE dashboard also counted drafts inconsistently with the manager and head views. This is a prototype using in-memory dummy data and a mock role switcher.

Terms used below:
- **Approved partner**: a partner with status `Active`.
- **Awaiting approval**: a partner with status `Pending Manager` or `Pending Head`.
- **Draft**: a partner with status `Draft`.
- **Conversion**: leads converted divided by leads received, as a percentage, rounded to a whole number.
- **My Partners**: partners where `bdeUserId` is the signed-in user.
- **Commission**: shown as a placeholder ("—") in this fix. Commission calculation is deferred to a later change.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the user changes the app-level role (RM, Manager, Head) while in Partner Management THEN the system ignores the change for layout and content, and shows the same page with its own internal BDE/Head toggle.

1.2 WHEN the user opens Partner Management THEN the system shows no left-pane navigation, unlike the Monetization Center and Qualification Center.

1.3 WHEN an RM, Manager, or Head opens Partner Management THEN the system shows a flat metrics row (total, active, leads, converted, rate) and the full partner table, with no Dashboard / My Partners split and no cards for Approved partners, Awaiting approval, or Drafts.

1.4 WHEN a Manager opens Partner Management THEN the system shows no Team Performance table (BDE Name, Total Partners, Leads Received, Conversion, Commission).

1.5 WHEN a Head opens Partner Management THEN the system shows no manager-level performance table and no way to narrow the BDE table to the BDEs under one manager.

1.6 WHEN the user toggles BDE/Head inside PartnerManagementPage THEN the system changes only a subtitle and has no effect on the data or actions shown, so the control misleads the user about which role view is active.

1.7 WHEN the user is in the Monetization Center or Qualification Center THEN the system shows "Partner Management" as a left-pane entry (and a link on the Monetization Head dashboard) instead of treating Partner Management as its own center beside them.

1.8 WHEN a Draft partner is saved THEN the system does not attach the draft to its BDE's manager, so the draft is missing from that manager's team Drafts count, and a BDE onboarding draft is not saved under the BDE's own id.

1.9 WHEN a BDE views the BDE dashboard THEN the system counts drafts in "Total Partners" and shows no separate count of the BDE's own drafts.

### Expected Behavior (Correct)

2.1 WHEN the user changes the app-level role while in Partner Management THEN the system SHALL render the PMS view for that role, driven by the role switcher in App.tsx, SHALL NOT use an internal BDE/Head toggle, and SHALL carry the RM / Manager / Head role level across Qualification, Monetization, and Partner Management.

2.2 WHEN the user is in Partner Management THEN the system SHALL show a BDE role button in the role switcher that opens the existing BDE workspace, and SHALL NOT show a BDE role button in the Qualification or Monetization Centers.

2.3 WHEN the user opens Partner Management as RM THEN the system SHALL show a left-pane navigation with "Dashboard" only (no "My Partners"), following the layout of the Monetization and Qualification Centers, and SHALL show all partners with no ownership scope.

2.4 WHEN an RM, Manager, or Head opens the PMS Dashboard THEN the system SHALL show cards for Approved partners, Awaiting approval, Drafts, Total leads received, and Conversion, calculated from the partners in that role's scope.

2.5 WHEN a Manager or Head opens Partner Management THEN the system SHALL show a left-pane navigation with "Dashboard" and "My Partners", and selecting a partner row in My Partners SHALL open the partner detail view.

2.6 WHEN a Manager opens the PMS Dashboard THEN the system SHALL also show a Team Performance table with columns BDE Name, Total Partners (approved only), Leads Received, Conversion, and Commission, with one row per BDE in the Manager's own partners.

2.7 WHEN a Head opens the PMS Dashboard THEN the system SHALL show everything a Manager sees and a Manager Performance table with one row per manager (name, total approved partners, leads received, conversion, commission).

2.8 WHEN a Head selects a manager in the Manager Performance table THEN the system SHALL narrow the Team Performance table to that manager's BDEs, and selecting the same manager again or choosing "Show all BDEs" SHALL clear the selection.

2.9 WHEN the Commission column is rendered in any performance table THEN the system SHALL show the placeholder "—".

2.10 WHEN a Draft partner is saved THEN the system SHALL attach the manager of the draft's BDE to the draft, so Manager Drafts count all drafts in the team and Head Drafts count all drafts, and the BDE onboarding form SHALL save drafts under the BDE's own id (`bde_001`) when the BDE role is active.

2.11 WHEN a BDE opens the BDE dashboard THEN the system SHALL show a "My Drafts" card counting only that BDE's own drafts, and "Total Partners" SHALL exclude drafts.

2.12 WHEN a card, Team Performance row, or Manager Performance row is calculated THEN the system SHALL use the shared helper in `src/utils/partnerDashboardMetrics.ts`, so card totals equal the sum of the rows beneath them for the same scope, and Conversion SHALL be 0% (not an error or NaN) when leads received is 0.

2.13 WHEN PMS views are built THEN the system SHALL reuse existing components (MetricCard from BdeWorkspace, the PartnerManagementPage table, and the left-pane pattern of AcquisitionCenter and BdeWorkspace).

2.14 WHEN the Monetization Center or Qualification Center left pane is shown THEN the system SHALL NOT include a "Partner Management" entry, and the Monetization Head dashboard SHALL NOT link to Partner Management; the user SHALL reach Partner Management through its own center button.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the user switches role in the Monetization Center or Qualification Center THEN the system SHALL CONTINUE TO show the same left-pane sections (other than the removed Partner Management entry) and content as today.

3.2 WHEN the user selects a partner from any PMS table THEN the system SHALL CONTINUE TO open PartnerDetailView with its existing tabs, approval, edit-request, document review, commission, and reassignment actions.

3.3 WHEN the user clicks "Onboard Partner" THEN the system SHALL CONTINUE TO open the existing partner onboarding form, and edits and submissions SHALL CONTINUE TO behave as today.

3.4 WHEN the current role is BDE THEN the system SHALL CONTINUE TO show the BdeWorkspace, its "My Partners" list (partners where `bdeUserId` is the current BDE), and read-only partner detail.

3.5 WHEN a Draft partner exists THEN the system SHALL CONTINUE TO show it in the partner table only to its creator, its BDE owner, or the Head.

3.6 WHEN the Partner Portal view is opened THEN the system SHALL CONTINUE TO render without the app header and role bar.

3.7 WHEN the Manager role is active THEN the system SHALL CONTINUE TO scope partners to the Manager's team (Delhi NCR / Manager Virendra), and the Head role SHALL CONTINUE TO see all partners.

3.8 WHEN partner search, status filter, and sort are used in the partner table THEN the system SHALL CONTINUE TO filter and sort as they do today.

## Bug Condition

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type PmsViewRequest { appRole, view }
  OUTPUT: boolean

  RETURN X.appRole IN {RM, Manager, Head}
         AND X.view = partner_management
END FUNCTION

// Property: Fix Checking
FOR ALL X WHERE isBugCondition(X) DO
  result <- renderPms'(X)
  ASSERT result.layout = leftPaneNav(rolePages(X.appRole))
         AND result.content = roleContent(X.appRole)
         AND no_internal_role_toggle(result)
         AND totals_consistent(result)
END FOR

// Property: Preservation Checking
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT F(X) = F'(X)
END FOR
```

## Confirmed Decisions

- Commission in the performance tables is a placeholder ("—"). Commission calculation, including use of `src/utils/partnerMetrics.ts`, is deferred.
- Manager-to-BDE mapping uses the existing `managerId` and `bdeUserId` fields on Partner.
- RM sees all partners with no ownership scope and has no "My Partners" entry. "My Partners" (partners where `bdeUserId` is the current user) lives in the BDE workspace and in the Partner Management center for Manager and Head.
- Role levels RM / Manager / Head carry across the three centers. The BDE role exists only inside Partner Management.
