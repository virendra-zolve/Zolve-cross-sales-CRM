# PMS Role-Based Dashboards Bugfix Design

## Overview

Partner Management (PMS) ignored the app-level role switcher (RM / Manager / Head). It was one page with an internal BDE/Head toggle, no left-pane navigation, and one flat metrics row. Draft partners were not attached to a manager, and the BDE dashboard counted drafts in "Total Partners".

The fix is already implemented. PMS is now its own center, next to Qualification and Monetization. It follows the role switcher in `App.tsx` and uses the same left-pane layout as the other centers. Card and table numbers come from one pure helper module, so cards and rows reconcile. This document records the implementation as built.

## Glossary

- **Bug_Condition (C)**: A request to view Partner Management with app role RM, Manager, or Head.
- **Property (P)**: The view shows a left-pane layout and role-specific content, has no internal role toggle, and card totals match table rows.
- **Preservation**: Behavior outside the PMS view for those roles, which must not change (Monetization and Qualification content, partner detail, onboarding, BDE workspace, draft visibility, partner search/filter/sort).
- **Approved partner**: Partner with status `Active`.
- **Awaiting approval**: Partner with status `Pending Manager` or `Pending Head`.
- **Draft**: Partner with status `Draft`.
- **Conversion**: `round(converted / received * 100)`, or 0 when received is 0.
- **PartnerManagementCenter**: Component in `src/components/PartnerManagementCenter.tsx`. It renders the PMS left pane and the Dashboard and My Partners sections.
- **partnerDashboardMetrics**: Module `src/utils/partnerDashboardMetrics.ts` with the shared calculators.
- **MetricCard**: Card component exported from `src/components/BdeWorkspace.tsx`, reused for PMS cards.
- **PartnerManagementPage**: Existing partner table, reused as the "My Partners" section.
- **activeNexusCenter**: State in `App.tsx` (`'qualification' | 'monetization' | 'partner_management'`) that records the selected center.
- **draftTeamOf**: Helper in `App.tsx` that returns the manager of a BDE for a new draft.

## Bug Details

### Bug Condition

The bug appears when a user opens Partner Management as RM, Manager, or Head. The page did not take its layout or content from `currentRole`. It used its own BDE/Head toggle and showed a flat metrics row and the full table. Navigation to PMS was also a link inside the Monetization and Qualification left panes, not a center.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type PmsViewRequest { appRole, view }
  OUTPUT: boolean

  RETURN input.appRole IN {RM, Manager, Head}
         AND input.view = partner_management
END FUNCTION
```

### Examples

- Manager opens PMS. Expected: left pane with Dashboard and My Partners, five cards, and a Team Performance table. Actual (before fix): flat row and full table, no team table.
- Head opens PMS and clicks a manager row. Expected: Team Performance narrows to that manager's BDEs. Actual: no manager table existed.
- RM opens PMS. Expected: left pane with Dashboard only, and all partners counted. Actual: no left pane.
- BDE saves a draft. Expected: draft has `bdeUserId = bde_001` and the BDE's `managerId`, so the manager's Drafts card includes it. Actual: no manager attached.
- A partner list with 0 leads received. Expected: Conversion shows 0%, not NaN.
- BDE dashboard with 2 Active and 1 Draft partner. Expected: Total Partners 2, My Drafts 1. Actual: Total Partners 3.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Monetization and Qualification Centers keep their sections and content, except the removed "Partner Management" entry.
- Selecting a partner opens `PartnerDetailView` with its existing tabs and actions.
- "Onboard Partner" opens the existing onboarding form.
- The BDE role shows `BdeWorkspace`, its My Partners list, and read-only detail.
- Drafts are visible only to the creator, the BDE owner, or the Head.
- Partner Portal renders without the app header and role bar.
- Manager scope stays Delhi NCR / Manager Virendra. Head sees all partners.
- Partner search, status filter, and sort behave as before.

**Scope:**
All inputs outside the PMS view for RM, Manager, and Head are unaffected. This includes:
- Views in the Monetization and Qualification Centers.
- The BDE workspace and partner detail.
- Partner onboarding and approval flows.

## Hypothesized Root Cause

Confirmed from the code before the fix:

1. **PMS not a center**: `activeNexusCenter` had no `partner_management` value, so PMS was reached through left-pane links and had no role-driven layout.
2. **Local role toggle**: `PartnerManagementPage` held its own BDE/Head state that changed only a subtitle.
3. **No shared metrics**: The page computed one flat row inline. No helper produced per-BDE or per-manager rows.
4. **Draft creation lacked team**: The draft save path set `bdeUserId` but not `managerId`/`managerName`, and the onboarding form used a fixed owner id for all roles.
5. **BDE totals included drafts**: The BDE dashboard did not exclude `Draft` status from its total.

## Correctness Properties

Property 1: Bug Condition - Role-based PMS view

_For any_ PMS view request where the app role is RM, Manager, or Head, the fixed `PartnerManagementCenter` SHALL render a left-pane navigation and the content for that role: Dashboard only for RM; Dashboard and My Partners for Manager and Head; cards for all roles; Team Performance for Manager and Head; Manager Performance for Head; and no internal BDE/Head toggle.

**Validates: Requirements 2.1, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.13**

Property 2: Bug Condition - Totals reconcile

_For any_ list of partners, the sum of `leadsReceived` and `converted` across BDE rows SHALL equal `totalLeadsReceived` and `totalConverted` in the card metrics. The same SHALL hold across manager rows when every partner has a `managerId`. Rows for one scope SHALL never disagree with the cards for that scope.

**Validates: Requirements 2.4, 2.12**

Property 3: Bug Condition - Conversion with no leads

_For any_ partner list where leads received is 0, `conversionPercentage` SHALL be 0 in cards and in every row, never NaN or an error.

**Validates: Requirements 2.12**

Property 4: Bug Condition - Approved-only partner counts

_For any_ partner list, each performance row's `totalPartners` SHALL equal the number of partners with status `Active` in that row's group, and Draft or Pending partners SHALL NOT add to it.

**Validates: Requirements 2.6, 2.7, 2.11**

Property 5: Bug Condition - RM has no My Partners

_For any_ render with role `rm`, the navigation SHALL contain only "Dashboard", and a request for the `my-partners` section SHALL render the Dashboard instead.

**Validates: Requirements 2.3**

Property 6: Bug Condition - Draft team scoping

_For any_ draft saved for a BDE whose manager is known, the draft SHALL carry that BDE's `managerId` and `managerName`, so Manager Drafts count equals the drafts of all BDEs in the team and Head Drafts count equals all drafts. The BDE form SHALL save under `bde_001` when the BDE role is active.

**Validates: Requirements 2.10, 2.11**

Property 7: Bug Condition - Commission placeholder

_For any_ performance row, `commission` SHALL be `null` and the table SHALL render "—".

**Validates: Requirements 2.9**

Property 8: Preservation - Behavior outside the PMS view

_For any_ input where the bug condition does NOT hold (other centers, BDE role, partner detail, onboarding, search/filter/sort, draft visibility), the fixed code SHALL produce the same result as the original code, other than the removed "Partner Management" entries in the Monetization and Qualification left panes and the Monetization Head link.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**

## Fix Implementation

### Changes Required

**File**: `src/utils/partnerDashboardMetrics.ts` (new)

1. `calculatePartnerDashboardMetrics(partners)` returns `approvedPartners`, `awaitingApproval`, `drafts`, `totalLeadsReceived`, `totalConverted`, `conversionPercentage`.
2. `calculateBdePerformance(partners, managerId?)` returns one `PerformanceRow` per `bdeUserId`, optionally limited to one manager's partners.
3. `calculateManagerPerformance(partners)` returns one row per `managerId`, plus `bdeCount` (distinct BDEs).
4. A private `groupRows` builds rows. `totalPartners` counts `Active` only, `commission` is `null`, rows with an empty key are skipped, and rows are sorted by leads received (descending), then name. A private `conversionOf` returns 0 when received is 0.

**File**: `src/components/PartnerManagementCenter.tsx` (new)

1. Props: `role` (`'rm' | 'manager' | 'head'`), `partners`, optional controlled `activeSection` and `onSectionChange`, `currentUserId`, and the partner action callbacks.
2. Sections are `'dashboard' | 'my-partners'`. RM navigation is filtered to Dashboard. A requested section not in the navigation falls back to `dashboard`.
3. Left pane follows the AcquisitionCenter / BdeWorkspace pattern, including a mobile drawer and a "Current workspace" role label.
4. Dashboard shows five `MetricCard`s (Approved partners, Awaiting approval, Drafts, Total leads received, Conversion).
5. A local `PerformanceTable` renders name, Total Partners, Leads Received, Conversion, and Commission ("—").
6. Manager and Head see Team Performance (BDE rows). Head also sees Manager Performance. Clicking a manager row sets `selectedManagerId`, which narrows the BDE rows. Clicking it again or choosing "Show all BDEs" clears it.
7. My Partners renders the existing `PartnerManagementPage` with `isHead={role === 'head'}`.

**File**: `src/App.tsx`

1. `activeNexusCenter` includes `'partner_management'`, and a "Partner Management" center button sits next to the other two.
2. `handleSelectNexusCenter` keeps RM / Manager / Head across centers. A BDE who selects Partner Management stays BDE and opens the `bde` view. Otherwise the role resets to `agent`.
3. The role switcher shows a BDE button only when `activeNexusCenter === 'partner_management'`. `handleSwitchRole('bde')` sets the center to `partner_management`.
4. `partnerSection` state is passed to `PartnerManagementCenter` as `activeSection` with `onSectionChange`.
5. `PartnerManagementCenter` receives `centerScopedPartners` (Manager scope, otherwise all) and `role` mapped from `currentRole` (`head`, `manager`, otherwise `rm`).
6. `draftTeamOf(bdeUserId)` finds a partner of that BDE with a `managerId` and returns `{ managerId, managerName }`. It is spread into both draft-save paths.
7. The onboarding form passes `bdOwnerId={currentRole === 'bde' ? 'bde_001' : 'U1001'}`.
8. Callers that used `onOpenPartnerManagement` / `onViewPartnerManagement` call `handleSelectNexusCenter('partner_management')`.

**Files**: `src/components/MonetizationCenter.tsx`, `src/components/AcquisitionCenter.tsx`, `src/components/HeadDashboard.tsx`

1. Remove the "Partner Management" entry from the left panes and the link on the Monetization Head dashboard.

**File**: `src/components/BdeDashboard.tsx`

1. "Total Partners" excludes drafts, and a "My Drafts" card counts the BDE's own drafts.

### Known Limitations

- Commission is a placeholder ("—"). Calculation, including use of `src/utils/partnerMetrics.ts`, is deferred.
- RM sees all partners. There is no ownership scope for RM.
- `draftTeamOf` returns an empty `managerId` when the BDE has no existing partner with a manager.
- `AcquisitionCenter.tsx` still handles a `partner-management` section value with an "Opening Partner Management…" placeholder, but the left-pane entry is removed.
- Role switching and data are a prototype using in-memory dummy data.

## Testing Strategy

### Validation Approach

Surface the defect on the old code, then check the fix and preservation. Because the fix is in place, the calculators are covered by automated tests, and the UI wiring by manual and integration checks.

### Exploratory Bug Condition Checking

**Goal**: Show the defect on the pre-fix code.

**Test Plan**: Render PMS for each app role and assert the layout and content. Run against the pre-fix code.

**Test Cases**:
1. **Manager view**: Expect a left pane and a Team Performance table (failed pre-fix).
2. **Head drill-down**: Click a manager row and expect narrowed BDE rows (failed pre-fix).
3. **Draft save as BDE**: Expect `managerId` set and `bdeUserId = bde_001` (failed pre-fix).
4. **BDE totals**: Expect Draft excluded from Total Partners (failed pre-fix).

**Expected Counterexamples**:
- PMS shows the same flat view for all roles.
- Drafts have an empty `managerId`.
- Causes: PMS not modeled as a center, local role toggle, no shared metrics module.

### Fix Checking

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := renderPms_fixed(input)
  ASSERT result.layout = leftPaneNav(rolePages(input.appRole))
         AND result.content = roleContent(input.appRole)
         AND no_internal_role_toggle(result)
         AND totals_consistent(result)
END FOR
```

### Preservation Checking

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT original(input) = fixed(input)
END FOR
```

**Testing Approach**: Property-based tests suit the calculators because the input is a list of partners with arbitrary statuses and counts. Layout preservation is checked by manual walk-through.

**Test Cases**:
1. **Monetization and Qualification**: Switch roles and confirm the same sections, minus the Partner Management entry.
2. **Partner detail and onboarding**: Open a partner from each table and open the onboarding form.
3. **BDE workspace**: Confirm My Partners and read-only detail are unchanged.
4. **Draft visibility**: Confirm drafts show only to creator, BDE owner, or Head.

### Unit Tests

Existing tests in `src/tests/unit/partnerDashboardMetrics.test.ts`:
- Status counts and conversion for a mixed partner list (`calculatePartnerDashboardMetrics`).
- 0% conversion when no leads are received.
- BDE rows sum to the card totals and count approved partners only.
- Manager rows roll up BDEs (`bdeCount`), and BDE rows can be scoped by manager.

### Property-Based Tests

- Generate random partner lists. Assert Property 2 (BDE row sums equal card totals) and Property 4 (`totalPartners` equals Active count per group).
- Generate lists with zero leads. Assert Property 3.
- Generate lists with a `managerId` on every partner. Assert manager row sums equal card totals.

### Integration Tests

- Switch RM, Manager, Head in PMS and check navigation items, cards, and tables (Properties 1 and 5).
- As Head, select a manager, then select it again, and check the BDE table narrows and clears.
- Save a draft as BDE, then check Manager and Head Drafts cards (Property 6).
- Move between the three centers and confirm the role level carries over, and the BDE button appears only in PMS.
