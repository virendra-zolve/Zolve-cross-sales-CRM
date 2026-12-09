# Kiro prompt: Loan page, Lenders & Disbursement tab (UI only)

Restyle the lender area of the Education Loan detail page. This is a **UI-only change**. Do not change data models, status values, status rules, validation, approval flows, APIs or permissions. Keep every existing handler and prop; only change how things look and where controls sit.

Visual reference: open `demo/lead-products/index.html` in a browser and click the **Education Loan** card. Match its layout and behaviour. Treat the mock's dummy data as placeholders and wire the real data in.

Files to change:
- `src/components/EducationLoanDetailView.tsx` (the "Lenders & Disbursement" tab, the "Selected Lenders" block)
- `src/components/LenderStatusCards.tsx` (the lender list)
- `src/components/DisbursementPanel.tsx` (the tranche list and add form)

## 1. Replace the lender checkboxes with an "Add lender" bar
- Remove the "Lenders Applied To" checkbox strip.
- At the end of the lender list, add a full-width dashed button: "+ Add lender". It is always visible, even when many lenders are already on the loan.
- Clicking it reveals a row of pill chips, one for each lender not yet on this loan. Clicking a chip adds that lender using the existing "set lenders" handler.
- Each chip and each lender name shows a small logo (20 to 24px, rounded, light border) before the name. Use the logo files from `demo/lead-products/logos/` (copy them into the app's public assets). Lenders without a logo file show a small grey tile with their initials.
- Lenders that are closed do not appear in this picker.
- Include a small "Other lender name" text field with an Add button at the end of the chips for lenders that are not in the list.
- There is no "remove lender" control anywhere.

## 2. Lender cards instead of a table
- Replace the table with one white rounded card per open lender, with 12px spacing between cards.
- Each card has a single header line, left to right:
  - the lender logo and name
  - the Loan RM as plain text on the same line: "Loan RM  Name  · phone" with a small pencil icon
  - at the far right, one dropdown button
- Clicking the pencil turns the RM text into two small inline inputs (name, phone) with a "Done" button, still on the same line. If there is no RM yet, show a blue "+ Add loan RM contact" link instead.
- Do not show the status next to the lender name.

## 3. One dropdown at the right of each card
- A single button at the right of the header. **The button label is the lender's current status** with a small chevron, tinted with the status colour (reuse the existing status colour classes). It always shows the last selected status.
- Clicking it opens a menu listing the existing statuses, with a tick on the current one. Selecting an option uses the existing status-change handler.
- This dropdown is the only place status can be changed. Remove the separate "Mark ..." button, the old dark "Status" button, and any other status controls from the row.
- Close the menu on outside click.

## 4. Closed lenders
- Closed lenders do not render as cards. Group them in one collapsed block under the open lenders, titled "Closed (n)" with a lock icon and a chevron.
- Expanded, it shows one slim row per closed lender: logo, name in muted text, and a "Reopen" button on the right (use the existing reopen handler).
- Hide the block when there are no closed lenders.

## 5. Tranches inside the lender card
- Show the tranche area under the card header, separated by a hairline, only where the existing logic already shows it.
- Tranche list: a light grey rounded box with one row per tranche in clear columns: number, amount, status pill, date or note. Keep the existing approve and reject controls on pending rows.
- Replace the floating blue "Add tranche" button with a dashed full-width row at the end of the list: "+ Add tranche".
- Clicking it turns that row into an inline form (amount field, submit button, cancel, remaining amount hint), exactly as the current form works but placed at the end of the list.
- If a lender has no tranches yet, show only the "+ Add tranche" row, with no empty heading.

## 6. Unsaved changes bar
- Move the "Unsaved loan edits / Discard / Save Loan Changes" group out of the header into a bar fixed at the bottom centre of the screen, with a soft amber background, rounded corners and a shadow. Show it only when there are unsaved changes. Keep the existing handlers and the save-success message.

## Visual spec
- Page background `#F5F7FA`, cards white, border `#E5E7EB`, card radius 12 to 14px, hairline dividers `#F0F2F5`.
- Primary blue `#2563EB`. Dashed bars: 1px dashed `#CBD1DA`, turning solid blue with a light blue background on hover.
- Dropdown menus: white, 1px border, 10px radius, soft shadow, 12px text.
- 150 to 200ms transitions on hover and menu open.
- Keep it responsive: header items wrap under 860px.

## Out of scope
- Summary cards, the other tabs, the page header, statuses and their rules, tranche rules and approval logic, and any API or type changes.

## Done when
- No checkbox strip remains, and "+ Add lender" is always visible and adds a lender with a logo.
- Each open lender is a card with logo, name, Loan RM on the same line, and one status dropdown at the right whose label is the current status.
- No status is shown next to the lender name, and there are no other status controls or remove-lender action.
- Closed lenders sit in the collapsed "Closed (n)" block with Reopen.
- Tranches end with a dashed "+ Add tranche" row that opens an inline form.
- The unsaved-changes bar is fixed at the bottom and only appears when something changed.
- The project type-check passes with no new errors, and existing behaviour is unchanged.
