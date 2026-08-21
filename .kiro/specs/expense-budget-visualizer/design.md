# Design Document

## Expense and Budget Visualizer

---

## Overview

The Expense and Budget Visualizer is a zero-dependency, client-side web application delivered as a single HTML page. It lets users log personal expense transactions, immediately see their cumulative balance, and understand their spending patterns through an auto-updating pie chart.

The entire application lives in three files:

```
index.html          – document shell and semantic structure
css/style.css       – all visual design tokens, layout, and component styles
js/app.js           – all application logic (data, storage, rendering, events)
```

Chart.js is loaded from a CDN for pie-chart rendering; no build tooling or package manager is required. All state is held in memory during a session and persisted to `localStorage` so it survives page reloads.

**Core design principles:**
- **Single responsibility per layer** — HTML for structure, CSS for presentation, JS for behavior.
- **Immutable-style data flow** — every mutation (add/delete) recalculates derived state (balance, chart data) from scratch rather than patching in-place, keeping logic simple and testable.
- **Fail gracefully** — `localStorage` errors are caught at the boundary and surfaced as user-visible messages; they never propagate as uncaught exceptions.

---

## Architecture

### High-Level Flow

```mermaid
flowchart TD
    A[Page Load] --> B[loadFromStorage]
    B --> C{Valid JSON?}
    C -- Yes --> D[transactions = parsed array]
    C -- No / unavailable --> E[transactions = empty array]
    D --> F[renderAll]
    E --> F

    G[User submits form] --> H[validate inputs]
    H -- invalid --> I[show inline errors]
    H -- valid --> J[createTransaction]
    J --> K[saveToStorage]
    K -- quota error --> L[show storage error]
    K -- ok --> F

    M[User clicks delete] --> N[removeTransaction by id]
    N --> O[saveToStorage]
    O --> F

    F --> P[renderTransactionList]
    F --> Q[renderBalance]
    F --> R[renderChart]
```

### Module Boundaries Inside `js/app.js`

`app.js` is a single file but is organized into clearly separated logical sections, each expressed as a group of pure or near-pure functions:

| Section | Purpose |
|---|---|
| **Constants** | Key names, category list, amount limits |
| **Data model helpers** | `createTransaction(name, amount, category)` |
| **Validator** | `validateForm(name, amount)` → `{ valid, errors }` |
| **Storage layer** | `loadTransactions()`, `saveTransactions(list)` |
| **Calculation layer** | `calculateBalance(list)`, `calculateCategoryTotals(list)` |
| **Rendering layer** | `renderTransactionList(list)`, `renderBalance(balance)`, `renderChart(totals)` |
| **Event handlers** | `handleFormSubmit(e)`, `handleDeleteClick(e)` |
| **Bootstrap** | `init()` — wires events and performs initial render |

All sections communicate through a single module-level `let transactions = []` array. No global state beyond this one variable.

---

## Components and Interfaces

### HTML Page Structure

```
<body>
  <header>
    <h1>Expense Tracker</h1>
    <div id="balance-display">
      <span class="balance-label">Total Spent</span>
      <span id="balance-amount">$0.00</span>
    </div>
  </header>

  <main>
    <section class="form-section" aria-label="Add Transaction">
      <h2>Add Expense</h2>
      <form id="transaction-form" novalidate>
        <div class="field-group">
          <label for="item-name">Item Name</label>
          <input id="item-name" type="text" maxlength="100" autocomplete="off" />
          <span class="field-error" id="item-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="field-group">
          <label for="amount">Amount</label>
          <input id="amount" type="number" min="0.01" step="0.01" />
          <span class="field-error" id="amount-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="field-group">
          <label for="category">Category</label>
          <select id="category">
            <option value="Food">Food</option>
            <option value="Transport">Transport</option>
            <option value="Fun">Fun</option>
          </select>
        </div>
        <button type="submit" class="btn-primary">Add Expense</button>
      </form>
      <div id="storage-error" class="storage-error" role="alert" aria-live="assertive" hidden></div>
    </section>

    <section class="list-section" aria-label="Transaction History">
      <h2>Transactions</h2>
      <ul id="transaction-list" aria-label="expense list"></ul>
      <p id="empty-state" class="empty-state" hidden>No transactions recorded yet.</p>
    </section>

    <section class="chart-section" aria-label="Spending Breakdown">
      <h2>Spending by Category</h2>
      <div class="chart-container">
        <canvas id="expense-chart" aria-label="Pie chart of spending by category" role="img"></canvas>
        <p id="chart-empty-state" class="chart-empty" hidden>No data to display.</p>
      </div>
    </section>
  </main>
</body>
```

### JavaScript Function Interfaces

#### Constants

```js
const STORAGE_KEY = 'expense_budget_transactions';
const CATEGORIES = ['Food', 'Transport', 'Fun'];
const AMOUNT_MIN = 0.01;
const AMOUNT_MAX = 999_999_999.99;
const CURRENCY_SYMBOL = '$';
```

#### Data Model Helpers

```js
/**
 * Creates a new Transaction object.
 * @param {string} name    - Item name (non-empty, ≤100 chars)
 * @param {number} amount  - Positive numeric amount
 * @param {string} category - One of CATEGORIES
 * @returns {Transaction}
 */
function createTransaction(name, amount, category) {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    amount: parseFloat(amount),
    category,
    createdAt: Date.now()
  };
}
```

#### Validator

```js
/**
 * Validates raw form input values.
 * @param {string} name
 * @param {string} rawAmount
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string } }}
 */
function validateForm(name, rawAmount) { ... }
```

#### Storage Layer

```js
/** @returns {Transaction[]} */
function loadTransactions() { ... }

/**
 * @param {Transaction[]} list
 * @returns {{ ok: boolean, error?: string }}
 */
function saveTransactions(list) { ... }
```

#### Calculation Layer

```js
/**
 * @param {Transaction[]} list
 * @returns {number} Sum rounded to 2 decimal places
 */
function calculateBalance(list) { ... }

/**
 * @param {Transaction[]} list
 * @returns {Object.<string, number>} { Food: 42.50, Transport: 10.00, Fun: 0 }
 */
function calculateCategoryTotals(list) { ... }
```

#### Rendering Layer

```js
/** Re-renders the <ul> from the current transactions array */
function renderTransactionList(list) { ... }

/** Updates the balance <span> text */
function renderBalance(balance) { ... }

/**
 * Creates or updates the Chart.js pie chart.
 * @param {Object.<string, number>} totals
 */
function renderChart(totals) { ... }

/** Clears all inline field error messages */
function clearErrors() { ... }

/** Shows inline error adjacent to a field */
function showFieldError(fieldId, message) { ... }

/** Shows/hides the storage error banner */
function showStorageError(message) { ... }
```

#### Orchestration

```js
/** Derives balance + totals, then calls all three render functions */
function renderAll() { ... }

/** Wires all DOM event listeners and performs initial load + render */
function init() { ... }
```

### Chart.js Integration

`renderChart(totals)` maintains a single Chart.js instance in a module-level variable `let chartInstance = null`. On first call it creates the chart; on subsequent calls it updates `chartInstance.data` and calls `chartInstance.update('none')` (no animation for instant feedback). When all totals are zero the chart canvas is hidden and `#chart-empty-state` is shown instead.

```js
let chartInstance = null;

function renderChart(totals) {
  const hasData = Object.values(totals).some(v => v > 0);
  // show/hide empty state ...
  if (!hasData) { ... return; }

  const labels = CATEGORIES;
  const data   = CATEGORIES.map(c => totals[c] || 0);
  const colors = ['#4CAF50', '#2196F3', '#FF9800'];

  if (chartInstance) {
    chartInstance.data.datasets[0].data = data;
    chartInstance.update('none');
  } else {
    chartInstance = new Chart(document.getElementById('expense-chart'), {
      type: 'pie',
      data: { labels, datasets: [{ data, backgroundColor: colors }] },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${CURRENCY_SYMBOL}${ctx.parsed.toFixed(2)}`
            }
          }
        }
      }
    });
  }
}
```

---

## Data Models

### Transaction Object

```ts
interface Transaction {
  id:        string;   // crypto.randomUUID() — unique identifier for delete operations
  name:      string;   // Trimmed item name, 1–100 characters
  amount:    number;   // Float, constrained to [0.01, 999_999_999.99] at input time
  category:  'Food' | 'Transport' | 'Fun';
  createdAt: number;   // Unix timestamp (ms) from Date.now() — insertion order sort key
}
```

### LocalStorage Schema

```
Key:   "expense_budget_transactions"
Value: JSON string — a JSON array of Transaction objects

Example:
[
  { "id": "a1b2c3...", "name": "Coffee", "amount": 4.50, "category": "Food", "createdAt": 1720000000000 },
  { "id": "d4e5f6...", "name": "Bus pass", "amount": 30.00, "category": "Transport", "createdAt": 1720000001000 }
]

Empty state: "[]"
Missing key: treated as empty list
Malformed value: treated as empty list, no error thrown
```

### In-Memory State

```js
let transactions = [];  // Transaction[], mutable, single source of truth
```

Derived state (balance, category totals) is never cached — it is recomputed synchronously from `transactions` on every `renderAll()` call. This keeps the data model simple and eliminates synchronisation bugs.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Adding a valid transaction grows the list and persists it

*For any* starting list of transactions and any valid transaction input (non-empty name ≤100 chars, amount in [0.01, 999_999_999.99], category in CATEGORIES), calling `addTransaction()` must result in the in-memory list being exactly one entry longer, and `JSON.parse(localStorage.getItem(STORAGE_KEY))` must return an array equal to the updated in-memory list.

**Validates: Requirements 1.2, 5.1**

---

### Property 2: Invalid form inputs are always rejected

*For any* form submission where at least one required field is empty, or where the amount is ≤0, non-numeric, or NaN, the transaction list must remain unchanged in length, no entry is written to localStorage, and an error element adjacent to the offending field must be non-empty and visible in the DOM.

**Validates: Requirements 1.3, 1.4**

---

### Property 3: Successful submission always resets the form

*For any* valid (name, amount, category) submitted through the form, after the transaction is successfully added the item-name input value must be `""`, the amount input value must be `""`, and the category select value must be `"Food"`.

**Validates: Requirements 1.5**

---

### Property 4: Rendered list matches in-memory list exactly

*For any* array of N transactions (N ≥ 0), after `renderTransactionList(list)` is called: the number of `<li>` elements in `#transaction-list` must equal N; each `<li>` must display the transaction's name as text, its amount formatted as `$X.XX`, and its category label; and the order of `<li>` elements must match the insertion order of the source array.

**Validates: Requirements 2.1, 2.3**

---

### Property 5: Each transaction entry has exactly one visible delete button

*For any* array of N transactions rendered into the list, the DOM must contain exactly N elements matching the delete button selector, and every one of those elements must be visible (not hidden by `display:none`, `visibility:hidden`, or `opacity:0`).

**Validates: Requirements 2.4**

---

### Property 6: Deleting a transaction removes it from list and storage

*For any* list of N ≥ 1 transactions, deleting the transaction at any index i must result in: the in-memory list having N−1 entries that do not include the deleted transaction's `id`; `localStorage` reflecting the same N−1 entries; and the remaining entries preserving their original relative order.

**Validates: Requirements 2.5, 5.2**

---

### Property 7: Displayed balance equals the arithmetic sum of all transaction amounts

*For any* array of transactions, `calculateBalance(list)` must return a value equal to `Math.round(sum(amounts) * 100) / 100`, and the text content of `#balance-amount` after `renderBalance()` must represent that value formatted to exactly 2 decimal places.

**Validates: Requirements 3.1, 3.2, 3.5**

---

### Property 8: LocalStorage round-trip preserves the full transaction list

*For any* array of Transaction objects written via `saveTransactions(list)`, calling `loadTransactions()` immediately afterward must return an array deeply equal to the original — same length, same field values, same order.

**Validates: Requirements 5.1, 5.2, 5.3**

---

### Property 9: Chart data accurately reflects category totals

*For any* array of transactions, `calculateCategoryTotals(list)` must return an object where each category key maps to the exact sum (rounded to 2dp) of the `amount` fields of transactions belonging to that category, and categories with no transactions map to `0`. The data array passed to the Chart.js dataset must equal `[totals.Food, totals.Transport, totals.Fun]`.

**Validates: Requirements 4.1, 4.2**

---

## Error Handling

### Strategy Overview

All error handling follows the principle: **catch at the boundary, degrade gracefully, inform the user.**

| Error Scenario | Detection Point | Response |
|---|---|---|
| Empty form field | `validateForm()` before submit | Inline error message adjacent to field; transaction not added |
| Non-positive or non-numeric amount | `validateForm()` | Inline error on amount field; transaction not added |
| `localStorage.setItem` throws (`QuotaExceededError` or security) | `saveTransactions()` returns `{ ok: false }` | Show `#storage-error` banner; do not update in-memory list |
| `localStorage.getItem` throws on load | `loadTransactions()` catches and returns `[]` | Silent fallback to empty list; no uncaught error |
| Malformed JSON in `localStorage` | `JSON.parse` wrapped in try/catch inside `loadTransactions()` | Returns `[]`; no uncaught error |
| Chart.js not loaded (CDN failure) | `typeof Chart === 'undefined'` check in `renderChart()` | Hide chart section; show brief offline notice |

### Validation Error UX

- Errors appear as red text directly below the relevant field (`aria-live="polite"` for screen reader announcement).
- All errors are cleared on the next valid submit or when the user begins correcting the field (`input` event listener clears the individual error).
- The submit button is never disabled — validation runs on submit for immediate, unambiguous feedback.

### Storage Error UX

- `#storage-error` is a dismissible banner at the top of the form section, styled in red/amber.
- It clears automatically on the next successful save operation.
- It uses `aria-live="assertive"` so screen readers announce it immediately.

---

## Testing Strategy

### Overview

This feature uses a **dual testing approach**: property-based tests for universal behavioral correctness of pure logic functions, and example-based tests for specific UI states, edge conditions, and integration wiring. Because the application has no build step, tests run against the importable pure functions extracted into testable units.

**PBT applicability assessment:** The core logic functions (`validateForm`, `calculateBalance`, `calculateCategoryTotals`, `createTransaction`, `loadTransactions`/`saveTransactions`) are pure or near-pure with well-defined input/output contracts and large input spaces where randomized testing provides meaningful coverage. PBT applies to these layers.

UI rendering, timing SLAs, layout behavior, and cross-browser compatibility are **not** suitable for PBT and are addressed through example-based and integration tests instead.

### Property-Based Tests

**Library:** [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, no build required via CDN or Node test runner)

**Minimum iterations:** 100 per property test.

Each property test is tagged with a comment referencing its design property:
```js
// Feature: expense-budget-visualizer, Property 1: Adding a valid transaction grows the list and persists it
```

| Property | Test focus | Generator strategy |
|---|---|---|
| Property 1 | `addTransaction()` list growth + localStorage write | Arbitrary (name: string 1–100, amount: float [0.01, 999_999_999.99], category: one of CATEGORIES) |
| Property 2 | `validateForm()` rejects empty/invalid inputs | Arbitrary invalid inputs: empty strings, 0, negatives, NaN strings |
| Property 3 | Form reset after valid submission | Any valid (name, amount, category) triple |
| Property 4 | `renderTransactionList()` order + format | Arbitrary arrays of Transaction objects, N in [0, 50] |
| Property 5 | One delete button per rendered entry | Arbitrary arrays of Transaction objects |
| Property 6 | `deleteTransaction()` removes entry from list + storage | Arbitrary list N ≥ 1, arbitrary index i in [0, N−1] |
| Property 7 | `calculateBalance()` arithmetic correctness | Arbitrary arrays of amounts in [0.01, 999_999_999.99] |
| Property 8 | `loadTransactions` / `saveTransactions` round-trip | Arbitrary arrays of Transaction objects |
| Property 9 | `calculateCategoryTotals()` per-category sums | Arbitrary transaction arrays with varied category distributions |

### Example-Based Unit Tests

- Form renders with three fields and correct defaults (Req 1.1)
- Empty list shows `#empty-state` message (Req 2.6)
- Empty list shows chart no-data placeholder (Req 4.5)
- Balance displays `$0.00` when list is empty (Req 3.5)
- `localStorage` unavailable on load → empty list, no exception (Req 5.4)
- Malformed JSON in `localStorage` → empty list, no exception (Req 5.4)
- `QuotaExceededError` on save → existing list unchanged, error banner shown (Req 5.5)
- Chart.js CDN failure → chart section hidden gracefully (Req 4.6)
- Adding a transaction triggers balance update within 100ms (Req 3.3)
- Deleting a transaction triggers balance update within 100ms (Req 3.4)
- New transaction appears at bottom of list within 300ms (Req 2.3)

### Integration Tests

- Cross-browser smoke test: app loads, form renders, add + delete a transaction, balance and chart update (Req 7.1) — run with Playwright against Chrome, Firefox, Edge, Safari.
- Vertical scroll activates when list overflows container without horizontal overflow (Req 2.2).
- App initial load renders complete UI in under 2 seconds on simulated 10 Mbps (Req 7.3) — measured with Lighthouse CI.

### Smoke / Static Analysis Tests

- `index.html` contains a `<script src>` pointing to Chart.js CDN; no inline `<style>` or logic-bearing `<script>` blocks (Req 4.6, 6.4).
- Only one `.css` file exists at `css/style.css` (Req 6.1).
- Only one `.js` file exists at `js/app.js` (Req 6.2).
- `js/app.js` contains no imports of React, Vue, or Angular (Req 7.4).
