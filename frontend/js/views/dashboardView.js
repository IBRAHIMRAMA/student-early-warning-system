import { api } from '../api.js';
import {
  destroyChart,
  escapeHtml,
  formatDate,
  formatPercent,
  getRiskBadgeHtml,
} from '../utils.js';

let doughnutChart = null;
let lineChart = null;

function renderRiskFactors(factors = []) {
  const container = document.getElementById('dashboard-risk-factors');
  if (!factors.length) {
    container.innerHTML = '<p class="text-xs text-slate-400">No risk factor data available.</p>';
    return;
  }

  const maxCount = Math.max(...factors.map((f) => f.count), 1);
  container.innerHTML = factors
    .map((item) => {
      const pct = Math.round((item.count / maxCount) * 100);
      return `
        <div>
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="font-medium text-slate-700 truncate pr-3">${escapeHtml(item.factor)}</span>
            <span class="font-semibold text-navy-900 shrink-0">${item.count} students</span>
          </div>
          <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full bg-teal-600 rounded-full transition-all duration-300" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderRecentPredictions(predictions = [], onOpenProfile) {
  const container = document.getElementById('dashboard-recent-predictions');
  if (!predictions.length) {
    container.innerHTML = '<p class="text-xs text-slate-400">No predictions logged yet.</p>';
    return;
  }

  container.innerHTML = predictions
    .map((log) => {
      const label = log.student_id ? `Student ${log.student_id}` : 'Ad-hoc Evaluation';
      const prob = formatPercent(log.risk_probability);
      const badge = getRiskBadgeHtml(log.risk_level);
      const avg = log.input_features?.avg_score ?? '—';
      const actionAttr = log.student_id ? `data-view-student="${escapeHtml(log.student_id)}"` : '';
      const cursorClass = log.student_id ? 'cursor-pointer hover:bg-slate-50' : '';

      return `
        <div ${actionAttr} class="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between gap-3 transition ${cursorClass}">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-sm font-semibold text-navy-900 truncate">${escapeHtml(label)}</span>
              ${badge}
            </div>
            <p class="text-xs text-slate-500 mt-0.5 truncate">Avg Score: ${escapeHtml(avg)} · ${formatDate(log.createdAt)}</p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-sm font-bold text-navy-900">${prob}</p>
            <p class="text-[11px] text-slate-400">Risk Prob.</p>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-view-student]').forEach((el) => {
    el.addEventListener('click', () => onOpenProfile(el.dataset.viewStudent));
  });
}

function renderAttentionTable(students = [], onOpenProfile) {
  const tbody = document.getElementById('dashboard-attention-table');
  if (!students.length) {
    tbody.innerHTML =
      '<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">No students flagged as at-risk.</td></tr>';
    return;
  }

  tbody.innerHTML = students
    .map(
      (student) => `
      <tr class="hover:bg-slate-50/70 transition">
        <td class="py-3.5 pr-4 font-semibold text-navy-900">${escapeHtml(student.student_id)}</td>
        <td class="py-3.5 pr-4 text-slate-700">${escapeHtml(student.name)}</td>
        <td class="py-3.5 pr-4 font-medium">${Number(student.avg_score).toFixed(1)}</td>
        <td class="py-3.5 pr-4 font-semibold text-rose-600">${formatPercent(student.risk_probability)}</td>
        <td class="py-3.5 pr-4">${getRiskBadgeHtml(student.risk_level)}</td>
        <td class="py-3.5 text-right">
          <button data-profile-id="${escapeHtml(student.student_id)}" class="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition">
            View
          </button>
        </td>
      </tr>
    `
    )
    .join('');

  tbody.querySelectorAll('[data-profile-id]').forEach((btn) => {
    btn.addEventListener('click', () => onOpenProfile(btn.dataset.profileId));
  });
}

function renderCharts(stats, cohortStudents) {
  const doughnutCanvas = document.getElementById('dashboard-doughnut-chart');
  destroyChart(doughnutChart);
  doughnutChart = new window.Chart(doughnutCanvas, {
    type: 'doughnut',
    data: {
      labels: ['At-Risk', 'Safe'],
      datasets: [
        {
          data: [stats.at_risk_count, stats.safe_count],
          backgroundColor: ['#E11D48', '#0D9488'],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, padding: 16 },
        },
      },
    },
  });

  const sortedStudents = [...cohortStudents].sort((a, b) =>
    String(a.student_id).localeCompare(String(b.student_id))
  );
  const lineCanvas = document.getElementById('dashboard-line-chart');
  destroyChart(lineChart);
  lineChart = new window.Chart(lineCanvas, {
    type: 'line',
    data: {
      labels: sortedStudents.map((s) => s.student_id),
      datasets: [
        {
          label: 'Average Score (%)',
          data: sortedStudents.map((s) => Number(s.avg_score)),
          borderColor: '#0F294A',
          backgroundColor: 'rgba(13, 148, 136, 0.14)',
          pointBackgroundColor: sortedStudents.map((s) => (s.is_at_risk ? '#E11D48' : '#0D9488')),
          pointRadius: 4,
          fill: true,
          tension: 0.32,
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
      plugins: {
        legend: { display: false },
      },
    },
  });
}

export async function loadDashboardView({ onOpenProfile }) {
  try {
    const [stats, studentsResp] = await Promise.all([
      api.getDashboardStats(),
      api.getStudents({ limit: 15, page: 1 }),
    ]);

    document.getElementById('kpi-total-students').textContent = stats.total_students;
    document.getElementById('kpi-at-risk').textContent = stats.at_risk_count;
    document.getElementById('kpi-safe').textContent = stats.safe_count;
    document.getElementById('kpi-risk-ratio').textContent = formatPercent(stats.risk_ratio);
    document.getElementById('kpi-avg-score').textContent = `Cohort avg score: ${Number(stats.average_score).toFixed(1)}%`;

    renderCharts(stats, studentsResp.data || []);
    renderRiskFactors(stats.top_risk_factors || []);
    renderRecentPredictions(stats.recent_predictions || [], onOpenProfile);
    renderAttentionTable(stats.students_requiring_attention || [], onOpenProfile);
  } catch (error) {
    document.getElementById('dashboard-attention-table').innerHTML = `
      <tr><td colspan="6" class="py-6 text-center text-sm text-rose-600">Failed to load dashboard: ${escapeHtml(error.message)}</td></tr>
    `;
  }
}
