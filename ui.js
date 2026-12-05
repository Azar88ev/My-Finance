// ===== UI Rendering =====

const UI = {
  currentScreen: 'dashboard',

  // ===== Dashboard =====
  async renderDashboard() {
    const month = getCurrentMonth();
    const [incomes, expenses, debts, personalDebts] = await Promise.all([
      DB.getIncomeByMonth(month),
      DB.getExpensesByMonth(month),
      DB.getAllDebts(),
      DB.getAllPersonalDebts()
    ]);

    const totalIncome = incomes.reduce((s, i) => s + Number(i.amount), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const available = totalIncome - totalExpenses;

    // Outstanding debts (credit + personal you owe)
    const creditOutstanding = debts.reduce((s, d) => s + Number(d.remaining || d.amount), 0);
    const personalOwe = personalDebts
      .filter(d => d.direction === 'owe' && d.status !== 'settled')
      .reduce((s, d) => s + calculateRemaining(d.amount, d.payments || []), 0);
    const totalOutstanding = creditOutstanding + personalOwe;

    // Upcoming payments (next 30 days)
    const today = new Date();
    const next30 = new Date(today);
    next30.setDate(next30.getDate() + 30);

    const upcoming = [];
    debts.forEach(d => {
      if (d.dueDate) {
        const due = new Date(d.dueDate);
        if (due >= today && due <= next30) {
          upcoming.push({
            title: d.name || getDebtType(d.type).name,
            amount: d.remaining || d.amount,
            date: d.dueDate,
            icon: getDebtType(d.type).icon
          });
        }
      }
    });

    // Sort by date
    upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));

    return `
      <div class="summary-grid">
        <div class="card">
          <div class="card-title">Monthly Income</div>
          <div class="card-value green">${formatAED(totalIncome)}</div>
        </div>
        <div class="card">
          <div class="card-title">Total Expenses</div>
          <div class="card-value red">${formatAED(totalExpenses)}</div>
        </div>
        <div class="card full">
          <div class="card-title">Available Cash</div>
          <div class="card-value teal">${formatAED(available)}</div>
        </div>
      </div>

      <div class="section">
        <div class="section-header">
          <div class="section-title">Outstanding Debts</div>
          <button class="section-link" onclick="App.navigate('debts')">View all</button>
        </div>
        <div class="card">
          <div class="flex-between">
            <div>
              <div class="card-value orange" style="font-size:1.4rem">${formatAED(totalOutstanding)}</div>
              <div class="text-sm text-secondary mt-8">Credit + Personal debts</div>
            </div>
            <div style="font-size:2rem">💳</div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-header">
          <div class="section-title">Upcoming Payments</div>
        </div>
        <div class="card">
          ${upcoming.length === 0 ? `
            <div class="empty-state" style="padding:20px">
              <div class="text-secondary">No upcoming payments in next 30 days</div>
            </div>
          ` : upcoming.slice(0, 5).map(u => `
            <div class="list-item">
              <div class="list-icon" style="background:rgba(20,184,166,0.15)">${u.icon}</div>
              <div class="list-content">
                <div class="list-title">${u.title}</div>
                <div class="list-subtitle">Due ${formatShortDate(u.date)}</div>
              </div>
              <div class="list-right">
                <div class="list-amount">${formatAED(u.amount)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  // ===== Expenses =====
  async renderExpenses(month = null) {
    month = month || App.currentMonth || getCurrentMonth();
    App.currentMonth = month;

    const expenses = await DB.getExpensesByMonth(month);

    // Group by category
    const byCategory = {};
    CATEGORIES.forEach(c => byCategory[c.id] = 0);
    expenses.forEach(e => {
      byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount);
    });

    const total = expenses.reduce((s, e) => s + Number(e.amount), 0);

    const categoryRows = CATEGORIES
      .filter(c => byCategory[c.id] > 0)
      .sort((a, b) => byCategory[b.id] - byCategory[a.id])
      .map(c => {
        const amount = byCategory[c.id];
        const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
        return `
          <div class="list-item">
            <div class="list-icon" style="background:${c.color}22">${c.icon}</div>
            <div class="list-content">
              <div class="list-title">${c.name}</div>
              <div class="progress-bar">
                <div class="progress-fill" style="width:${pct}%;background:${c.color}"></div>
              </div>
            </div>
            <div class="list-right">
              <div class="list-amount">${formatAED(amount)}</div>
              <div class="text-sm text-secondary">${pct}%</div>
            </div>
          </div>
        `;
      }).join('');

    // Recent individual expenses (newest first)
    const recentRows = expenses
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 15)
      .map(e => {
        const cat = getCategory(e.category);
        return `
          <div class="list-item">
            <div class="list-icon" style="background:${cat.color}22">${cat.icon}</div>
            <div class="list-content">
              <div class="list-title">${cat.name}</div>
              <div class="list-subtitle">${formatShortDate(e.date)}${e.notes ? ' · ' + e.notes : ''}</div>
            </div>
            <div class="list-right">
              <div class="list-amount negative">${formatAED(e.amount)}</div>
              <button class="text-sm" style="color:var(--red);background:none;border:none;margin-top:4px;cursor:pointer" onclick="event.stopPropagation();App.deleteExpense(${e.id})">Delete</button>
            </div>
          </div>
        `;
      }).join('');

    return `
      <div class="flex-between mb-8">
        <div class="flex gap-8" style="align-items:center">
          <button class="icon-btn" style="width:36px;height:36px;font-size:1.1rem" onclick="App.changeExpenseMonth(-1)">‹</button>
          <div class="section-title">${getMonthLabel(month)}</div>
          <button class="icon-btn" style="width:36px;height:36px;font-size:1.1rem" onclick="App.changeExpenseMonth(1)">›</button>
        </div>
        <button class="btn btn-primary" style="width:auto;padding:10px 16px" onclick="App.openAddExpense()">
          + Add
        </button>
      </div>

      <div class="card" style="text-align:center;margin-bottom:18px">
        <div class="card-title">Total Spent</div>
        <div class="card-value red">${formatAED(total)}</div>
      </div>

      <div class="section">
        <div class="section-title mb-8">By Category</div>
        <div class="card">
          ${categoryRows || `
            <div class="empty-state">
              <div class="icon">💸</div>
              <div>No expenses this month</div>
              <button class="btn btn-primary mt-16" onclick="App.openAddExpense()">Add Expense</button>
            </div>
          `}
        </div>
      </div>

      ${expenses.length > 0 ? `
        <div class="section">
          <div class="section-title mb-8">Recent Transactions</div>
          <div class="card">
            ${recentRows}
          </div>
        </div>
      ` : ''}
    `;
  },

  // ===== Debts =====
  async renderDebts() {
    const [debts, personalDebts] = await Promise.all([
      DB.getAllDebts(),
      DB.getAllPersonalDebts()
    ]);

    const creditTotal = debts.reduce((s, d) => s + Number(d.remaining || d.amount), 0);
    const personalOweTotal = personalDebts
      .filter(d => d.direction === 'owe' && d.status !== 'settled')
      .reduce((s, d) => s + calculateRemaining(d.amount, d.payments || []), 0);
    const personalOwedTotal = personalDebts
      .filter(d => d.direction === 'owed' && d.status !== 'settled')
      .reduce((s, d) => s + calculateRemaining(d.amount, d.payments || []), 0);

    const creditRows = debts.map(d => {
      const type = getDebtType(d.type);
      return `
        <div class="list-item" onclick="App.openDebtDetail(${d.id}, 'credit')">
          <div class="list-icon" style="background:rgba(59,130,246,0.15)">${type.icon}</div>
          <div class="list-content">
            <div class="list-title">${d.name || type.name}</div>
            <div class="list-subtitle">${d.dueDate ? 'Due ' + formatShortDate(d.dueDate) : 'No due date'}</div>
          </div>
          <div class="list-right">
            <div class="list-amount">${formatAED(d.remaining || d.amount)}</div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="card" style="text-align:center;margin-bottom:18px">
        <div class="card-title">Total Outstanding</div>
        <div class="card-value orange">${formatAED(creditTotal + personalOweTotal)}</div>
      </div>

      <div class="section">
        <div class="section-header">
          <div class="section-title">Credit & Loans</div>
          <button class="section-link" onclick="App.openAddDebt()">+ Add</button>
        </div>
        <div class="card">
          ${creditRows || '<div class="empty-state" style="padding:24px"><div class="text-secondary">No credit/loans added</div></div>'}
        </div>
      </div>

      <div class="section">
        <div class="section-header">
          <div class="section-title">Personal Debts</div>
          <button class="section-link" onclick="App.openAddPersonalDebt()">+ Add</button>
        </div>

        <div class="tabs" id="personal-debt-tabs">
          <button class="tab active" data-tab="owe" onclick="App.switchPersonalTab('owe')">I Owe (${formatAED(personalOweTotal)})</button>
          <button class="tab" data-tab="owed" onclick="App.switchPersonalTab('owed')">Owed to Me (${formatAED(personalOwedTotal)})</button>
        </div>

        <div class="card" id="personal-debt-list">
          ${this.renderPersonalDebtList(personalDebts, 'owe')}
        </div>
      </div>
    `;
  },

  renderPersonalDebtList(debts, direction) {
    const filtered = debts.filter(d => d.direction === direction && d.status !== 'settled');
    if (filtered.length === 0) {
      return `<div class="empty-state" style="padding:24px"><div class="text-secondary">No active ${direction === 'owe' ? 'debts you owe' : 'amounts owed to you'}</div></div>`;
    }
    return filtered.map(d => {
      const remaining = calculateRemaining(d.amount, d.payments || []);
      const statusClass = d.status === 'partial' ? 'partial' : 'pending';
      const statusText = d.status === 'partial' ? 'Partially Paid' : 'Pending';
      return `
        <div class="list-item" onclick="App.openPersonalDebtDetail(${d.id})">
          <div class="list-icon" style="background:rgba(168,85,247,0.15)">👤</div>
          <div class="list-content">
            <div class="list-title">${d.personName}</div>
            <div class="list-subtitle">${d.reason || 'No reason'}</div>
            <span class="badge ${statusClass}">${statusText}</span>
          </div>
          <div class="list-right">
            <div class="list-amount">${formatAED(remaining)}</div>
          </div>
        </div>
      `;
    }).join('');
  },

  // ===== Savings =====
  async renderSavings() {
    const savings = await DB.getAllSavings();
    const emergency = savings.find(s => s.type === 'emergency') || null;
    const goals = savings.filter(s => s.type !== 'emergency');

    let emergencyHtml = '';
    if (emergency) {
      const pct = Math.min(100, Math.round((emergency.current / emergency.target) * 100));
      emergencyHtml = `
        <div class="card">
          <div class="flex-between">
            <div>
              <div class="card-title">Emergency Fund</div>
              <div class="card-value teal">${formatAED(emergency.current)}</div>
              <div class="text-sm text-secondary mt-8">of ${formatAED(emergency.target)} goal</div>
            </div>
            <div style="font-size:2.2rem">🛡️</div>
          </div>
          <div class="progress-bar mt-12">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="flex-between mt-12">
            <div class="text-sm text-secondary">${pct}% complete</div>
            <button class="btn btn-primary" style="width:auto;padding:8px 14px;font-size:0.85rem" onclick="App.addToSaving(${emergency.id})">+ Add Money</button>
          </div>
        </div>
      `;
    } else {
      emergencyHtml = `
        <div class="card text-center">
          <div class="empty-state" style="padding:16px">
            <div class="icon">🛡️</div>
            <div>No emergency fund yet</div>
            <button class="btn btn-primary mt-12" style="width:auto" onclick="App.openAddSaving('emergency')">Create Emergency Fund</button>
          </div>
        </div>
      `;
    }

    const goalsHtml = goals.map(g => {
      const pct = Math.min(100, Math.round((g.current / g.target) * 100));
      return `
        <div class="list-item">
          <div class="list-icon" style="background:rgba(20,184,166,0.15)">🎯</div>
          <div class="list-content">
            <div class="list-title">${g.name}</div>
            <div class="progress-bar">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="text-sm text-secondary mt-8">${formatAED(g.current)} of ${formatAED(g.target)}</div>
          </div>
          <div class="list-right">
            <div class="list-amount">${pct}%</div>
            <button class="text-sm" style="color:var(--accent);background:none;border:none;margin-top:4px;cursor:pointer" onclick="App.addToSaving(${g.id})">+ Add</button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="section">
        <div class="section-header">
          <div class="section-title">Emergency Fund</div>
        </div>
        ${emergencyHtml}
      </div>

      <div class="section">
        <div class="section-header">
          <div class="section-title">Savings Goals</div>
          <button class="section-link" onclick="App.openAddSaving('goal')">+ Add Goal</button>
        </div>
        <div class="card">
          ${goalsHtml || `
            <div class="empty-state">
              <div class="icon">🎯</div>
              <div>No savings goals yet</div>
              <button class="btn btn-primary mt-12" onclick="App.openAddSaving('goal')">Add First Goal</button>
            </div>
          `}
        </div>
      </div>
    `;
  },

  // ===== More / Reports =====
  async renderMore() {
    const month = getCurrentMonth();
    const [incomes, expenses, debts, personalDebts, budgets] = await Promise.all([
      DB.getIncomeByMonth(month),
      DB.getExpensesByMonth(month),
      DB.getAllDebts(),
      DB.getAllPersonalDebts(),
      DB.getAllBudgets()
    ]);

    const totalIncome = incomes.reduce((s, i) => s + Number(i.amount), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);

    // Category spending
    const byCategory = {};
    expenses.forEach(e => {
      byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount);
    });

    // Budget alerts
    const budgetMap = {};
    budgets.forEach(b => budgetMap[b.category] = Number(b.limit));
    const alerts = [];
    Object.entries(byCategory).forEach(([catId, spent]) => {
      const limit = budgetMap[catId];
      if (limit && limit > 0) {
        const pct = Math.round((spent / limit) * 100);
        if (pct >= 80) {
          const cat = getCategory(catId);
          alerts.push({ cat, spent, limit, pct });
        }
      }
    });

    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([catId, amount]) => {
        const cat = getCategory(catId);
        const pct = totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0;
        const limit = budgetMap[catId];
        const limitPct = limit ? Math.min(100, Math.round((amount / limit) * 100)) : null;
        return `
          <div class="list-item">
            <div class="list-icon" style="background:${cat.color}22">${cat.icon}</div>
            <div class="list-content">
              <div class="list-title">${cat.name}</div>
              <div class="progress-bar">
                <div class="progress-fill" style="width:${pct}%;background:${cat.color}"></div>
              </div>
              ${limit ? `<div class="text-sm text-secondary mt-8">Budget: ${formatAED(limit)} (${limitPct}%)</div>` : ''}
            </div>
            <div class="list-right">
              <div class="list-amount">${formatAED(amount)}</div>
            </div>
          </div>
        `;
      }).join('');

    // Upcoming payments (next 45 days)
    const today = new Date();
    const next45 = new Date(today);
    next45.setDate(next45.getDate() + 45);

    const upcoming = [];
    debts.forEach(d => {
      if (d.dueDate) {
        const due = new Date(d.dueDate);
        if (due >= today && due <= next45) {
          upcoming.push({
            title: d.name || getDebtType(d.type).name,
            amount: d.remaining || d.amount,
            date: d.dueDate,
            icon: getDebtType(d.type).icon,
            type: 'credit'
          });
        }
      }
    });
    personalDebts.filter(d => d.status !== 'settled' && d.expectedDate).forEach(d => {
      const due = new Date(d.expectedDate);
      if (due >= today && due <= next45) {
        upcoming.push({
          title: d.personName + (d.direction === 'owe' ? ' (You owe)' : ' (Owes you)'),
          amount: calculateRemaining(d.amount, d.payments || []),
          date: d.expectedDate,
          icon: '👤',
          type: 'personal'
        });
      }
    });
    upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));

    return `
      ${alerts.length > 0 ? `
        <div class="section">
          <div class="section-title mb-8">⚠️ Budget Alerts</div>
          <div class="card">
            ${alerts.map(a => `
              <div class="list-item">
                <div class="list-icon" style="background:${a.cat.color}22">${a.cat.icon}</div>
                <div class="list-content">
                  <div class="list-title">${a.cat.name}</div>
                  <div class="list-subtitle">${formatAED(a.spent)} of ${formatAED(a.limit)}</div>
                </div>
                <div class="list-right">
                  <div class="list-amount" style="color:${a.pct >= 100 ? 'var(--red)' : 'var(--orange)'}">${a.pct}%</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="section">
        <div class="section-title mb-8">This Month Overview</div>
        <div class="summary-grid">
          <div class="card">
            <div class="card-title">Income</div>
            <div class="card-value green" style="font-size:1.3rem">${formatAED(totalIncome)}</div>
          </div>
          <div class="card">
            <div class="card-title">Expenses</div>
            <div class="card-value red" style="font-size:1.3rem">${formatAED(totalExpenses)}</div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-header">
          <div class="section-title">Payment Calendar</div>
        </div>
        <div class="card">
          ${upcoming.length === 0 ? `
            <div class="empty-state" style="padding:20px">
              <div class="text-secondary">No upcoming payments in the next 45 days</div>
            </div>
          ` : upcoming.map(u => `
            <div class="list-item">
              <div class="list-icon" style="background:rgba(20,184,166,0.15)">${u.icon}</div>
              <div class="list-content">
                <div class="list-title">${u.title}</div>
                <div class="list-subtitle">Due ${formatDate(u.date)}</div>
              </div>
              <div class="list-right">
                <div class="list-amount">${formatAED(u.amount)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="section">
        <div class="section-title mb-8">Spending by Category</div>
        <div class="card">
          ${topCategories || '<div class="empty-state" style="padding:20px">No spending data yet</div>'}
        </div>
      </div>

      <div class="section">
        <div class="section-title mb-8">Budgets</div>
        <div class="card">
          <button class="btn btn-secondary" onclick="App.openSetBudget()">Set / Edit Budget Limits</button>
        </div>
      </div>

      <div class="section">
        <div class="section-title mb-8">Quick Actions</div>
        <div class="card">
          <button class="btn btn-secondary mb-8" onclick="App.openAddIncome()">+ Add Income</button>
          <button class="btn btn-secondary mb-8" onclick="App.openAddExpense()">+ Add Expense</button>
          <button class="btn btn-secondary mb-8" onclick="App.openAddPersonalDebt()">+ Add Personal Debt</button>
          <button class="btn btn-secondary" onclick="App.exportData()">Export Data (JSON)</button>
        </div>
      </div>

      <div class="section">
        <div class="card text-center text-secondary text-sm">
          My Finance • Data stays on your device<br>
          Free • Private • Offline
        </div>
      </div>
    `;
  },

  // ===== Modal: Add Expense =====
  renderAddExpenseModal() {
    const categoryOptions = CATEGORIES.map(c => 
      `<option value="${c.id}">${c.icon} ${c.name}</option>`
    ).join('');

    return `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Add Expense</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          <div class="form-group">
            <label class="form-label">Amount (AED)</label>
            <input type="number" class="form-input large" id="expense-amount" placeholder="0" inputmode="decimal" />
          </div>

          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-select" id="expense-category">
              ${categoryOptions}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" class="form-input" id="expense-date" value="${todayISO()}" />
          </div>

          <div class="form-group">
            <label class="form-label">Notes (optional)</label>
            <textarea class="form-textarea" id="expense-notes" placeholder="What was this for?"></textarea>
          </div>

          <button class="btn btn-primary" onclick="App.saveExpense()">Save Expense</button>
        </div>
      </div>
    `;
  },

  // ===== Modal: Add Income =====
  renderAddIncomeModal() {
    const sourceOptions = INCOME_SOURCES.map(s => 
      `<option value="${s.id}">${s.icon} ${s.name}</option>`
    ).join('');

    return `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Add Income</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          <div class="form-group">
            <label class="form-label">Amount (AED)</label>
            <input type="number" class="form-input large" id="income-amount" placeholder="0" inputmode="decimal" />
          </div>

          <div class="form-group">
            <label class="form-label">Source</label>
            <select class="form-select" id="income-source">
              ${sourceOptions}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" class="form-input" id="income-date" value="${todayISO()}" />
          </div>

          <div class="form-group">
            <label class="form-label">Notes (optional)</label>
            <textarea class="form-textarea" id="income-notes" placeholder="Optional notes"></textarea>
          </div>

          <button class="btn btn-primary" onclick="App.saveIncome()">Save Income</button>
        </div>
      </div>
    `;
  },

  // ===== Modal: Add Personal Debt =====
  renderAddPersonalDebtModal() {
    return `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Add Personal Debt</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          <div class="form-group">
            <label class="form-label">Type</label>
            <div class="tabs">
              <button class="tab active" id="debt-dir-owe" onclick="App.setDebtDirection('owe')">I Owe Someone</button>
              <button class="tab" id="debt-dir-owed" onclick="App.setDebtDirection('owed')">Someone Owes Me</button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Person's Name</label>
            <input type="text" class="form-input" id="pd-name" placeholder="Full name" />
          </div>

          <div class="form-group">
            <label class="form-label">Amount (AED)</label>
            <input type="number" class="form-input large" id="pd-amount" placeholder="0" inputmode="decimal" />
          </div>

          <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" class="form-input" id="pd-date" value="${todayISO()}" />
          </div>

          <div class="form-group">
            <label class="form-label">Expected Date</label>
            <input type="date" class="form-input" id="pd-expected" />
          </div>

          <div class="form-group">
            <label class="form-label">Reason / Description</label>
            <textarea class="form-textarea" id="pd-reason" placeholder="Why was this money borrowed/lent?"></textarea>
          </div>

          <button class="btn btn-primary" onclick="App.savePersonalDebt()">Save</button>
        </div>
      </div>
    `;
  },

  // ===== Modal: Add Credit/Loan Debt =====
  renderAddDebtModal() {
    const typeOptions = DEBT_TYPES.map(t => 
      `<option value="${t.id}">${t.icon} ${t.name}</option>`
    ).join('');

    return `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">Add Credit / Loan</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          <div class="form-group">
            <label class="form-label">Type</label>
            <select class="form-select" id="debt-type">${typeOptions}</select>
          </div>

          <div class="form-group">
            <label class="form-label">Name / Description</label>
            <input type="text" class="form-input" id="debt-name" placeholder="e.g. Emirates NBD Credit Card" />
          </div>

          <div class="form-group">
            <label class="form-label">Outstanding Amount (AED)</label>
            <input type="number" class="form-input large" id="debt-amount" placeholder="0" inputmode="decimal" />
          </div>

          <div class="form-group">
            <label class="form-label">Next Due Date</label>
            <input type="date" class="form-input" id="debt-due" />
          </div>

          <div class="form-group">
            <label class="form-label">Notes (optional)</label>
            <textarea class="form-textarea" id="debt-notes"></textarea>
          </div>

          <button class="btn btn-primary" onclick="App.saveDebt()">Save</button>
        </div>
      </div>
    `;
  },

  // ===== Modal: Add Saving =====
  renderAddSavingModal(type = 'goal') {
    const isEmergency = type === 'emergency';
    return `
      <div class="modal-overlay" onclick="App.closeModal(event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title">${isEmergency ? 'Emergency Fund' : 'New Savings Goal'}</div>
            <button class="modal-close" onclick="App.closeModal()">×</button>
          </div>

          ${!isEmergency ? `
            <div class="form-group">
              <label class="form-label">Goal Name</label>
              <input type="text" class="form-input" id="saving-name" placeholder="e.g. Vacation, New Phone" />
            </div>
          ` : ''}

          <div class="form-group">
            <label class="form-label">Target Amount (AED)</label>
            <input type="number" class="form-input large" id="saving-target" placeholder="0" inputmode="decimal" />
          </div>

          <div class="form-group">
            <label class="form-label">Current Amount (AED)</label>
            <input type="number" class="form-input" id="saving-current" placeholder="0" value="0" inputmode="decimal" />
          </div>

          <button class="btn btn-primary" onclick="App.saveSaving('${type}')">Save</button>
        </div>
      </div>
    `;
  },

  // ===== Personal Debt Detail =====
  async renderPersonalDebtDetail(id) {
    const debt = await DB.getById ? await getByIdHelper('personalDebts', id) : null;
    // We'll handle properly in app.js
    return ''; // Placeholder - handled in app.js
  }
};

// Helper because DB.getById is not exposed directly
async function getByIdHelper(store, id) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(store, 'readonly');
    const request = tx.objectStore(store).get(Number(id));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
