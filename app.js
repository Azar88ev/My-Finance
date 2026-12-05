// ===== Main Application =====

const App = {
  debtDirection: 'owe', // for personal debt form

  async init() {
    await openDB();
    this.bindNavigation();
    this.navigate('dashboard');

    // Register service worker for PWA
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(console.warn);
    }
  },

  bindNavigation() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const screen = btn.dataset.screen;
        this.navigate(screen);
      });
    });
  },

  async navigate(screen) {
    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.screen === screen);
    });

    const titleEl = document.getElementById('page-title');
    const actionBtn = document.getElementById('header-action');
    const main = document.getElementById('main-content');

    // Titles
    const titles = {
      dashboard: 'My Finance',
      expenses: 'Expenses',
      debts: 'Debts',
      savings: 'Savings',
      more: 'Reports & More'
    };
    titleEl.textContent = titles[screen] || 'My Finance';

    // Header action button
    if (screen === 'expenses') {
      actionBtn.style.display = 'flex';
      actionBtn.textContent = '+';
      actionBtn.onclick = () => this.openAddExpense();
    } else if (screen === 'debts') {
      actionBtn.style.display = 'flex';
      actionBtn.textContent = '+';
      actionBtn.onclick = () => this.openAddPersonalDebt();
    } else {
      actionBtn.style.display = 'none';
    }

    // Render screen
    let html = '';
    try {
      switch (screen) {
        case 'dashboard':
          html = await UI.renderDashboard();
          break;
        case 'expenses':
          html = await UI.renderExpenses();
          break;
        case 'debts':
          html = await UI.renderDebts();
          break;
        case 'savings':
          html = await UI.renderSavings();
          break;
        case 'more':
          html = await UI.renderMore();
          break;
        default:
          html = await UI.renderDashboard();
      }
    } catch (err) {
      console.error(err);
      html = `<div class="empty-state"><div>Something went wrong</div></div>`;
    }

    main.innerHTML = html;
    this.currentScreen = screen;
    window.scrollTo(0, 0);
  },

  // ===== Modals =====
  openModal(html) {
    const root = document.getElementById('modal-root');
    root.innerHTML = html;
  },

  closeModal(event) {
    if (event && event.target !== event.currentTarget) return;
    document.getElementById('modal-root').innerHTML = '';
  },

  openAddExpense() {
    this.openModal(UI.renderAddExpenseModal());
  },

  openAddIncome() {
    this.openModal(UI.renderAddIncomeModal());
  },

  openAddPersonalDebt() {
    this.debtDirection = 'owe';
    this.openModal(UI.renderAddPersonalDebtModal());
  },

  openAddDebt() {
    this.openModal(UI.renderAddDebtModal());
  },

  openAddSaving(type = 'goal') {
    this.openModal(UI.renderAddSavingModal(type));
  },

  setDebtDirection(dir) {
    this.debtDirection = dir;
    document.getElementById('debt-dir-owe').classList.toggle('active', dir === 'owe');
    document.getElementById('debt-dir-owed').classList.toggle('active', dir === 'owed');
  },

  // ===== Save Actions =====
  async saveExpense() {
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const category = document.getElementById('expense-category').value;
    const date = document.getElementById('expense-date').value;
    const notes = document.getElementById('expense-notes').value;

    if (!amount || amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    const month = date.substring(0, 7);

    await DB.addExpense({
      amount,
      category,
      date,
      month,
      notes,
      createdAt: new Date().toISOString()
    });

    this.closeModal();
    showToast('Expense added', 'success');
    this.navigate(this.currentScreen);
  },

  async saveIncome() {
    const amount = parseFloat(document.getElementById('income-amount').value);
    const source = document.getElementById('income-source').value;
    const date = document.getElementById('income-date').value;
    const notes = document.getElementById('income-notes').value;

    if (!amount || amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    const month = date.substring(0, 7);

    await DB.addIncome({
      amount,
      source,
      date,
      month,
      notes,
      createdAt: new Date().toISOString()
    });

    this.closeModal();
    showToast('Income added', 'success');
    this.navigate(this.currentScreen);
  },

  async savePersonalDebt() {
    const personName = document.getElementById('pd-name').value.trim();
    const amount = parseFloat(document.getElementById('pd-amount').value);
    const date = document.getElementById('pd-date').value;
    const expected = document.getElementById('pd-expected').value;
    const reason = document.getElementById('pd-reason').value.trim();

    if (!personName) {
      showToast('Please enter person name', 'error');
      return;
    }
    if (!amount || amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    await DB.addPersonalDebt({
      direction: this.debtDirection,
      personName,
      amount,
      date,
      expectedDate: expected || null,
      reason,
      payments: [],
      status: 'pending',
      createdAt: new Date().toISOString()
    });

    this.closeModal();
    showToast('Personal debt saved', 'success');
    this.navigate('debts');
  },

  async saveDebt() {
    const type = document.getElementById('debt-type').value;
    const name = document.getElementById('debt-name').value.trim();
    const amount = parseFloat(document.getElementById('debt-amount').value);
    const dueDate = document.getElementById('debt-due').value;
    const notes = document.getElementById('debt-notes').value.trim();

    if (!amount || amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    await DB.addDebt({
      type,
      name: name || getDebtType(type).name,
      amount,
      remaining: amount,
      dueDate: dueDate || null,
      notes,
      createdAt: new Date().toISOString()
    });

    this.closeModal();
    showToast('Debt added', 'success');
    this.navigate('debts');
  },

  async saveSaving(type) {
    const target = parseFloat(document.getElementById('saving-target').value);
    const current = parseFloat(document.getElementById('saving-current').value) || 0;
    let name = 'Emergency Fund';

    if (type === 'goal') {
      name = document.getElementById('saving-name').value.trim();
      if (!name) {
        showToast('Please enter a goal name', 'error');
        return;
      }
    }

    if (!target || target <= 0) {
      showToast('Please enter a valid target amount', 'error');
      return;
    }

    await DB.addSaving({
      type,
      name,
      target,
      current,
      createdAt: new Date().toISOString()
    });

    this.closeModal();
    showToast(type === 'emergency' ? 'Emergency fund created' : 'Goal added', 'success');
    this.navigate('savings');
  },

  // ===== Personal Debt Detail =====
  async openPersonalDebtDetail(id) {
    const debt = await getByIdHelper('personalDebts', id);
    if (!debt) return;

    const remaining = calculateRemaining(debt.amount, debt.payments || []);
    const statusClass = debt.status === 'partial' ? 'partial' : debt.status === 'settled' ? 'settled' : 'pending';
    const statusText = debt.status === 'partial' ? 'Partially Paid' : debt.status === 'settled' ? 'Fully Settled' : 'Pending';

    const paymentsHtml = (debt.payments || []).map(p => `
      <div class="list-item">
        <div class="list-content">
          <div class="list-title">${formatAED(p.amount)}</div>
          <div class="list-subtitle">${formatDate(p.date)}</div>
        </div>
      </div>
    `).join('') || '<div class="text-secondary text-sm">No payments recorded yet</div>';

    const html = `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Debt Details</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          <div class="card" style="text-align:center;margin-bottom:16px">
            <div class="card-title">${debt.personName}</div>
            <div class="card-value teal">${formatAED(remaining)}</div>
            <div class="mt-8"><span class="badge ${statusClass}">${statusText}</span></div>
          </div>

          <div class="card">
            <div class="list-item">
              <div class="list-content"><div class="list-subtitle">Original Amount</div></div>
              <div class="list-right"><div class="list-amount">${formatAED(debt.amount)}</div></div>
            </div>
            <div class="list-item">
              <div class="list-content"><div class="list-subtitle">Date</div></div>
              <div class="list-right"><div class="list-amount">${formatDate(debt.date)}</div></div>
            </div>
            ${debt.expectedDate ? `
              <div class="list-item">
                <div class="list-content"><div class="list-subtitle">Expected Date</div></div>
                <div class="list-right"><div class="list-amount">${formatDate(debt.expectedDate)}</div></div>
              </div>
            ` : ''}
            ${debt.reason ? `
              <div class="list-item">
                <div class="list-content">
                  <div class="list-subtitle">Reason</div>
                  <div class="list-title mt-8">${debt.reason}</div>
                </div>
              </div>
            ` : ''}
          </div>

          <div class="section-title mt-16 mb-8">Payment History</div>
          <div class="card">
            ${paymentsHtml}
          </div>

          ${debt.status !== 'settled' ? `
            <button class="btn btn-primary mt-16" onclick="App.recordPayment(${debt.id})">Record Payment</button>
          ` : ''}
          <button class="btn btn-danger mt-8" onclick="App.deletePersonalDebt(${debt.id})">Delete</button>
        </div>
      </div>
    `;
    this.openModal(html);
  },

  async recordPayment(id) {
    const amountStr = prompt('Enter payment amount (AED):');
    if (!amountStr) return;
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      showToast('Invalid amount', 'error');
      return;
    }

    const debt = await getByIdHelper('personalDebts', id);
    if (!debt) return;

    debt.payments = debt.payments || [];
    debt.payments.push({
      amount,
      date: todayISO()
    });

    const remaining = calculateRemaining(debt.amount, debt.payments);
    if (remaining <= 0) {
      debt.status = 'settled';
    } else if (debt.payments.length > 0) {
      debt.status = 'partial';
    }

    await DB.updatePersonalDebt(debt);
    this.closeModal();
    showToast('Payment recorded', 'success');
    this.navigate('debts');
  },

  async deletePersonalDebt(id) {
    if (!confirm('Delete this personal debt record?')) return;
    await DB.deletePersonalDebt(id);
    this.closeModal();
    showToast('Deleted', 'success');
    this.navigate('debts');
  },

  // ===== Tab switching for personal debts =====
  async switchPersonalTab(direction) {
    document.querySelectorAll('#personal-debt-tabs .tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === direction);
    });

    const debts = await DB.getAllPersonalDebts();
    const listEl = document.getElementById('personal-debt-list');
    if (listEl) {
      listEl.innerHTML = UI.renderPersonalDebtList(debts, direction);
    }
  },

  // ===== Month Navigation =====
  async changeExpenseMonth(delta) {
    const current = this.currentMonth || getCurrentMonth();
    this.currentMonth = shiftMonth(current, delta);
    const main = document.getElementById('main-content');
    main.innerHTML = await UI.renderExpenses(this.currentMonth);
  },

  // ===== Delete Expense =====
  async deleteExpense(id) {
    if (!confirm('Delete this expense?')) return;
    await DB.deleteExpense(id);
    showToast('Expense deleted', 'success');
    this.navigate('expenses');
  },

  // ===== Add money to Savings =====
  async addToSaving(id) {
    const amountStr = prompt('How much would you like to add (AED)?');
    if (!amountStr) return;
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      showToast('Invalid amount', 'error');
      return;
    }

    const savings = await DB.getAllSavings();
    const goal = savings.find(s => s.id === id);
    if (!goal) return;

    goal.current = Number(goal.current || 0) + amount;
    await DB.updateSaving(goal);
    showToast(`Added ${formatAED(amount)}`, 'success');
    this.navigate('savings');
  },

  // ===== Set Budgets =====
  async openSetBudget() {
    const budgets = await DB.getAllBudgets();
    const budgetMap = {};
    budgets.forEach(b => budgetMap[b.category] = b.limit);

    const rows = CATEGORIES.map(c => `
      <div class="form-group">
        <label class="form-label">${c.icon} ${c.name}</label>
        <input type="number" class="form-input" id="budget-${c.id}" 
               value="${budgetMap[c.id] || ''}" placeholder="No limit" inputmode="decimal" />
      </div>
    `).join('');

    const html = `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Budget Limits</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>
          <p class="text-secondary text-sm mb-8">Set monthly spending limits. Leave empty for no limit.</p>
          ${rows}
          <button class="btn btn-primary" onclick="App.saveBudgets()">Save Budgets</button>
        </div>
      </div>
    `;
    this.openModal(html);
  },

  async saveBudgets() {
    for (const c of CATEGORIES) {
      const val = document.getElementById(`budget-${c.id}`).value;
      const limit = parseFloat(val);
      if (limit && limit > 0) {
        await DB.setBudget({ category: c.id, limit });
      }
    }
    this.closeModal();
    showToast('Budgets saved', 'success');
    this.navigate('more');
  },

  // ===== Credit Debt Detail + Payment =====
  async openDebtDetail(id) {
    const debt = await getByIdHelper('debts', id);
    if (!debt) return;

    const type = getDebtType(debt.type);
    const remaining = debt.remaining != null ? debt.remaining : debt.amount;

    const html = `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Debt Details</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          <div class="card" style="text-align:center;margin-bottom:16px">
            <div class="card-title">${debt.name || type.name}</div>
            <div class="card-value orange">${formatAED(remaining)}</div>
            <div class="text-sm text-secondary mt-8">${type.name}</div>
          </div>

          <div class="card">
            <div class="list-item">
              <div class="list-content"><div class="list-subtitle">Original / Outstanding</div></div>
              <div class="list-right"><div class="list-amount">${formatAED(debt.amount)}</div></div>
            </div>
            ${debt.dueDate ? `
              <div class="list-item">
                <div class="list-content"><div class="list-subtitle">Next Due Date</div></div>
                <div class="list-right"><div class="list-amount">${formatDate(debt.dueDate)}</div></div>
              </div>
            ` : ''}
            ${debt.notes ? `
              <div class="list-item">
                <div class="list-content">
                  <div class="list-subtitle">Notes</div>
                  <div class="list-title mt-8">${debt.notes}</div>
                </div>
              </div>
            ` : ''}
          </div>

          <button class="btn btn-primary mt-16" onclick="App.recordCreditPayment(${debt.id})">Record Payment</button>
          <button class="btn btn-danger mt-8" onclick="App.deleteCreditDebt(${debt.id})">Delete</button>
        </div>
      </div>
    `;
    this.openModal(html);
  },

  async recordCreditPayment(id) {
    const amountStr = prompt('Enter payment amount (AED):');
    if (!amountStr) return;
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      showToast('Invalid amount', 'error');
      return;
    }

    const debt = await getByIdHelper('debts', id);
    if (!debt) return;

    const current = debt.remaining != null ? Number(debt.remaining) : Number(debt.amount);
    debt.remaining = Math.max(0, current - amount);
    await DB.updateDebt(debt);

    this.closeModal();
    showToast('Payment recorded', 'success');
    this.navigate('debts');
  },

  async deleteCreditDebt(id) {
    if (!confirm('Delete this debt record?')) return;
    await DB.deleteDebt(id);
    this.closeModal();
    showToast('Deleted', 'success');
    this.navigate('debts');
  },

  // ===== Export =====
  async exportData() {
    const [income, expenses, debts, personalDebts, savings] = await Promise.all([
      DB.getAllIncome(),
      DB.getAllExpenses(),
      DB.getAllDebts(),
      DB.getAllPersonalDebts(),
      DB.getAllSavings()
    ]);

    const data = {
      exportedAt: new Date().toISOString(),
      income,
      expenses,
      debts,
      personalDebts,
      savings
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-finance-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported', 'success');
  }
};

// Start the app
document.addEventListener('DOMContentLoaded', () => App.init());
