// ===== Utility Functions =====

const CATEGORIES = [
  { id: 'food', name: 'Food & Dining', icon: '🍔', color: '#F97316' },
  { id: 'groceries', name: 'Groceries', icon: '🛒', color: '#22C55E' },
  { id: 'rent', name: 'Rent', icon: '🏠', color: '#3B82F6' },
  { id: 'transport', name: 'Transport', icon: '🚗', color: '#8B5CF6' },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', color: '#EC4899' },
  { id: 'family', name: 'Family', icon: '👨‍👩‍👧‍👦', color: '#14B8A6' },
  { id: 'utilities', name: 'Utilities', icon: '💡', color: '#EAB308' },
  { id: 'health', name: 'Health', icon: '🏥', color: '#EF4444' },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', color: '#A855F7' },
  { id: 'other', name: 'Other', icon: '📦', color: '#6B7280' }
];

const DEBT_TYPES = [
  { id: 'credit_card', name: 'Credit Card', icon: '💳' },
  { id: 'personal_loan', name: 'Personal Loan', icon: '🏦' },
  { id: 'tabby', name: 'Tabby / Installments', icon: '📅' },
  { id: 'other_loan', name: 'Other Loan', icon: '📝' }
];

const INCOME_SOURCES = [
  { id: 'salary', name: 'Salary', icon: '💼' },
  { id: 'freelance', name: 'Freelance', icon: '💻' },
  { id: 'bonus', name: 'Bonus', icon: '🎁' },
  { id: 'investment', name: 'Investment', icon: '📈' },
  { id: 'other', name: 'Other', icon: '💰' }
];

function formatAED(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return 'AED 0';
  const num = Number(amount);
  return 'AED ' + num.toLocaleString('en-AE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthLabel(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-');
  const date = new Date(y, m - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function calculateRemaining(original, payments = []) {
  const paid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  return Math.max(0, Number(original) - paid);
}

function getCategory(id) {
  return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

function getDebtType(id) {
  return DEBT_TYPES.find(t => t.id === id) || DEBT_TYPES[DEBT_TYPES.length - 1];
}

function getIncomeSource(id) {
  return INCOME_SOURCES.find(s => s.id === id) || INCOME_SOURCES[INCOME_SOURCES.length - 1];
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Simple toast notification
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%);
    background: ${type === 'success' ? '#22C55E' : type === 'error' ? '#EF4444' : '#1A1D24'};
    color: white;
    padding: 12px 24px;
    border-radius: 12px;
    font-size: 0.9rem;
    font-weight: 500;
    z-index: 999;
    box-shadow: 0 8px 30px rgba(0,0,0,0.4);
    animation: fadeIn 0.25s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 2200);
}
