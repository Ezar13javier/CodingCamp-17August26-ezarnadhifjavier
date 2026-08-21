# Implementation Plan: Expense and Budget Visualizer

## Overview

Implement a zero-dependency, single-page expense tracker delivered as three files: `index.html`, `css/style.css`, and `js/app.js`. Chart.js is loaded from CDN. All state lives in a module-level `transactions[]` array, persisted to `localStorage`. Every mutation calls `renderAll()` which recomputes derived state and updates the DOM and chart from scratch.

Tasks follow the logical layering defined in the design: file scaffolding → JS constants/model → validator → storage → calculations → rendering → event wiring → chart integration → error handling → accessibility/polish.

---

## Tasks

- [x] 1. Scaffold the three project files
  - Create `index.html` with the semantic HTML structure defined in the design (header, three `<section>` elements, form with three fields, `<ul id="transaction-list">`, `<canvas id="expense-chart">`)
  - Add `<link rel="stylesheet" href="css/style.css">` and `<script src="js/app.js" defer></script>` references
  - Add the Chart.js CDN `<script>` tag above `app.js`
  - Create `css/style.css` as an empty file with a top-of-file comment
  - Create `js/app.js` as an empty file with section-heading comments matching the design: `// === Constants ===`, `// === Data Model ===`, `// === Validator ===`, `// === Storage ===`, `// === Calculations ===`, `// === Rendering ===`, `// === Event Handlers ===`, `// === Bootstrap ===`
  - Verify no other `.css` or `.js` files are created; no inline `<style>` or logic-bearing `<script>` blocks exist in `index.html`
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 2. Implement JS constants and the Transaction data model
  - [x] 2.1 Write the Constants section in `js/app.js`
    - Define `STORAGE_KEY`, `CATEGORIES`, `AMOUNT_MIN`, `AMOUNT_MAX`, `CURRENCY_SYMBOL` exactly as specified in the design
    - _Requirements: 1.1, 5.1_
  - [x] 2.2 Write `createTransaction(name, amount, category)`
    - Returns a Transaction object with `id` (via `crypto.randomUUID()`), trimmed `name`, `parseFloat(amount)`, `category`, and `createdAt` (via `Date.now()`)
    - Declare the module-level `let transactions = []` array here
    - _Requirements: 1.2_
  - [ ]* 2.3 Write property test for `createTransaction` (Property 1 — partial)
    - **Property 1: Adding a valid transaction grows the list and persists it**
    - **Validates: Requirements 1.2, 5.1**
    - Use fast-check; generate arbitrary valid (name: string 1–100 chars, amount: float in [0.01, 999_999_999.99], category: one of CATEGORIES)
    - Assert returned object has all five fields and `name` is trimmed

- [x] 3. Implement the Validator
  - [x] 3.1 Write `validateForm(name, rawAmount)` in the Validator section
    - Returns `{ valid: boolean, errors: { name?: string, amount?: string } }`
    - Rejects empty/whitespace-only name; rejects amount that is empty, non-numeric, NaN, ≤0, or outside [AMOUNT_MIN, AMOUNT_MAX]
    - _Requirements: 1.3, 1.4_
  - [ ]* 3.2 Write property test for `validateForm` (Property 2)
    - **Property 2: Invalid form inputs are always rejected**
    - **Validates: Requirements 1.3, 1.4**
    - Generate arbitrary invalid inputs (empty strings, `"0"`, `"-1"`, `"abc"`, `"NaN"`) and assert `valid === false` and at least one error key is present

- [x] 4. Implement the Storage layer
  - [x] 4.1 Write `loadTransactions()` in the Storage section
    - Reads `STORAGE_KEY` from `localStorage` inside a try/catch; parses JSON; returns the parsed array or `[]` on any error (unavailable, malformed JSON)
    - _Requirements: 5.3, 5.4, 5.6_
  - [x] 4.2 Write `saveTransactions(list)` in the Storage section
    - Serializes `list` to JSON and writes to `STORAGE_KEY`; catches `QuotaExceededError` and other errors; returns `{ ok: true }` or `{ ok: false, error: string }`
    - _Requirements: 5.1, 5.2, 5.5_
  - [ ]* 4.3 Write property test for storage round-trip (Property 8)
    - **Property 8: localStorage round-trip preserves the full transaction list**
    - **Validates: Requirements 5.1, 5.2, 5.3**
    - Generate arbitrary arrays of Transaction objects; call `saveTransactions` then `loadTransactions`; assert deep equality

- [x] 5. Implement the Calculation layer
  - [x] 5.1 Write `calculateBalance(list)` in the Calculations section
    - Returns `Math.round(sum of all amounts * 100) / 100`
    - _Requirements: 3.1, 3.2, 3.5_
  - [x] 5.2 Write `calculateCategoryTotals(list)` in the Calculations section
    - Returns `{ Food: n, Transport: n, Fun: n }` where each value is the rounded sum of amounts for that category; missing categories default to `0`
    - _Requirements: 4.1, 4.2_
  - [ ]* 5.3 Write property test for `calculateBalance` (Property 7)
    - **Property 7: Displayed balance equals the arithmetic sum of all transaction amounts**
    - **Validates: Requirements 3.1, 3.2, 3.5**
    - Generate arbitrary arrays of amounts in [0.01, 999_999_999.99]; assert result equals `Math.round(sum * 100) / 100`
  - [ ]* 5.4 Write property test for `calculateCategoryTotals` (Property 9)
    - **Property 9: Chart data accurately reflects category totals**
    - **Validates: Requirements 4.1, 4.2**
    - Generate arbitrary transaction arrays with varied category distributions; assert per-category sums match expected values and unlisted categories are `0`

- [x] 6. Checkpoint — core logic complete
  - Ensure all non-optional tests pass; manually verify `validateForm`, `calculateBalance`, `calculateCategoryTotals`, `loadTransactions`, and `saveTransactions` behave correctly in the browser console before proceeding to rendering. Ask the user if any questions arise.

- [ ] 7. Implement the Rendering layer
  - [x] 7.1 Write `renderTransactionList(list)` in the Rendering section
    - Clears `#transaction-list` and rebuilds it from `list` in insertion order
    - Each `<li>` shows: item name, amount formatted as `$X.XX`, category label, and one delete button with `data-id` attribute
    - Shows `#empty-state` paragraph when `list.length === 0`; hides it otherwise
    - _Requirements: 2.1, 2.3, 2.6_
  - [ ]* 7.2 Write property test for `renderTransactionList` (Properties 4 and 5)
    - **Property 4: Rendered list matches in-memory list exactly**
    - **Property 5: Each transaction entry has exactly one visible delete button**
    - **Validates: Requirements 2.1, 2.3, 2.4**
    - Generate arbitrary Transaction arrays (N in [0, 50]); assert `<li>` count equals N, each shows correct name/amount/category, delete buttons count equals N
  - [x] 7.3 Write `renderBalance(balance)` in the Rendering section
    - Sets text content of `#balance-amount` to `${CURRENCY_SYMBOL}${balance.toFixed(2)}`; handles negative values with leading minus sign
    - _Requirements: 3.1, 3.2, 3.5, 3.6_
  - [x] 7.4 Write helper functions `clearErrors()`, `showFieldError(fieldId, message)`, and `showStorageError(message)` in the Rendering section
    - `clearErrors()` empties all `.field-error` spans
    - `showFieldError` sets text on the error span adjacent to `fieldId`
    - `showStorageError` sets text on `#storage-error` and removes the `hidden` attribute; hides it when called with an empty string
    - _Requirements: 1.3, 1.4, 1.6_

- [x] 8. Implement Chart.js integration (`renderChart`)
  - [x] 8.1 Write `renderChart(totals)` in the Rendering section
    - Declares module-level `let chartInstance = null`
    - When all totals are zero: hides `<canvas>` and shows `#chart-empty-state`; returns early
    - On first call with data: creates a new `Chart` instance on `#expense-chart` (pie type, labels from `CATEGORIES`, colors `['#4CAF50', '#2196F3', '#FF9800']`, legend at bottom, tooltip callback showing `$X.XX`)
    - On subsequent calls: updates `chartInstance.data.datasets[0].data` and calls `chartInstance.update('none')`
    - Checks `typeof Chart === 'undefined'`; if CDN failed, hides the chart section and shows a brief offline notice
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_
  - [ ]* 8.2 Write property test for `calculateCategoryTotals` → Chart dataset alignment (Property 9 — rendering half)
    - **Property 9: Chart data accurately reflects category totals (dataset array order)**
    - **Validates: Requirements 4.1, 4.2**
    - Assert data array passed to Chart.js equals `[totals.Food, totals.Transport, totals.Fun]`

- [~] 9. Write `renderAll()` and wire event handlers
  - [x] 9.1 Write `renderAll()` orchestrator in the Rendering section
    - Calls `calculateBalance(transactions)`, `calculateCategoryTotals(transactions)`, then `renderTransactionList`, `renderBalance`, and `renderChart` in order
    - _Requirements: 3.3, 3.4, 4.3, 4.4_
  - [~] 9.2 Write `handleFormSubmit(e)` in the Event Handlers section
    - Calls `e.preventDefault()`, reads field values, calls `validateForm`
    - On invalid: calls `showFieldError` for each error; returns
    - On valid: calls `createTransaction`, pushes to `transactions`, calls `saveTransactions`
      - If save fails: calls `showStorageError`, rolls back the push, returns
      - If save succeeds: clears form fields (name → `""`, amount → `""`, category → `"Food"`), clears errors, clears storage error, calls `renderAll`
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 5.1_
  - [ ]* 9.3 Write property test for form reset after valid submission (Property 3)
    - **Property 3: Successful submission always resets the form**
    - **Validates: Requirements 1.5**
    - Generate arbitrary valid (name, amount, category) triples; simulate submit; assert input values are `""`, `""`, `"Food"` after success
  - [~] 9.4 Write `handleDeleteClick(e)` in the Event Handlers section
    - Uses event delegation on `#transaction-list`; reads `data-id` from the clicked button
    - Filters `transactions` to remove the matching id; calls `saveTransactions`; calls `renderAll`
    - _Requirements: 2.5, 5.2_
  - [ ]* 9.5 Write property test for delete (Property 6)
    - **Property 6: Deleting a transaction removes it from list and storage**
    - **Validates: Requirements 2.5, 5.2**
    - Generate list of N ≥ 1 transactions, pick arbitrary index i; simulate delete; assert list has N−1 items, deleted id absent, order preserved
  - [ ]* 9.6 Write property test for add → persistence (Property 1 — full)
    - **Property 1: Adding a valid transaction grows the list and persists it**
    - **Validates: Requirements 1.2, 5.1**
    - Generate starting list + valid new inputs; simulate submit; assert in-memory list is one longer and localStorage matches

- [ ] 10. Implement `init()` and CSS layout
  - [~] 10.1 Write `init()` in the Bootstrap section
    - Calls `loadTransactions()` and assigns result to `transactions`
    - Attaches `submit` listener on `#transaction-form` → `handleFormSubmit`
    - Attaches `click` listener on `#transaction-list` → `handleDeleteClick`
    - Calls `renderAll()` to draw initial state
    - Attaches `DOMContentLoaded` listener (or places `<script defer>`) so `init()` runs after DOM is ready
    - _Requirements: 5.3, 5.4, 7.1_
  - [~] 10.2 Clear individual field errors on `input` events
    - In `init()`, attach `input` listeners on `#item-name` and `#amount` that call `showFieldError(fieldId, '')` to clear the respective error as the user types
    - _Requirements: 1.3, 1.4_
  - [~] 10.3 Write `css/style.css` — layout and component styles
    - Style header with balance display prominently above all content
    - Style the three-column (or stacked) main layout for form, list, and chart sections
    - Style `.field-error` as red text below the input; `.storage-error` as a red/amber dismissible banner; `.empty-state` and `.chart-empty` as muted placeholder text
    - Add `overflow-y: auto` (or `scroll`) on the transaction list container so it scrolls vertically without horizontal overflow
    - Style the delete button visible by default (no hover-only reveal)
    - _Requirements: 2.2, 2.4, 3.1_

- [~] 11. Final checkpoint — Ensure all tests pass
  - Run all property and unit tests; open `index.html` in Chrome and Firefox and verify: form add/delete round-trip works, balance and chart update, localStorage persists across reload, empty state messages display, storage error banner shows on quota failure (simulate by stubbing `localStorage.setItem`). Ask the user if any questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; the core feature is fully functional without them.
- Property tests require [fast-check](https://github.com/dubzzz/fast-check) and a Node test runner (e.g., Vitest or Jest); run with `--run` flag for single execution.
- All nine correctness properties from the design have corresponding test sub-tasks (Properties 1–9).
- The design mandates no build step for the app itself — test files may use Node/npm but must never be bundled into `js/app.js`.
- Each task references the specific requirements it satisfies for full traceability.
- Checkpoints (tasks 6 and 11) are gates: do not proceed past them with failing tests.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "2.2"] },
    { "id": 1, "tasks": ["2.3", "3.1", "4.1", "4.2"] },
    { "id": 2, "tasks": ["3.2", "4.3", "5.1", "5.2"] },
    { "id": 3, "tasks": ["5.3", "5.4", "7.1", "7.3", "7.4"] },
    { "id": 4, "tasks": ["7.2", "8.1"] },
    { "id": 5, "tasks": ["8.2", "9.1"] },
    { "id": 6, "tasks": ["9.2", "9.4"] },
    { "id": 7, "tasks": ["9.3", "9.5", "9.6", "10.1", "10.2", "10.3"] }
  ]
}
```
