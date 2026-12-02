# Bugfix Requirements Document

## Introduction

The Partner Management System (PMS) does not follow the app-level role switcher (RM / Manager / Head) that already drives the Monetization Center and the Qualification (Acquisition) Center. Partner Management is a single page with its own BDE/Head toggle, no left-pane navigation, and a single flat metrics row and partner table for every role. Users therefore cannot see a role-appropriate PMS dashboard, a "My Partners" list, or team and manager performance. This is a prototype using in-memory dummy data and a mock role switcher.

Terms used below:
- **Approved partner**: a partner with status `Active`.
- **Awaiting approval**: a partner with status `Pending Manager` or `Pending Head`.
- **Draft**: a partner with status `Draft`.
- **Conversion**: leads converted divided by leads received, as a percentage.
- **My Partners**: partners owned by the signed-in user (RM and Manager views), or the partners within the viewer's scope (Head view).

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the user changes the app-level role (RM, Manager, Head) while in Partner Management THEN the system ignores the change for layout and content, and shows the same page with its own internal BDE/Head toggle.

1.2 WHEN the user opens Partner Management THEN the system shows no left-pane navigation, unlike the Monetization Center and Qualification Center.

1.3 WHEN an RM opens Partner Management THEN the system shows a flat metrics row (total, active, leads, converted, rate) and the full partner table, with no Dashboard / My Partners split and no cards for Approved partners, Awaiting approval, or Drafts.

1.4 WHEN a Manager opens Partner Management THEN the system shows no Team Performance table (BDE Name, Total partners, Leads received, Conversion, Commission).

1.5 WHEN a Head opens Partner Management THEN the system shows no manager-level performance table and no drill-down from a manager to the BDEs under that manager.

1.6 WHEN the user toggles BDE/Head inside PartnerManagementPage THEN the system changes only a subtitle and has no effect on the data or actions shown, so the control misleads the user about what role view is active.

### Expected Behavior (Correct)

2.1 WHEN the user changes the app-level role (RM, Manager, Head) while in Partner Management THEN the system SHALL render the PMS view for that role, driven by the role switcher in App.tsx, and SHALL NOT use an internal BDE/Head toggle.

2.2 WHEN the user opens Partner Management as RM or Manager THEN the system SHALL show a left-pane navigation with "Dashboard" and "My Partners", following the layout and behavior of the Monetization and Qualification Centers.

2.3 WHEN an RM or Manager opens the PMS Dashboard THEN the system SHALL show cards for Approved partners, Awaiting approval, Drafts, Total leads received, and Conversion, calculated from that user's own partners.

2.4 WHEN an RM or Manager opens "My Partners" THEN the system SHALL show a table of that user's partners, and selecting a row SHALL open the partner detail view.

2.5 WHEN a Manager opens the PMS Dashboard THEN the system SHALL also show a Team Performance table with columns BDE Name, Total partners (approved only), Leads received, Conversion, and Commission, with one row per BDE in the Manager's team.

2.6 WHEN a Head opens Partner Management THEN the system SHALL show a left-pane navigation, everything a Manager sees (cards, My Partners, Team Performance), and a manager-level performance table whose rows are the managers, with the same columns as the team table (name, total approved partners, leads received, conversion, commission).

2.7 WHEN a Head selects a manager in the manager performance table THEN the system SHALL show the BDEs under that manager with the Team Performance columns.

2.8 WHEN a card, Team Performance row, or manager row is calculated THEN the system SHALL use one shared metrics helper so that card totals equal the sum of the rows beneath them for the same scope, and Conversion SHALL be 0% (not an error or NaN) when leads received is 0.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the user switches role in the Monetization Center or Qualification Center THEN the system SHALL CONTINUE TO show the same left-pane navigation, sections, and content as today.

3.2 WHEN the user selects a partner from any PMS table THEN the system SHALL CONTINUE TO open PartnerDetailView with its existing tabs, approval, edit-request, document review, commission, and reassignment actions.

3.3 WHEN the user clicks "Onboard Partner" THEN the system SHALL CONTINUE TO open the existing partner onboarding form, and drafts, edits, and submissions SHALL CONTINUE TO behave as today.

3.4 WHEN the current role is BDE (Partner Management from the top bar) THEN the system SHALL CONTINUE TO show the BdeWorkspace and read-only partner detail as today.

3.5 WHEN a Draft partner exists THEN the system SHALL CONTINUE TO show it only to its creator, its BDE owner, or the Head, as in the current visibility rule.

3.6 WHEN the Partner Portal view is opened THEN the system SHALL CONTINUE TO render without the app header and role bar, as today.

3.7 WHEN the Manager role is active THEN the system SHALL CONTINUE TO scope partners to the Manager's team (Delhi NCR / Manager Virendra), and the Head role SHALL CONTINUE TO see all partners.

3.8 WHEN partner search, status filter, and sort are used in the partner table THEN the system SHALL CONTINUE TO filter and sort as they do today.

## Bug Condition

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type PmsViewRequest { appRole, section }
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

## Assumptions to confirm

- Commission in Team Performance is the commission earned on partner transactions, using the existing calculation in `src/utils/partnerMetrics.ts`. The dummy data has no per-partner transactions, so values will be mock figures.
- Manager-to-BDE mapping uses the existing `managerId` and `bdeUserId` fields on Partner.
- In the RM view, "My Partners" means partners owned by the current user (`bdeUserId`).
