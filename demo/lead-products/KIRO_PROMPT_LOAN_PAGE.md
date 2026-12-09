# Kiro prompt: Loan page, Lenders & Disbursement tab (UI only)

Restyle the lender area of the Education Loan detail page. This is a **UI-only change**. Do not change data models, status values, status rules, validation, approval flows, APIs or permissions. Keep every existing handler and prop; only change how things look and where controls sit.

Visual reference: open `demo/lead-products/index.html` in a browser and click the **Education Loan** card. Match its layout and behaviour exactly. Treat the mock's dummy data as placeholders and wire the real data in.

Files to change:
- `src/components/EducationLoanDetailView.tsx` (the "Lenders & Disbursement" tab, the "Selected Lenders" block)
- `src/components/LenderStatusCards.tsx` (the lender list)
- `src/components/DisbursementPanel.tsx` (the tranche list and add form)

## Overall layout of the lender area (top to bottom)

```
[ summary cards: unchanged ]

┌──────────────────────────────────────────────────────────────┐
│ [logo] Lender A   Loan RM  Name · phone ✎        [Status ▾]  │   open lender card
│ ──────────────────────────────────────────────────────────── │
│ DISBURSEMENT TRANCHES                                        │   (tranche area, only
│ ┌──────────────────────────────────────────────────────────┐ │    where the existing
│ │ 1st  $25,000   [pill]   note / date                      │ │    logic shows it)
│ │ 2nd  $20,000   [pill]                                    │ │
│ └──────────────────────────────────────────────────────────┘ │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─  + Add tranche  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│ [logo] Lender B   + Add loan RM contact          [Status ▾]  │   open lender card
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 🔒 Closed (2)                                              ▾ │   closed group (collapsed)
└──────────────────────────────────────────────────────────────┘

┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  + Add lender  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   always last
```

Order is fixed: open lender cards, then the Closed group, then the Add lender bar. Everything sits in one column with 12px between blocks.

## 1. Add lender (always the last element)

**Resting state**
- A full-width button, 48px tall, with a 1px **dashed** border `#CBD1DA`, 14px radius, transparent background.
- Centred content: a small "+" icon and the text "Add lender", 14px semibold, grey `#6B7280`.
- It is always visible, even when many lenders are already on the loan. It never disappears.

**Hover**
- Border stays dashed, turns blue `#2563EB`, text turns blue.

**Open state (after clicking)**
- The button turns solid: solid blue border, light blue background `#EFF4FF`, blue text.
- Directly below it (12px gap), a wrapping row of pill chips appears with a 150ms fade and slide. It is not a modal and not a popover. It pushes nothing above it.
- Each chip: white background, 1px border `#E5E7EB`, fully rounded, 13px text, 6px 14px padding. Left side has the lender's small logo (20px, rounded 6px, 1px light border), then the lender name 8px to the right of the logo. Hover: blue border and blue text.
- Chips list every lender that is **not already on this loan and not closed**. When a chip is clicked it adds that lender (using the existing handler), the row closes, and a new lender card appears at the end of the open lender cards.
- At the end of the chips row, a final compact item: a pill-shaped text input with placeholder "Other lender name" (190px wide) and a small "Add" button beside it. Adding with an empty name or a duplicate name does nothing.
- Clicking the Add lender bar again closes the chip row.

**Empty state**
- If every known lender is already on the loan, the chip row shows only the "Other lender name" field.

## 2. Closed lenders (one collapsed block, between the cards and Add lender)

Closed lenders never appear as full cards, and never appear in the Add lender chips.

**Block appearance (collapsed, the default)**
- One rounded container, 14px radius, 1px border `#E5E7EB`, very light grey background `#FAFBFD`.
- A single header row, 44px tall, padding 13px 18px, the whole row is one button. Left: a small lock icon and the text "Closed (n)" where n is the count, 13px semibold, grey `#6B7280`. Right: a chevron that points down when collapsed and rotates up when expanded.
- It is hidden entirely when there are no closed lenders.

**Expanded**
- The rows appear inside the same container, under the header, separated from it and from each other by 1px hairlines `#F0F2F5`.
- One slim row per closed lender, 10px 18px padding, left side: lender logo (24px) then the lender name in muted grey semibold text. Right side: a small outlined "Reopen" button with a circular-arrow icon (white background, 1px border `#D1D5DB`, 12px semibold text, hover turns the border and text blue).
- Rows carry no status, no Loan RM, no tranches, no dropdown.
- Clicking Reopen uses the existing reopen handler. The lender leaves this block and appears as a normal open card above. If it was the last closed lender, the whole block disappears.
- The collapsed or expanded state is remembered while the user stays on the page.

## 3. Open lender cards (replace the table)

- One white card per open lender: 1px border `#E5E7EB`, 14px radius, 12px gap between cards, header padding 16px 18px.
- Header is a single line, left to right:
  - lender logo (24px) and the name, 15px bold
  - then, on the **same line** (20px gap), the Loan RM as text: "Loan RM  **Name**  · phone" in 12px grey, with a small pencil icon button after it
  - far right: the single status dropdown (section 4)
- Clicking the pencil turns the RM text into two small inline inputs (name, phone) and a dark "Done" button, still on the same line. If there is no RM yet, show a blue "+ Add loan RM contact" text link in that spot instead.
- Do **not** show the status next to the lender name. Wrap the line under 860px.

## 4. Status dropdown (one per open card, far right)

- One button. **The button label is the lender's current status**, followed by a small chevron. It is tinted with that status's existing colour classes (soft background, matching text and border), 12px bold, fully rounded, 7px 12px padding.
- Hover: subtle darken and a soft blue ring.
- Clicking opens a menu directly under the button, right-aligned: white, 1px border, 10px radius, soft shadow, 190px wide, 12px text, items 8px 10px padding, hover grey background. It lists the existing statuses, with a tick before the current one. Selecting an option uses the existing status-change handler and closes the menu.
- This is the only place status changes. Remove the separate "Mark ..." button, the old dark "Status" button and any other status controls from the row. There is no remove-lender option.
- Close the menu on outside click.

## 5. Tranches inside the lender card

- Under the card header, separated by a hairline, show the tranche area only where the existing logic already shows it.
- Heading "DISBURSEMENT TRANCHES" in 11px uppercase grey, shown only when at least one tranche exists.
- The tranche list sits in a light grey rounded box (`#FAFBFD`, 1px border `#F0F2F5`, 10px radius), one row per tranche in clear columns: number (48px), amount (110px, monospace bold), status pill (150px), then date or note. Keep the existing approve and reject controls on pending rows, right-aligned.
- Replace the floating blue "Add tranche" button with a full-width **dashed** row at the end of the list (36px tall, 1px dashed `#CBD1DA`, 9px radius, centred "+ Add tranche", 12px semibold grey; hover turns blue).
- Clicking it turns that row into an inline form (light blue background `#EFF4FF`, 1px border `#D3E1FD`, 10px radius): "Nth tranche" label, amount input, a dark submit button, a cancel button, and the remaining-amount hint. Same behaviour as the current form, only the placement changes.
- If a lender has no tranches yet, show only the dashed "+ Add tranche" row, with no heading and no empty box.

## 6. Unsaved changes bar

- Move the "Unsaved loan edits / Discard / Save Loan Changes" group out of the header into a bar fixed at the bottom centre of the screen, 24px above the bottom edge: soft amber background `#FFFBEB`, 1px amber border, 14px radius, 10px 16px padding, soft shadow. It slides up and fades in only when there are unsaved changes, and hides again after save or discard. Keep the existing handlers and the save-success message.

## Visual spec
- Page background `#F5F7FA`, cards white, border `#E5E7EB`, hairlines `#F0F2F5`.
- Primary blue `#2563EB`. Dashed bars use 1px dashed `#CBD1DA`.
- Logos: 24px in lists and cards, 20px inside chips, rounded 6px, 1px light border, white background. Lenders without a logo file show a same-size grey tile with their initials in 9px bold.
- 150 to 200ms transitions on hover, menu open, chip row open and the unsaved bar.
- Responsive: header items wrap under 860px.

## Logo files
- Copy the files from `demo/lead-products/logos/` into the app's public assets and map them by lender name. Those logos were downloaded from Wikimedia Commons and their usage rights are unverified, so replace them with official logo packs before release.

## Out of scope
- Summary cards, the other tabs, the page header, statuses and their rules, tranche rules and approval logic, and any API or type changes.

## Done when
- No checkbox strip remains, and the dashed "+ Add lender" bar is always last and always visible, opens a chip row with logos and an "Other lender name" field, and adds a lender card.
- Closed lenders appear only in the single collapsed "Closed (n)" block between the cards and the Add lender bar, each with a logo, a muted name and a Reopen button, and never in the Add lender chips.
- Each open lender is a card with logo, name, Loan RM on the same line, and one status dropdown at the right whose label is the current status.
- No status shows next to the lender name, and there are no other status controls and no remove-lender action.
- Tranches end with a dashed "+ Add tranche" row that opens an inline form.
- The unsaved-changes bar is fixed at the bottom and appears only when something changed.
- The project type-check passes with no new errors, and existing behaviour is unchanged.
