const API = '/items';
const form = document.getElementById('form');
const tbody = document.getElementById('tbody');
const idField = document.getElementById('id');
const submitBtn = form.querySelector('button[type="submit"]');
let isSubmitting = false;

const translations = {
  ru: {
    brand: "Банковские транзакции",
    newTransaction: "Новая транзакция",
    editTransaction: "Редактирование транзакции",
    amount: "Сумма операции",
    type: "Тип операции",
    status: "Статус",
    source: "Счет списания",
    target: "Счет зачисления",
    date: "Дата и время",
    description: "Описание",
    clear: "Очистить",
    save: "Сохранить транзакцию",
    history: "История транзакций",
    id: "ID",
    actions: "Действия",
    loginTitle: "Вход в систему",
    login: "Логин",
    password: "Пароль",
    loginBtn: "Войти",
    logout: "Выйти",
    types: { DEPOSIT:"Пополнение", WITHDRAWAL:"Снятие", TRANSFER:"Перевод", PAYMENT:"Оплата" },
    statuses: { COMPLETED:"Завершена", PENDING:"В обработке", FAILED:"Ошибка", CANCELLED:"Отменена" }
  },
  en: {
    brand: "Banking Transactions",
    newTransaction: "New transaction",
    editTransaction: "Edit transaction",
    amount: "Amount",
    type: "Transaction type",
    status: "Status",
    source: "Source account",
    target: "Target account",
    date: "Date & time",
    description: "Description",
    clear: "Clear",
    save: "Save transaction",
    history: "Transaction history",
    id: "ID",
    actions: "Actions",
    loginTitle: "Sign in",
    login: "Login",
    password: "Password",
    loginBtn: "Sign in",
    logout: "Log out",
    types: { DEPOSIT:"Deposit", WITHDRAWAL:"Withdrawal", TRANSFER:"Transfer", PAYMENT:"Payment" },
    statuses: { COMPLETED:"Completed", PENDING:"Pending", FAILED:"Failed", CANCELLED:"Cancelled" }
  },
  kk: {
    brand: "Банктік транзакциялар",
    newTransaction: "Жаңа транзакция",
    editTransaction: "Транзакцияны өңдеу",
    amount: "Операция сомасы",
    type: "Операция түрі",
    status: "Мәртебесі",
    source: "Шығару шоты",
    target: "Есептеу шоты",
    date: "Күні мен уақыты",
    description: "Сипаттамасы",
    clear: "Тазарту",
    save: "Транзакцияны сақтау",
    history: "Транзакциялар тарихы",
    id: "ID",
    actions: "Әрекеттер",
    loginTitle: "Жүйеге кіру",
    login: "Логин",
    password: "Құпия сөз",
    loginBtn: "Кіру",
    logout: "Шығу",
    types: { DEPOSIT:"Толықтыру", WITHDRAWAL:"Алу", TRANSFER:"Аударым", PAYMENT:"Төлем" },
    statuses: { COMPLETED:"Аяқталды", PENDING:"Күтуде", FAILED:"Қате", CANCELLED:"Бас тартылды" }
  }
};

let currentLang = localStorage.getItem('lang') || 'ru';

function applyTranslations() {
  const dict = translations[currentLang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('#transaction_type option').forEach(opt => {
    opt.textContent = dict.types[opt.value] || opt.value;
  });
  document.querySelectorAll('#status option').forEach(opt => {
    opt.textContent = dict.statuses[opt.value] || opt.value;
  });
  document.getElementById('lang-select').value = currentLang;
}

function showToast(msg, kind = 'success') {
  const t = document.createElement('div');
  t.className = `toast toast-${kind}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

async function login() {
  const username = document.getElementById('login').value;
  const password = document.getElementById('password').value;
  const res = await fetch('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (res.ok) {
    const data = await res.json();
    localStorage.setItem('token', data.token);
    showToast('OK');
    document.getElementById('auth-panel').style.display = 'none';
    document.getElementById('main-app').style.display = 'block';
    load();
  } else {
    showToast('Error: invalid credentials', 'error');
  }
}

function logout() {
  localStorage.removeItem('token');
  tbody.innerHTML = '';
  document.getElementById('auth-panel').style.display = 'flex';
  document.getElementById('main-app').style.display = 'none';
}

function getToken() { return localStorage.getItem('token'); }

async function load() {
  const token = getToken();
  if (!token) return;
  try {
    const res = await fetch(API, { headers: { 'Authorization': `Bearer ${token}` } });
    if (res.status === 401 || res.status === 403) { logout(); throw new Error('Session expired'); }
    if (!res.ok) throw new Error(await res.text());
    const items = await res.json();
    tbody.innerHTML = '';
    items.forEach(renderRow);
  } catch (e) {
    showToast('Load error: ' + e.message, 'error');
  }
}

function renderRow(t) {
  const dict = translations[currentLang];
  const typeLabel = dict.types[t.transaction_type] || t.transaction_type;
  const statusLabel = dict.statuses[t.status] || t.status;
  const statusClass = {
    COMPLETED: 'status-completed',
    PENDING: 'status-pending',
    FAILED: 'status-failed',
    CANCELLED: 'status-failed'
  }[t.status] || '';

  const date = new Date(t.transaction_date).toLocaleString(
    currentLang === 'en' ? 'en-US' : 'ru-RU',
    { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
  );

  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="muted small">${String(t.id).slice(0,8)}</td>
    <td><span class="num">${Number(t.amount).toLocaleString('ru-RU', { minimumFractionDigits: 2 })}</span> <span class="muted small">${t.currency}</span></td>
    <td>${typeLabel}</td>
    <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
    <td class="num muted">${date}</td>
    <td class="text-right">
      <button class="action-btn" onclick='editItem(${JSON.stringify(t)})' title="Edit">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
      </button>
      <button class="action-btn delete" onclick='deleteItem("${t.id}")' title="Delete">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    </td>`;
  tbody.appendChild(tr);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (isSubmitting) return;
  const token = getToken();
  if (!token) return showToast('Auth required', 'error');
  isSubmitting = true;
  submitBtn.disabled = true;

  const body = {
    transaction_type: document.getElementById('transaction_type').value,
    amount: parseFloat(document.getElementById('amount').value),
    currency: document.getElementById('currency').value,
    status: document.getElementById('status').value,
    transaction_date: document.getElementById('transaction_date').value,
    description: document.getElementById('description').value.trim() || null,
    source_account: document.getElementById('source_account').value.trim() || null,
    target_account: document.getElementById('target_account').value.trim() || null
  };

  if (!body.amount || body.amount <= 0) {
    showToast('Amount must be > 0', 'error');
    isSubmitting = false; submitBtn.disabled = false; return;
  }

  const id = idField.value;
  try {
    const url = id ? `${API}/${id}` : API;
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || JSON.stringify(err.errors || []));
    }
    showToast(id ? 'Updated' : 'Created');
    form.reset(); idField.value = '';
    document.getElementById('form-title').textContent = translations[currentLang].newTransaction;
    load();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    isSubmitting = false; submitBtn.disabled = false;
  }
});

function editItem(t) {
  idField.value = t.id;
  document.getElementById('transaction_type').value = t.transaction_type;
  document.getElementById('amount').value = t.amount;
  document.getElementById('currency').value = t.currency;
  document.getElementById('status').value = t.status;
  document.getElementById('transaction_date').value = t.transaction_date.slice(0,16);
  document.getElementById('description').value = t.description || '';
  document.getElementById('source_account').value = t.source_account || '';
  document.getElementById('target_account').value = t.target_account || '';
  document.getElementById('form-title').textContent = translations[currentLang].editTransaction;
}

async function deleteItem(id) {
  const token = getToken();
  if (!token) return;
  if (!confirm('Delete transaction?')) return;
  try {
    const res = await fetch(`${API}/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok && res.status !== 404) throw new Error('Delete failed');
    showToast('Deleted');
    load();
  } catch (e) { showToast(e.message, 'error'); }
}

document.getElementById('resetBtn').onclick = () => {
  form.reset(); idField.value = '';
  document.getElementById('form-title').textContent = translations[currentLang].newTransaction;
};

let socket;
try {
  if (typeof io !== 'undefined') {
    socket = io();
    socket.on('new-transaction', () => {
      showToast('New transaction!', 'success');
      load();
    });
  }
} catch (e) { console.warn('Socket.io not connected'); }

const themeToggle = document.getElementById('theme-toggle');
if (localStorage.getItem('theme') === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
}
themeToggle?.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  if (current === 'dark') {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
  }
});

document.getElementById('lang-select').addEventListener('change', (e) => {
  currentLang = e.target.value;
  localStorage.setItem('lang', currentLang);
  applyTranslations();
  load();
});

applyTranslations();
if (getToken()) {
  document.getElementById('auth-panel').style.display = 'none';
  document.getElementById('main-app').style.display = 'block';
  load();
} else {
  document.getElementById('auth-panel').style.display = 'flex';
  document.getElementById('main-app').style.display = 'none';
}