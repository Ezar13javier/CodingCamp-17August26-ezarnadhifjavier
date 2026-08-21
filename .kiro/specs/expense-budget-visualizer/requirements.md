# Requirements Document

## Introduction

The Expense and Budget Visualizer is a client-side web application that allows users to track personal expenses, categorize spending, and visualize their budget distribution through an interactive pie chart. The app runs entirely in the browser using HTML, CSS, and Vanilla JavaScript with no backend server. All data is persisted locally via the browser's Local Storage API, making it a zero-setup, standalone tool suitable for use as a regular web page or browser extension.

---

## Glossary

- **App**: The Expense and Budget Visualizer web application.
- **Transaction**: A single expense entry consisting of an item name, amount, and category.
- **Transaction_List**: The scrollable on-screen list displaying all stored transactions.
- **Input_Form**: The HTML form through which the user enters a new transaction.
- **Category**: A predefined label classifying a transaction — one of: Food, Transport, or Fun.
- **Balance**: The total sum of all transaction amounts currently stored.
- **Chart**: The pie chart that visualizes spending distribution across categories.
- **Local_Storage**: The browser's Web Storage API used to persist transaction data client-side.
- **Validator**: The client-side logic that checks Input_Form fields before submission.

---

## Requirements

### Requirement 1: Transaction Input Form

**User Story:** As a user, I want to fill out a form with an item name, amount, and category so that I can record a new expense quickly.

#### Acceptance Criteria

1. THE App SHALL render the Input_Form containing three fields: Item Name (text, maximum 100 characters), Amount (numeric), and Category (select: Food, Transport, Fun), with Category defaulting to the first option (Food).
2. WHEN the user submits the Input_Form with all fields filled and a valid positive numeric amount between 0.01 and 999,999,999.99, THE App SHALL add a new Transaction to the Transaction_List and persist it to Local_Storage.
3. WHEN the user submits the Input_Form and one or more fields are empty, THE Validator SHALL display an inline error message adjacent to each empty field indicating that field is required, and SHALL NOT add a Transaction to the Transaction_List.
4. WHEN the user submits the Input_Form and the Amount field contains a non-positive value (zero or below) or a non-numeric value, THE Validator SHALL display an inline error message adjacent to the Amount field indicating the amount must be a positive number, and SHALL NOT add a Transaction to the Transaction_List.
5. WHEN a Transaction is successfully added, THE App SHALL clear the Item Name field to empty, reset the Amount field to empty, and reset the Category field to its default first option (Food).
6. IF Local_Storage is unavailable when the App attempts to persist a Transaction, THEN THE App SHALL display an error message indicating the transaction could not be saved, and SHALL NOT add the Transaction to the Transaction_List.

---

### Requirement 2: Transaction List Display

**User Story:** As a user, I want to see a scrollable list of all my recorded transactions so that I can review my spending history at a glance.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all stored Transactions sorted by insertion order (oldest first), showing each Transaction's item name (up to 100 characters), amount (formatted to 2 decimal places with currency symbol), and category label.
2. WHILE the number of Transactions exceeds the visible viewport area of the list container, THE Transaction_List SHALL be scrollable vertically within its container without causing horizontal overflow or layout shift in any sibling or parent element.
3. WHEN a new Transaction is added, THE Transaction_List SHALL update to show the new entry at the bottom of the list within 300 milliseconds without requiring a page reload.
4. THE Transaction_List SHALL render exactly one delete button per Transaction entry, visible without requiring any hover or interaction to reveal it.
5. WHEN the user clicks the delete button for a Transaction, THE App SHALL remove that Transaction from the Transaction_List and from Local_Storage within 300 milliseconds, and the remaining Transactions SHALL retain their original insertion order.
6. IF the Transaction_List contains no Transactions, THEN THE Transaction_List SHALL display a text message indicating that no transactions have been recorded yet.

---

### Requirement 3: Total Balance Display

**User Story:** As a user, I want to see my total spending balance at the top of the page so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display the Balance — the sum of all Transaction amounts — at the top of the page, above all other page content.
2. THE App SHALL display the Balance as a numeric value rounded to 2 decimal places.
3. WHEN a Transaction is added, THE App SHALL recalculate and update the Balance display within 100 milliseconds.
4. WHEN a Transaction is deleted, THE App SHALL recalculate and update the Balance display within 100 milliseconds.
5. WHEN no Transactions exist, THE App SHALL display a Balance of 0.00.
6. IF the Balance is negative, THEN THE App SHALL display the Balance with a leading minus sign (e.g., -50.00).

---

### Requirement 4: Spending Distribution Chart

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand where my money is going visually.

#### Acceptance Criteria

1. THE Chart SHALL render as a pie chart displaying the proportional spending per Category, where each slice represents one Category's total Transaction amounts as a percentage of all Transaction amounts combined.
2. THE Chart SHALL display a legend mapping each Category label to its corresponding slice.
3. WHEN a Transaction is added, THE Chart SHALL update automatically to reflect the new spending distribution without requiring a page reload.
4. WHEN a Transaction is deleted, THE Chart SHALL update automatically to reflect the revised spending distribution without requiring a page reload.
5. WHEN no Transactions exist, THE Chart SHALL render a placeholder state displaying a text label indicating no data is available, with no pie slices shown.
6. THE App SHALL load Chart.js from a CDN to render the Chart, requiring no local build step or package manager.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved between browser sessions so that I do not lose my data when I close or refresh the page.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE App SHALL serialize the full Transaction_List to JSON and write it to Local_Storage under a key that remains constant across all sessions.
2. WHEN a Transaction is deleted, THE App SHALL serialize the updated Transaction_List to JSON and overwrite the existing Local_Storage entry under the same constant key.
3. WHEN the App initializes on page load, THE App SHALL read the Transaction_List from Local_Storage, deserialize the JSON value, and restore all previously saved Transactions to the UI within 500 milliseconds.
4. IF Local_Storage is unavailable or returns a malformed JSON value on page load, THEN THE App SHALL initialize with an empty Transaction_List and SHALL NOT throw an uncaught error.
5. IF the serialized Transaction_List exceeds Local_Storage capacity during a write operation, THEN THE App SHALL retain the existing Transaction_List in Local_Storage unchanged and SHALL display an error message indicating that the save operation failed.
6. WHEN the App initializes on page load and Local_Storage contains a valid JSON array of zero Transactions, THE App SHALL initialize with an empty Transaction_List and display the empty state UI without error.

---

### Requirement 6: Single-File Architecture Constraints

**User Story:** As a developer, I want the project to follow a strict single-file-per-type structure so that the codebase stays clean and maintainable.

#### Acceptance Criteria

1. THE App SHALL contain exactly one CSS file located at `css/style.css` for all styling, with no other `.css` files present anywhere in the project directory.
2. THE App SHALL contain exactly one JavaScript file located at `js/app.js` for all application logic, with no other `.js` files present anywhere in the project directory beyond external CDN references.
3. THE App SHALL be structured as a standard HTML file (`index.html`) that references `css/style.css` via a `<link>` element and `js/app.js` via a `<script>` element, with no additional local stylesheet or script file references.
4. IF `index.html` contains any inline `<style>` blocks or inline `<script>` blocks with application logic, THEN THE App SHALL be considered non-compliant with the single-file architecture constraint.

---

### Requirement 7: Browser Compatibility and Performance

**User Story:** As a user, I want the app to load fast and work reliably in any modern browser so that I can use it anywhere without setup.

#### Acceptance Criteria

1. THE App SHALL function without JavaScript errors, render all UI components (Input_Form, Transaction_List, Balance, and Chart), and respond to user interactions in the current stable release of Chrome, Firefox, Edge, and Safari using only standard browser APIs.
2. WHEN the user interacts with the Input_Form, Transaction_List, Balance, or Chart, THE App SHALL reflect changes within 100ms of the triggering action.
3. THE App SHALL load and render the complete initial UI, including the Input_Form, Transaction_List, Balance, and Chart, in under 2 seconds on a connection with a download speed of at least 10 Mbps.
4. THE App SHALL use only Vanilla JavaScript (no frontend frameworks such as React, Vue, or Angular) for all application logic.
