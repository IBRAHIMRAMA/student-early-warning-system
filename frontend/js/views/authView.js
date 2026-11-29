import { api } from '../api.js';

const TOKEN_KEY = 'studentrisk_token';
const ADVISOR_KEY = 'studentrisk_advisor';

export function getSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawAdvisor = localStorage.getItem(ADVISOR_KEY);
  if (!token || !rawAdvisor || rawAdvisor === 'undefined') return null;
  try {
    return { token, advisor: JSON.parse(rawAdvisor) };
  } catch {
    return null;
  }
}

export function saveSession(token, advisor) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADVISOR_KEY, JSON.stringify(advisor));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADVISOR_KEY);
}

export function updateSidebarAdvisor(advisor) {
  if (!advisor) return;
  const nameEl = document.getElementById('sidebar-advisor-name');
  const emailEl = document.getElementById('sidebar-advisor-email');
  const avatarEl = document.getElementById('sidebar-avatar');

  if (nameEl) nameEl.textContent = advisor.name || 'Academic Advisor';
  if (emailEl) emailEl.textContent = advisor.email || 'advisor@university.edu';
  if (avatarEl) {
    avatarEl.textContent = (advisor.name || 'A').trim().charAt(0).toUpperCase();
  }
}

export function initAuthView(onLoginSuccess, onLogout) {
  let mode = 'login';

  const tabSignIn = document.getElementById('tab-signin');
  const tabRegister = document.getElementById('tab-register');
  const headingEl = document.getElementById('auth-heading');
  const subheadingEl = document.getElementById('auth-subheading');

  const form = document.getElementById('login-form');
  const registerFields = document.getElementById('register-fields');
  const nameInput = document.getElementById('register-name');
  const deptInput = document.getElementById('register-department');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');

  const fillDemoBtn = document.getElementById('fill-demo-btn');
  const errorEl = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit-btn');
  const submitBtnText = submitBtn.querySelector('span');
  const logoutBtn = document.getElementById('logout-btn');

  function setMode(nextMode) {
    mode = nextMode;
    errorEl.classList.add('hidden');

    if (mode === 'login') {
      tabSignIn.className = 'flex-1 py-2 text-xs font-semibold rounded-lg bg-white text-navy-900 shadow-sm transition';
      tabRegister.className = 'flex-1 py-2 text-xs font-semibold rounded-lg text-slate-500 hover:text-navy-900 transition';
      headingEl.textContent = 'Advisor Sign In';
      subheadingEl.textContent = 'Sign in with your university advisor credentials to access the dashboard.';
      registerFields.classList.add('hidden');
      nameInput.required = false;
      fillDemoBtn.classList.remove('hidden');
      submitBtnText.textContent = 'Sign In to Dashboard';
    } else {
      tabRegister.className = 'flex-1 py-2 text-xs font-semibold rounded-lg bg-white text-navy-900 shadow-sm transition';
      tabSignIn.className = 'flex-1 py-2 text-xs font-semibold rounded-lg text-slate-500 hover:text-navy-900 transition';
      headingEl.textContent = 'Create Advisor Account';
      subheadingEl.textContent = 'Register a new university advisor account to monitor student cohorts.';
      registerFields.classList.remove('hidden');
      nameInput.required = true;
      fillDemoBtn.classList.add('hidden');
      submitBtnText.textContent = 'Create Account & Continue';
    }
  }

  tabSignIn.addEventListener('click', () => setMode('login'));
  tabRegister.addEventListener('click', () => setMode('register'));

  fillDemoBtn.addEventListener('click', () => {
    emailInput.value = 'advisor@university.edu';
    passwordInput.value = 'Advisor@2026';
    errorEl.classList.add('hidden');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtnText.textContent = mode === 'login' ? 'Signing in...' : 'Creating account...';

    try {
      const data =
        mode === 'login'
          ? await api.login(emailInput.value.trim(), passwordInput.value)
          : await api.register({
              name: nameInput.value.trim(),
              department: deptInput.value.trim() || 'Computer Science',
              email: emailInput.value.trim(),
              password: passwordInput.value,
            });

      const advisor = data.user || data.advisor;
      if (!data.token || !advisor) {
        throw new Error('Invalid authentication response from server.');
      }
      saveSession(data.token, advisor);
      updateSidebarAdvisor(advisor);
      onLoginSuccess(data);
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtnText.textContent =
        mode === 'login' ? 'Sign In to Dashboard' : 'Create Account & Continue';
    }
  });

  logoutBtn.addEventListener('click', () => {
    clearSession();
    onLogout();
  });
}