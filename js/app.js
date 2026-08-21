// === Constants ===

const STORAGE_KEY = 'expense_budget_transactions';
const CATEGORIES = ['Food', 'Transport', 'Fun'];
const AMOUNT_MIN = 0.01;
const AMOUNT_MAX = 999_999_999.99;
const CURRENCY_SYMBOL = '$';

// === Data Model ===

let transactions = [];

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

// === Validator ===

/**
 * Validates raw form input values.
 * @param {string} name
 * @param {string} rawAmount
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string } }}
 */
function validateForm(name, rawAmount) {
  const errors = {};

  // Validate name
  if (!name || name.trim() === '') {
    errors.name = 'Item name is required';
  }

  // Validate amount
  if (rawAmount === '' || rawAmount === null || rawAmount === undefined) {
    errors.amount = 'Amount is required';
  } else {
    const parsed = Number(rawAmount);
    if (isNaN(parsed) || rawAmount.toString().trim() === '') {
      errors.amount = 'Amount must be a positive number';
    } else if (parsed <= 0) {
      errors.amount = 'Amount must be a positive number';
    } else if (parsed < AMOUNT_MIN || parsed > AMOUNT_MAX) {
      errors.amount = 'Amount must be between 0.01 and 999,999,999.99';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

// === Storage ===

/**
 * Loads transactions from localStorage.
 * Returns the parsed array or [] on any error (unavailable, malformed JSON, not an array).
 * @returns {Transaction[]}
 */
function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

/**
 * Serializes the transaction list to JSON and writes it to localStorage.
 * @param {Transaction[]} list
 * @returns {{ ok: boolean, error?: string }}
 */
function saveTransactions(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message || 'Save failed' };
  }
}

// === Calculations ===

/**
 * @param {Transaction[]} list
 * @returns {Object.<string, number>} { Food: 42.50, Transport: 10.00, Fun: 0 }
 */
function calculateCategoryTotals(list) {
  const totals = {};
  for (const category of CATEGORIES) {
    totals[category] = 0;
  }
  for (const transaction of list) {
    if (totals.hasOwnProperty(transaction.category)) {
      totals[transaction.category] += transaction.amount;
    }
  }
  for (const category of CATEGORIES) {
    totals[category] = Math.round(totals[category] * 100) / 100;
  }
  return totals;
}

/**
 * Returns the sum of all transaction amounts, rounded to 2 decimal places.
 * @param {Transaction[]} list
 * @returns {number} Sum rounded to 2 decimal places
 */
function calculateBalance(list) {
  const sum = list.reduce((acc, t) => acc + t.amount, 0);
  return Math.round(sum * 100) / 100;
}

// === Rendering ===

/**
 * Empties all inline field error message spans.
 */
function clearErrors() {
  document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
}

/**
 * Sets the inline error message adjacent to the given field.
 * @param {string} fieldId - The id of the input field (without '-error' suffix)
 * @param {string} message - The error message to display
 */
function showFieldError(fieldId, message) {
  const errorEl = document.getElementById(`${fieldId}-error`);
  if (errorEl) errorEl.textContent = message;
}

/**
 * Shows or hides the storage error banner.
 * Pass a non-empty message to show it; pass an empty string to hide it.
 * @param {string} message
 */
function showStorageError(message) {
  const el = document.getElementById('storage-error');
  if (!el) return;
  el.textContent = message;
  if (message) {
    el.removeAttribute('hidden');
  } else {
    el.setAttribute('hidden', '');
  }
}

/**
 * Updates the balance display element with the current balance.
 * Negative balances are displayed with a leading minus sign (e.g., -$50.00).
 * @param {number} balance - The balance value, rounded to 2 decimal places
 */
function renderBalance(balance) {
  const el = document.getElementById('balance-amount');
  const absVal = Math.abs(balance).toFixed(2);
  el.textContent = balance < 0
    ? `-${CURRENCY_SYMBOL}${absVal}`
    : `${CURRENCY_SYMBOL}${absVal}`;
}

/**
 * Re-renders the transaction list from the given array.
 * Shows the empty-state paragraph when the list is empty.
 * @param {Transaction[]} list
 */
function renderTransactionList(list) {
  const ul = document.getElementById('transaction-list');
  const emptyState = document.getElementById('empty-state');

  // Clear existing entries
  ul.replaceChildren();

  if (list.length === 0) {
    emptyState.removeAttribute('hidden');
    return;
  }

  emptyState.setAttribute('hidden', '');

  for (const transaction of list) {
    const li = document.createElement('li');
    li.className = 'transaction-item';
    li.dataset.id = transaction.id;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'transaction-name';
    nameSpan.textContent = transaction.name;

    const amountSpan = document.createElement('span');
    amountSpan.className = 'transaction-amount';
    amountSpan.textContent = `${CURRENCY_SYMBOL}${transaction.amount.toFixed(2)}`;

    const categorySpan = document.createElement('span');
    categorySpan.className = 'transaction-category';
    categorySpan.textContent = transaction.category;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete';
    deleteBtn.dataset.id = transaction.id;
    deleteBtn.textContent = 'Delete';

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(deleteBtn);

    ul.appendChild(li);
  }
}

let chartInstance = null;

/**
 * Creates or updates the Chart.js pie chart showing spending by category.
 * Shows an empty-state placeholder when all totals are zero.
 * Hides the chart section entirely if Chart.js failed to load from CDN.
 * @param {Object.<string, number>} totals - Category totals from calculateCategoryTotals()
 */
function renderChart(totals) {
  const canvas = document.getElementById('expense-chart');
  const emptyState = document.getElementById('chart-empty-state');
  const chartSection = document.querySelector('.chart-section');

  // CDN failure guard
  if (typeof Chart === 'undefined') {
    chartSection.setAttribute('hidden', '');
    // Show brief offline notice
    chartSection.textContent = 'Chart unavailable — Chart.js could not be loaded.';
    return;
  }

  const hasData = Object.values(totals).some(v => v > 0);

  if (!hasData) {
    canvas.setAttribute('hidden', '');
    emptyState.removeAttribute('hidden');
    return;
  }

  // Show canvas, hide empty state
  canvas.removeAttribute('hidden');
  emptyState.setAttribute('hidden', '');

  const data = CATEGORIES.map(c => totals[c] || 0);
  const colors = ['#4CAF50', '#2196F3', '#FF9800'];

  if (chartInstance) {
    chartInstance.data.datasets[0].data = data;
    chartInstance.update('none');
  } else {
    chartInstance = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: CATEGORIES,
        datasets: [{
          data,
          backgroundColor: colors
        }]
      },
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

/** Derives balance + totals, then calls all three render functions */
function renderAll() {
  const balance = calculateBalance(transactions);
  const totals = calculateCategoryTotals(transactions);
  renderTransactionList(transactions);
  renderBalance(balance);
  renderChart(totals);
}

// === Event Handlers ===

/**
 * Handles the transaction form submission.
 * Validates inputs, creates and persists the transaction, resets the form, and re-renders.
 * @param {Event} e - The submit event
 */
function handleFormSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('item-name').value;
  const rawAmount = document.getElementById('amount').value;
  const category = document.getElementById('category').value;

  clearErrors();

  const { valid, errors } = validateForm(name, rawAmount);

  if (!valid) {
    if (errors.name) showFieldError('item-name', errors.name);
    if (errors.amount) showFieldError('amount', errors.amount);
    return;
  }

  const transaction = createTransaction(name, rawAmount, category);
  transactions.push(transaction);

  const result = saveTransactions(transactions);
  if (!result.ok) {
    // Roll back the optimistic push
    transactions.pop();
    showStorageError(result.error || 'Could not save transaction. Please try again.');
    return;
  }

  // Success: reset form fields to defaults
  document.getElementById('item-name').value = '';
  document.getElementById('amount').value = '';
  document.getElementById('category').value = 'Food';
  clearErrors();
  showStorageError('');

  renderAll();
}

// === Bootstrap ===
