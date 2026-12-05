// ===== IndexedDB Database Layer =====
const DB_NAME = 'MyFinanceDB';
const DB_VERSION = 1;

let db = null;

const STORES = {
  income: 'income',
  expenses: 'expenses',
  debts: 'debts',          // credit cards, loans, tabby
  personalDebts: 'personalDebts',
  savings: 'savings',
  budgets: 'budgets',
  settings: 'settings'
};

function openDB() {
  return new Promise((resolve, reject) => {
    if (db) return resolve(db);

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      // Income
      if (!database.objectStoreNames.contains(STORES.income)) {
        const store = database.createObjectStore(STORES.income, { keyPath: 'id', autoIncrement: true });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('month', 'month', { unique: false });
      }

      // Expenses
      if (!database.objectStoreNames.contains(STORES.expenses)) {
        const store = database.createObjectStore(STORES.expenses, { keyPath: 'id', autoIncrement: true });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('month', 'month', { unique: false });
      }

      // Debts (credit cards, loans, installments)
      if (!database.objectStoreNames.contains(STORES.debts)) {
        const store = database.createObjectStore(STORES.debts, { keyPath: 'id', autoIncrement: true });
        store.createIndex('type', 'type', { unique: false });
        store.createIndex('dueDate', 'dueDate', { unique: false });
      }

      // Personal Debts (I owe / Owed to me)
      if (!database.objectStoreNames.contains(STORES.personalDebts)) {
        const store = database.createObjectStore(STORES.personalDebts, { keyPath: 'id', autoIncrement: true });
        store.createIndex('direction', 'direction', { unique: false }); // 'owe' or 'owed'
        store.createIndex('status', 'status', { unique: false });
      }

      // Savings Goals
      if (!database.objectStoreNames.contains(STORES.savings)) {
        database.createObjectStore(STORES.savings, { keyPath: 'id', autoIncrement: true });
      }

      // Budgets
      if (!database.objectStoreNames.contains(STORES.budgets)) {
        const store = database.createObjectStore(STORES.budgets, { keyPath: 'category' });
      }

      // Settings
      if (!database.objectStoreNames.contains(STORES.settings)) {
        database.createObjectStore(STORES.settings, { keyPath: 'key' });
      }
    };
  });
}

// Generic CRUD helpers
async function add(storeName, data) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.add(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function update(storeName, data) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function remove(storeName, id) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function getAll(storeName) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function getById(storeName, id) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getByIndex(storeName, indexName, value) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

// Convenience methods
const DB = {
  // Income
  addIncome: (data) => add(STORES.income, data),
  updateIncome: (data) => update(STORES.income, data),
  deleteIncome: (id) => remove(STORES.income, id),
  getAllIncome: () => getAll(STORES.income),
  getIncomeByMonth: (month) => getByIndex(STORES.income, 'month', month),

  // Expenses
  addExpense: (data) => add(STORES.expenses, data),
  updateExpense: (data) => update(STORES.expenses, data),
  deleteExpense: (id) => remove(STORES.expenses, id),
  getAllExpenses: () => getAll(STORES.expenses),
  getExpensesByMonth: (month) => getByIndex(STORES.expenses, 'month', month),
  getExpensesByCategory: (cat) => getByIndex(STORES.expenses, 'category', cat),

  // Debts (cards, loans, tabby)
  addDebt: (data) => add(STORES.debts, data),
  updateDebt: (data) => update(STORES.debts, data),
  deleteDebt: (id) => remove(STORES.debts, id),
  getAllDebts: () => getAll(STORES.debts),

  // Personal Debts
  addPersonalDebt: (data) => add(STORES.personalDebts, data),
  updatePersonalDebt: (data) => update(STORES.personalDebts, data),
  deletePersonalDebt: (id) => remove(STORES.personalDebts, id),
  getAllPersonalDebts: () => getAll(STORES.personalDebts),
  getPersonalDebtsByDirection: (dir) => getByIndex(STORES.personalDebts, 'direction', dir),

  // Savings
  addSaving: (data) => add(STORES.savings, data),
  updateSaving: (data) => update(STORES.savings, data),
  deleteSaving: (id) => remove(STORES.savings, id),
  getAllSavings: () => getAll(STORES.savings),

  // Budgets
  setBudget: (data) => update(STORES.budgets, data),
  getAllBudgets: () => getAll(STORES.budgets),

  // Settings
  setSetting: (key, value) => update(STORES.settings, { key, value }),
  getSetting: async (key) => {
    const result = await getById(STORES.settings, key);
    return result ? result.value : null;
  }
};

// Initialize DB on load
openDB().catch(console.error);
