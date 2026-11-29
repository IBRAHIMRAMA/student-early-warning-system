import { api } from '../api.js';
import {
  createSemiCircleGauge,
  destroyChart,
  escapeHtml,
  formatDate,
  formatPercent,
  getRiskBadgeHtml,
} from '../utils.js';

let gaugeChart = null;
let performanceChart = null;
let currentStudent = null;
let initialized = false;

function getChecklistStorageKey(studentId) {
  return `studentrisk_checklist_${studentId}`;
}

function loadCheckedSet(studentId) {
  try {
    const raw = localStorage.getItem(getChecklistStorageKey(studentId));
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveCheckedSet(studentId, checkedSet) {
  localStorage.setItem(getChecklistStorageKey(studentId), JSON.stringify([...checkedSet]));
}

function renderStudentProfile(student) {
  currentStudent = student;

  document.getElementById('profile-avatar').textContent = (student.name || 'S').trim().charAt(0).toUpperCase();
  document.getElementById('profile-name').textContent = student.name;
  document.getElementById('profile-risk-badge').innerHTML = getRiskBadgeHtml(
    student.risk_level,
    student.is_at_risk ? `At-Risk · ${student.risk_level}` : `Safe · ${student.risk_level}`
  );
  document.getElementById('profile-meta').textContent =
    `ID: ${student.student_id} · Region: ${student.region} · IMD Band: ${student.imd_band}`;
  document.getElementById('profile-updated-at').textContent = `Last updated: ${formatDate(student.updatedAt)}`;

  const gaugeCanvas = document.getElementById('profile-gauge-chart');
  gaugeChart = createSemiCircleGauge(
    gaugeCanvas,
    gaugeChart,
    student.risk_probability,
    student.risk_level
  );
  document.getElementById('profile-gauge-percent').textContent = formatPercent(student.risk_probability);
  document.getElementById('profile-gauge-level').textContent = `${student.risk_level} Risk`;

  const history =
    Array.isArray(student.assessment_history) && student.assessment_history.length > 0
      ? student.assessment_history
      : [student.min_score, student.avg_score, student.max_score];

  const perfCanvas = document.getElementById('profile-performance-chart');
  destroyChart(performanceChart);
  performanceChart = new window.Chart(perfCanvas, {
    type: 'line',
    data: {
      labels: history.map((_, idx) => `Assessment ${idx + 1}`),
      datasets: [
        {
          label: 'Score (%)',
          data: history,
          borderColor: '#0D9488',
          backgroundColor: 'rgba(13, 148, 136, 0.14)',
          pointBackgroundColor: '#0F294A',
          pointRadius: 5,
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { min: 0, max: 100, grid: { color: '#F1F5F9' } },
        x: { grid: { display: false } },
      },
      plugins: { legend: { display: false } },
    },
  });

  const details = [
    ['Gender', student.gender === 'M' ? 'Male (M)' : 'Female (F)'],
    ['Age Band', student.age_band],
    ['Education', student.highest_education],
    ['Disability', student.disability === 'Y' ? 'Yes (Y)' : 'No (N)'],
    ['Studied Credits', student.studied_credits],
    ['Prev Attempts', student.num_of_prev_attempts],
    ['Avg Score', `${Number(student.avg_score).toFixed(1)}%`],
    ['Min / Max Score', `${student.min_score} / ${student.max_score}`],
    ['Assessments', student.num_assessments],
    ['Submission Delay', `${student.avg_submission_delay} days`],
  ];

  document.getElementById('profile-details-grid').innerHTML = details
    .map(
      ([label, val]) => `
      <div class="p-2.5 rounded-xl bg-surface">
        <dt class="text-[11px] text-slate-400">${escapeHtml(label)}</dt>
        <dd class="font-semibold text-navy-900 mt-0.5">${escapeHtml(val)}</dd>
      </div>
    `
    )
    .join('');

  const factors = student.key_factors || [];
  document.getElementById('profile-key-factors').innerHTML = factors.length
    ? factors
        .map((factor, idx) => {
          const weight = Math.max(35, 95 - idx * 14);
          const barColor = student.is_at_risk ? 'bg-rose-500' : 'bg-teal-600';
          return `
            <div>
              <p class="text-xs font-medium text-slate-700 mb-1">${escapeHtml(factor)}</p>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full ${barColor} rounded-full" style="width: ${weight}%"></div>
              </div>
            </div>
          `;
        })
        .join('')
    : '<p class="text-xs text-slate-400">No risk factors recorded.</p>';

  const checkedSet = loadCheckedSet(student.student_id);
  const recs = student.recommendations || [];
  const recContainer = document.getElementById('profile-recommendations');
  recContainer.innerHTML = recs.length
    ? recs
        .map((rec, idx) => {
          const isChecked = checkedSet.has(idx);
          return `
            <label class="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface cursor-pointer hover:bg-slate-100/70 transition">
              <input type="checkbox" data-rec-idx="${idx}" ${isChecked ? 'checked' : ''} class="mt-0.5 accent-teal-600 rounded" />
              <span class="text-xs text-slate-700 ${isChecked ? 'line-through text-slate-400' : ''}">${escapeHtml(rec)}</span>
            </label>
          `;
        })
        .join('')
    : '<li class="text-xs text-slate-400">No recommendations available.</li>';

  recContainer.querySelectorAll('[data-rec-idx]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const idx = Number(checkbox.dataset.recIdx);
      if (checkbox.checked) {
        checkedSet.add(idx);
      } else {
        checkedSet.delete(idx);
      }
      saveCheckedSet(student.student_id, checkedSet);
      const labelSpan = checkbox.nextElementSibling;
      labelSpan.classList.toggle('line-through', checkbox.checked);
      labelSpan.classList.toggle('text-slate-400', checkbox.checked);
    });
  });

  renderInterventions(student);
}

function renderInterventions(student) {
  const listEl = document.getElementById('profile-interventions-list');
  const countEl = document.getElementById('profile-interventions-count');
  if (!listEl) return;

  const items = Array.isArray(student.interventions) ? [...student.interventions] : [];
  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (countEl) {
    countEl.textContent = `${items.length} ${items.length === 1 ? 'entry' : 'entries'}`;
  }

  if (!items.length) {
    listEl.innerHTML =
      '<p class="text-xs text-slate-400 py-2">No advisor interventions logged yet for this student.</p>';
    return;
  }

  listEl.innerHTML = items
    .map((item) => {
      const isCompleted = item.status === 'Completed';
      const statusBadge = isCompleted
        ? '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">Completed</span>'
        : '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pending</span>';

      const toggleBtnText = isCompleted ? 'Mark Pending' : 'Mark Completed';
      const toggleBtnClass = isCompleted
        ? 'px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition shrink-0'
        : 'px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-semibold text-white transition shrink-0';

      return `
        <div class="p-4 rounded-xl bg-surface border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold text-navy-900">${escapeHtml(item.actionType)}</span>
              ${statusBadge}
            </div>
            <p class="text-sm text-slate-700">${escapeHtml(item.note)}</p>
            <p class="text-[11px] text-slate-400">Logged by ${escapeHtml(item.advisorName)} · ${escapeHtml(formatDate(item.createdAt))}</p>
          </div>
          <button type="button" data-intervention-id="${escapeHtml(item._id)}" class="${toggleBtnClass}">
            ${toggleBtnText}
          </button>
        </div>
      `;
    })
    .join('');
}

export async function loadProfileView({ studentId, onBackToDirectory, onRepredict }) {
  if (!initialized) {
    initialized = true;
    document.getElementById('profile-back-btn').addEventListener('click', () => {
      onBackToDirectory();
    });
    document.getElementById('profile-repredict-btn').addEventListener('click', () => {
      if (currentStudent) onRepredict(currentStudent);
    });

    const form = document.getElementById('intervention-form');
    const actionSelect = document.getElementById('intervention-action-type');
    const noteInput = document.getElementById('intervention-note');
    const submitBtn = document.getElementById('intervention-submit-btn');
    const formError = document.getElementById('intervention-error');
    const listEl = document.getElementById('profile-interventions-list');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!currentStudent) return;
      const note = noteInput.value.trim();
      if (!note) return;

      formError.classList.add('hidden');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      try {
        const res = await api.addIntervention(currentStudent.student_id, {
          actionType: actionSelect.value,
          note,
        });
        currentStudent.interventions = res.interventions;
        noteInput.value = '';
        renderInterventions(currentStudent);
      } catch (error) {
        formError.textContent = error.message;
        formError.classList.remove('hidden');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Log Action';
      }
    });

    listEl.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-intervention-id]');
      if (!btn || !currentStudent) return;
      const interventionId = btn.dataset.interventionId;
      btn.disabled = true;

      try {
        const res = await api.toggleIntervention(currentStudent.student_id, interventionId);
        currentStudent.interventions = res.interventions;
        renderInterventions(currentStudent);
      } catch (error) {
        formError.textContent = error.message;
        formError.classList.remove('hidden');
        btn.disabled = false;
      }
    });
  }

  const loadingEl = document.getElementById('profile-loading');
  const errorEl = document.getElementById('profile-error');
  const contentEl = document.getElementById('profile-content');

  errorEl.classList.add('hidden');
  contentEl.classList.add('hidden');
  loadingEl.classList.remove('hidden');

  try {
    let targetId = studentId;
    if (!targetId) {
      const firstPage = await api.getStudents({ limit: 1, page: 1 });
      const first = firstPage.data?.[0];
      if (!first) {
        throw new Error('No students found in database.');
      }
      targetId = first.student_id;
    }

    const student = await api.getStudentById(targetId);
    renderStudentProfile(student);
    contentEl.classList.remove('hidden');
  } catch (error) {
    errorEl.textContent = `Could not load student profile: ${error.message}`;
    errorEl.classList.remove('hidden');
  } finally {
    loadingEl.classList.add('hidden');
  }
}
