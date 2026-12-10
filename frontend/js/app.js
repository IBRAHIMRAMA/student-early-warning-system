import { api } from './api.js';
import {
  getSession,
  saveSession,
  clearSession,
  initAuthView,
  updateSidebarAdvisor,
} from './views/authView.js';
import { loadDashboardView } from './views/dashboardView.js';
import { loadStudentsView } from './views/studentsView.js';
import { loadProfileView } from './views/profileView.js';
import { initPredictView, prefillPredictForm } from './views/predictView.js';
import { loadPredictionsView } from './views/predictionsView.js';
import { loadSettingsView } from './views/settingsView.js';

const VIEW_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Real-time academic risk overview and cohort insights',
  },
  students: {
    title: 'Students Directory',
    subtitle: 'Search, filter, and inspect enrolled student risk profiles',
  },
  profile: {
    title: 'Student Profile',
    subtitle: 'Individual risk gauge, assessment history, and intervention checklist',
  },
  predict: {
    title: 'New Prediction',
    subtitle: 'Evaluate student risk live with the Random Forest ML pipeline',
  },
  predictions: {
    title: 'Prediction Results',
    subtitle: 'Historical prediction logs, risk trend analysis, and CSV export',
  },
  settings: {
    title: 'Settings & Model Info',
    subtitle: 'Advisor preferences and OULAD Random Forest evaluation metrics',
  },
};

let activeStudentId = null;

function toggleSidebarMobile(open) {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (open) {
    sidebar.classList.remove('-translate-x-full');
    backdrop.classList.remove('hidden');
  } else {
    sidebar.classList.add('-translate-x-full');
    backdrop.classList.add('hidden');
  }
}

async function refreshSystemHealth() {
  const pill = document.getElementById('system-health-pill');
  try {
    const health = await api.getHealth();
    const ok = health.status === 'ok';
    pill.className = ok
      ? 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 text-teal-700 text-xs font-medium border border-teal-200'
      : 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium border border-amber-200';
    pill.innerHTML = `
      <span class="w-2 h-2 rounded-full ${ok ? 'bg-teal-600' : 'bg-amber-500'}"></span>
      <span>${ok ? 'API · MongoDB · ML Online' : 'System Degraded'}</span>
    `;
  } catch {
    pill.className =
      'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 text-xs font-medium border border-rose-200';
    pill.innerHTML = `
      <span class="w-2 h-2 rounded-full bg-rose-600"></span>
      <span>Health Check Offline</span>
    `;
  }
}

async function navigateTo(viewName, options = {}) {
  const target = VIEW_META[viewName] ? viewName : 'dashboard';
  toggleSidebarMobile(false);

  if (options.studentId) {
    activeStudentId = options.studentId;
  }

  document.querySelectorAll('.view-section').forEach((el) => {
    el.classList.toggle('hidden', el.id !== `view-${target}`);
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === target);
  });

  document.getElementById('page-title').textContent = VIEW_META[target].title;
  document.getElementById('page-subtitle').textContent = VIEW_META[target].subtitle;

  if (target === 'profile' && activeStudentId) {
    window.location.hash = `#profile/${encodeURIComponent(activeStudentId)}`;
  } else {
    window.location.hash = `#${target}`;
  }

  if (target === 'dashboard') {
    await loadDashboardView({
      onOpenProfile: (studentId) => navigateTo('profile', { studentId }),
    });
  } else if (target === 'students') {
    await loadStudentsView({
      onOpenProfile: (studentId) => navigateTo('profile', { studentId }),
    });
  } else if (target === 'profile') {
    await loadProfileView({
      studentId: activeStudentId,
      onBackToDirectory: () => navigateTo('students'),
      onRepredict: (student) => {
        prefillPredictForm(student);
        navigateTo('predict');
      },
    });
  } else if (target === 'predict') {
    initPredictView();
  } else if (target === 'predictions') {
    await loadPredictionsView();
  } else if (target === 'settings') {
    await loadSettingsView();
  }
}

function showAppShell() {
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  const rawHash = window.location.hash.replace(/^#/, '');
  const [route, param] = rawHash.split('/');
  if (route === 'profile' && param) {
    activeStudentId = decodeURIComponent(param);
  }
  refreshSystemHealth();
  navigateTo(VIEW_META[route] ? route : 'dashboard');
}

function showLoginScreen() {
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');
  window.location.hash = '';
}

function initNavigation() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
  });

  document.querySelectorAll('[data-nav-jump]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.navJump));
  });

  document.getElementById('header-new-predict-btn').addEventListener('click', () => {
    navigateTo('predict');
  });

  document.getElementById('open-sidebar-btn').addEventListener('click', () => toggleSidebarMobile(true));
  document.getElementById('close-sidebar-btn').addEventListener('click', () => toggleSidebarMobile(false));
  document.getElementById('sidebar-backdrop').addEventListener('click', () => toggleSidebarMobile(false));

  window.addEventListener('hashchange', () => {
    if (!getSession()) return;
    const rawHash = window.location.hash.replace(/^#/, '');
    const [route, param] = rawHash.split('/');
    if (route === 'profile' && param) {
      activeStudentId = decodeURIComponent(param);
    }
    if (VIEW_META[route]) {
      navigateTo(route);
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  initNavigation();
  initPredictView();
  initAuthView(
    () => showAppShell(),
    () => showLoginScreen()
  );

  const session = getSession();
  if (!session) {
    showLoginScreen();
    return;
  }

  try {
    const { user } = await api.getMe();
    if (!user) {
      throw new Error('Invalid session response.');
    }
    saveSession(session.token, user);
    updateSidebarAdvisor(user);
    showAppShell();
  } catch {
    clearSession();
    showLoginScreen();
  }
});
