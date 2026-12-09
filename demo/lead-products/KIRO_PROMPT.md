# Kiro prompt: Products tab redesign

Redesign the **Products tab** on the lead detail page. This is a UI-only change. Do not change data models, APIs, or business logic. Reference mock: `demo/lead-products/index.html` (open it in a browser and match its look and behaviour).

Files to look at first:
- `src/components/sections/LeadProductsSection.tsx` (the Products tab content, the main file to change)
- `src/components/LeadDetailView.tsx` (the tab bar and its order)

Keep using the existing product and lender data and existing handlers. Map the mock's dummy data onto what the app already has.

## 1. Menu order
In `LeadDetailView.tsx` the sections are listed in the left sidebar menu (the array around line 392, currently: Study Plan, Notes & Activity, Academic Profile, Assignment Logs, Documents, Product Opportunities). Move the `products` item to **first position** and make `products` the default `currentSection` when a lead opens. Keep the other items in their current relative order. The mock shows these as horizontal tabs only for illustration; keep the app's existing sidebar menu pattern. Leave the label as is unless told otherwise.

The existing detailed application view is the `product-detail` section. Row clicks should keep opening it exactly as the current product cards do.

## 2. Summary cards (replace the current three stat tiles)
Four cards in one row, each showing only a large number and a label. No subtext, no icons.
- **Opportunities**: total products available for this lead
- **Active**: products with an application in progress
- **Sold**: products converted
- **Lost**: products lost

Behaviour:
- Clicking a card filters the list below. Opportunities shows everything.
- The selected card gets a dark 1px outline.
- Numbers come from the list data, so they always match the list.
- Number colours: Active blue, Sold green, Lost red, Opportunities default text colour.

## 3. Product list
Remove the full-width blue "Add Products" bar and the always-open "Select products to add" panel. Replace the product cards with one flat, uniform list inside a single white rounded container, with hairline dividers between rows. No emoji or icons on rows.

Every row is clickable (whole row, hover background, a right chevron that nudges right on hover) and opens the existing detailed application view. Do not build a new detail view or a drawer.

**Education Loan row (the only row that shows lenders)**
- Left: product name.
- Right: the highest lender amount, medium-weight text.
- Below the name: one small pill per lender. Each pill contains a coloured status dot, the lender name in bold, and the lender's current state in grey (for example "Prodigy Finance · Submitted").
- Dot colours: blue = active, green = sold, red = lost, violet = new, grey = not started.
- Lost lenders are shown in muted grey text.

**All other product rows** (Bank Account, Credit Card, Insurance, eSIM, Test Prep, and so on)
- Show only three things: product name, a status pill, and the state in plain grey text next to it.
- Do not show vendor or lender names. Do not show an amount.
- Status pill labels: In progress, Sold, Lost, New, Not started. Pill colours: blue, green, red, violet, grey (tinted background, same-colour text).
- State is the current stage name (for example Eligibility, Documents, Submitted, Approved, Completed).

No progress bars, no next-action buttons on any row.

## 4. Add product
Put "Add product" at the **end of the list** as a full-width dashed button.
- Clicking it reveals a row of pill chips for the products not yet added to this lead. Hide chips for products already present.
- Clicking a chip adds that product to the list (use the existing add-product handler), with a short fade-in on the new row.
- When nothing is left to add, show "All products added".

## Visual spec
- Background `#F5F7FA`, cards white, border `#E5E7EB`, divider `#F0F2F5`, radius 14px.
- Blue `#2563EB`, green `#059669`, red `#DC2626`, violet `#7C3AED`.
- Row padding about 18px 22px. Product name 15px semibold. Pills 11px semibold. Lender pills 13px.
- Transitions 150–200ms on hover and on the new-row fade-in.
- Responsive: the four summary cards become 2 columns under 700px.

## Out of scope
- Detailed application page, API calls, product or lender data shapes, permissions, other tabs.

## Done when
- Products is first in the sidebar menu and selected by default.
- The four summary cards filter the list correctly.
- Only the Education Loan row shows lender pills and an amount.
- All other rows show only name, status and state.
- Clicking any row opens the existing application detail.
- Add product sits at the end of the list and adds a product.
- `npm run build` (or the project's type-check) passes with no new errors.
