# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Role-based PMS metrics and view
  - **NOTE**: The fix is already in the code, so this test can no longer be run against unfixed code. The existing unit tests encode the expected behavior and now pass.
  - Bug condition: `isBugCondition(X)` where `X.appRole IN {RM, Manager, Head}` AND `X.view = partner_management`
  - Expected behavior: role-specific cards and tables, approved-only partner counts, 0% conversion when no leads, BDE rows scoped by manager
  - Covered by `src/tests/unit/partnerDashboardMetrics.test.ts` (4 tests):
    - Status counts and conversion for a mixed partner list
    - 0% conversion when no leads are received
    - BDE rows sum to card totals and count approved partners only
    - Manager rows roll up BDEs and BDE rows can be scoped by manager
  - _Requirements: 2.4, 2.6, 2.7, 2.12_

- [ ] 2. Write preservation property tests
  - **Property 2: Preservation** - Behavior outside the PMS view
  - **IMPORTANT**: Follow observation-first methodology
  - Non-bug condition: Monetization and Qualification views, BDE workspace, partner detail, onboarding, draft visibility, partner search/filter/sort
  - Preservation must hold for all inputs where `NOT isBugCondition(input)`, other than the removed "Partner Management" nav entries
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [ ] 2.1 Write property-based tests for card and table reconciliation
    - Generate random partner lists (random statuses, leads received, converted, `bdeUserId`, `managerId`)
    - Assert BDE row sums of `leadsReceived` and `converted` equal card `totalLeadsReceived` and `totalConverted`
    - Assert the same for manager rows when every partner has a `managerId`
    - Assert each row's `totalPartners` equals its group's `Active` count
    - Assert `conversionPercentage` is 0 (never NaN) when leads received is 0
    - Add to `src/tests/unit/partnerDashboardMetrics.test.ts` or a new file under `src/tests/properties/`
    - _Requirements: 2.4, 2.6, 2.7, 2.12_

  - [ ] 2.2 Browser-verify preserved behavior outside PMS
    - Monetization and Qualification Centers show the same sections for each role, minus "Partner Management"
    - Partner detail opens from each PMS table with existing tabs and actions
    - "Onboard Partner" opens the existing form
    - Drafts are visible only to creator, BDE owner, or Head
    - Search, status filter, and sort work in My Partners
    - Partner Portal renders without header and role bar
    - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 3.8_

- [ ] 3. Fix for PMS ignoring the app-level role

  - [x] 3.1 Add shared metrics helper
    - Create `src/utils/partnerDashboardMetrics.ts` with `calculatePartnerDashboardMetrics`, `calculateBdePerformance`, `calculateManagerPerformance`
    - `totalPartners` counts `Active` only, `commission` is `null`, conversion is 0 when received is 0
    - _Bug_Condition: isBugCondition(input) where appRole IN {RM, Manager, Head} AND view = partner_management_
    - _Expected_Behavior: totals_consistent(result)_
    - _Preservation: Conversion and counts unchanged outside PMS_
    - _Requirements: 2.4, 2.6, 2.7, 2.9, 2.12_

  - [x] 3.2 Add PartnerManagementCenter component
    - Create `src/components/PartnerManagementCenter.tsx` with left pane, Dashboard and My Partners sections
    - RM sees Dashboard only; Manager and Head see Dashboard and My Partners
    - Five MetricCards, Team Performance (Manager, Head), Manager Performance (Head) with drill-down and "Show all BDEs"
    - Commission column shows "—"
    - Reuse `MetricCard` and `PartnerManagementPage`
    - _Bug_Condition: isBugCondition(input) from design_
    - _Expected_Behavior: leftPaneNav(rolePages(appRole)) AND roleContent(appRole) AND no_internal_role_toggle_
    - _Preservation: PartnerDetailView, onboarding, search/filter/sort unchanged_
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.13_

  - [x] 3.3 Wire PMS into App.tsx and add BDE role button
    - Add `'partner_management'` to `activeNexusCenter` and a center button
    - Carry RM / Manager / Head across centers; show the BDE role button only in PMS
    - Pass `centerScopedPartners`, mapped `role`, and `partnerSection` to PartnerManagementCenter
    - Replace `onOpenPartnerManagement` / `onViewPartnerManagement` callers with `handleSelectNexusCenter('partner_management')`
    - _Bug_Condition: isBugCondition(input) from design_
    - _Expected_Behavior: role switcher drives PMS view_
    - _Preservation: Manager scope (Delhi NCR) and Head all-partners scope unchanged; Partner Portal unchanged_
    - _Requirements: 2.1, 2.2, 3.6, 3.7_

  - [x] 3.4 Remove Partner Management nav from Monetization and Qualification
    - Remove the left-pane entry in `MonetizationCenter.tsx` and `AcquisitionCenter.tsx`
    - Remove the link on the Monetization Head dashboard in `HeadDashboard.tsx`
    - _Bug_Condition: isBugCondition(input) from design_
    - _Expected_Behavior: PMS reached through its own center button_
    - _Preservation: All other left-pane sections and content unchanged_
    - _Requirements: 2.14, 3.1_

  - [x] 3.5 Scope drafts to the team and add BDE My Drafts card
    - Add `draftTeamOf(bdeUserId)` in `App.tsx` and spread it into both draft-save paths
    - Pass `bdOwnerId={currentRole === 'bde' ? 'bde_001' : 'U1001'}` to the onboarding form
    - In `BdeDashboard.tsx`, exclude drafts from "Total Partners" and add a "My Drafts" card
    - _Bug_Condition: isBugCondition(input) from design_
    - _Expected_Behavior: draft carries managerId and managerName; BDE drafts counted separately_
    - _Preservation: Draft visibility to creator, BDE owner, Head unchanged_
    - _Requirements: 2.10, 2.11, 3.4, 3.5_

  - [ ] 3.6 Remove leftover `partner-management` placeholder in AcquisitionCenter
    - Delete the `partner-management` section value and the "Opening Partner Management…" placeholder in `src/components/AcquisitionCenter.tsx`
    - Confirm no other code navigates to that section value
    - _Bug_Condition: isBugCondition(input) from design_
    - _Preservation: Other Qualification sections unchanged_
    - _Requirements: 2.14, 3.1_

  - [ ] 3.7 Handle `draftTeamOf` when the BDE has no existing partner
    - Today `draftTeamOf` returns an empty `managerId` when the BDE has no partner with a manager
    - Add a fallback (for example a BDE-to-manager lookup from team data) so the draft still reaches the manager's Drafts count
    - Add a unit test for the no-existing-partner case
    - _Bug_Condition: isBugCondition(input) from design_
    - _Expected_Behavior: draft carries the BDE's managerId and managerName_
    - _Requirements: 2.10_

  - [ ] 3.8 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Role-based PMS metrics and view
    - **IMPORTANT**: Re-run the SAME tests from task 1 - do NOT write new tests
    - Run `npx vitest --run src/tests/unit/partnerDashboardMetrics.test.ts`
    - **EXPECTED OUTCOME**: Tests PASS
    - _Requirements: 2.4, 2.6, 2.7, 2.12_

  - [ ] 3.9 Verify preservation tests still pass
    - **Property 2: Preservation** - Behavior outside the PMS view
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - **EXPECTED OUTCOME**: Tests PASS (no regressions)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [ ] 4. Browser-verify role views
  - Run `npm run dev` manually and check each role in Partner Management
  - RM: left pane has Dashboard only; five cards; all partners counted; no Team Performance
  - Manager: Dashboard and My Partners; Team Performance with BDE rows; "—" in Commission
  - Head: Manager Performance; click a manager to narrow BDE rows; click again or "Show all BDEs" to clear
  - BDE: BDE button appears only in Partner Management; BdeWorkspace shows "My Drafts" and Total Partners without drafts
  - Role level carries across Qualification, Monetization, and Partner Management
  - Save a draft as BDE and confirm Manager and Head Drafts cards include it
  - No internal BDE/Head toggle in any view
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.14_

- [ ] 5. Wire real commission values (deferred)
  - Replace the "—" placeholder in the Team Performance and Manager Performance tables with calculated commission
  - Reuse `src/utils/partnerMetrics.ts` and set `commission` in `partnerDashboardMetrics.ts` rows
  - Update the placeholder unit test and the "commission is null" assertion
  - Out of scope for the current fix; do after commission rules are confirmed
  - _Requirements: 2.9_

- [ ] 6. Checkpoint - Ensure all tests pass
  - Run `npx vitest --run` and `npm run build`
  - Ensure all tests pass, ask the user if questions arise.
