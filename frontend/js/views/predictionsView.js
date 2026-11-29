import { api } from '../api.js';
import {
  destroyChart,
  escapeHtml,
  exportToCsv,
  formatDate,
  formatPercent,
  getRiskBadgeHtml,
} from '../utils.js';

const state = {
  page: 1,
  limit: 10,
  search: '',
  risk_level: '',
};

let trendChart = null;
let initialized = false;
let searchTimeout = null;

function renderTrendChart(rows) {
  const canvas = document.getElementById('predictions-trend-chart');
  destroyChart(trendChart);

  const chronological = [...rows].reverse();
  trendChart = new window.Chart(canvas, {
    type: 'line',
    data: {
      labels: chronological.map((r) => r.student_id || formatDate(r.createdAt)),
      datasets: [
        {
          label: 'Risk Probability (%)',
          data: chronological.map((r) => Number((Number(r.risk_probability || 0) * 100).toFixed(1))),
          borderColor: '#0D9488',
          backgroundColor: 'rgba(13, 148, 136, 0.14)',
          pointBackgroundColor: chronological.map((r) =>
            r.risk_level === 'High' ? '#E11D48' : r.risk_level === 'Moderate' ? '#D97706' : '#0D9488'
          ),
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
}

function renderPredictionsTable(rows, pagination) {
  const tbody = document.getElementById('predlog-table-body');
  const infoEl = document.getElementById('predlog-pagination-info');
  const pageLabel = document.getElementById('predlog-page-label');
  const prevBtn = document.getElementById('predlog-prev-btn');
  const nextBtn = document.getElementById('predlog-next-btn');

  document.getElementById('predlog-kpi-total').textContent = pagination.total;
  document.getElementById('predlog-kpi-high').textContent = rows.filter((r) => r.risk_level === 'High').length;
  document.getElementById('predlog-kpi-moderate').textContent = rows.filter((r) => r.risk_level === 'Moderate').length;
  document.getElementById('predlog-kpi-low').textContent = rows.filter((r) => r.risk_level === 'Low').length;

  renderTrendChart(rows);

  if (!rows.length) {
    tbody.innerHTML =
      '<tr><td colspan="6" class="py-8 text-center text-sm text-slate-400">No prediction logs match the selected filters.</td></tr>';
  } else {
    tbody.innerHTML = rows
      .map(
        (log) => `
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 pr-4 text-xs text-slate-500 whitespace-nowrap">${escapeHtml(formatDate(log.createdAt))}</td>
          <td class="py-3.5 pr-4 font-semibold text-navy-900">${escapeHtml(log.student_id || 'Ad-hoc')}</td>
          <td class="py-3.5 pr-4 font-medium">${escapeHtml(log.input_features?.avg_score ?? '—')}</td>
          <td class="py-3.5 pr-4 font-semibold">${formatPercent(log.risk_probability)}</td>
          <td class="py-3.5 pr-4">${getRiskBadgeHtml(log.risk_level)}</td>
          <td class="py-3.5 pr-4 text-xs text-slate-600">${escapeHtml(log.key_factors?.[0] || '—')}</td>
        </tr>
      `
      )
      .join('');
  }

  infoEl.textContent = `Showing ${rows.length} of ${pagination.total} prediction logs`;
  pageLabel.textContent = `Page ${pagination.page} of ${pagination.total_pages}`;
  prevBtn.disabled = pagination.page <= 1;
  nextBtn.disabled = pagination.page >= pagination.total_pages;
}

async function fetchAndRenderPredictions() {
  const tbody = document.getElementById('predlog-table-body');
  try {
    const resp = await api.getPredictions(state);
    renderPredictionsTable(resp.data || [], resp.pagination || { total: 0, page: 1, total_pages: 1 });
  } catch (error) {
    tbody.innerHTML = `
      <tr><td colspan="6" class="py-8 text-center text-sm text-rose-600">Error loading predictions: ${escapeHtml(error.message)}</td></tr>
    `;
  }
}

export async function loadPredictionsView() {
  if (!initialized) {
    initialized = true;

    const searchInput = document.getElementById('predlog-search');
    const levelSelect = document.getElementById('predlog-filter-level');
    const prevBtn = document.getElementById('predlog-prev-btn');
    const nextBtn = document.getElementById('predlog-next-btn');
    const exportBtn = document.getElementById('predlog-export-csv');

    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        state.search = searchInput.value;
        state.page = 1;
        fetchAndRenderPredictions();
      }, 250);
    });

    levelSelect.addEventListener('change', () => {
      state.risk_level = levelSelect.value;
      state.page = 1;
      fetchAndRenderPredictions();
    });

    prevBtn.addEventListener('click', () => {
      if (state.page > 1) {
        state.page -= 1;
        fetchAndRenderPredictions();
      }
    });

    nextBtn.addEventListener('click', () => {
      state.page += 1;
      fetchAndRenderPredictions();
    });

    exportBtn.addEventListener('click', async () => {
      try {
        const resp = await api.getPredictions({
          page: 1,
          limit: 100,
          search: state.search,
          risk_level: state.risk_level,
        });
        const rows = (resp.data || []).map((log) => [
          log.createdAt,
          log.student_id || 'Ad-hoc',
          log.input_features?.avg_score ?? '',
          log.is_at_risk ? 'At-Risk' : 'Safe',
          formatPercent(log.risk_probability),
          log.risk_level,
          (log.key_factors || []).join('; '),
        ]);
        exportToCsv(
          'prediction_results_log.csv',
          ['Timestamp', 'Student ID', 'Avg Score', 'Status', 'Risk Probability', 'Risk Level', 'Key Factors'],
          rows
        );
      } catch (error) {
        alert(`CSV export failed: ${error.message}`);
      }
    });
  }

  await fetchAndRenderPredictions();
}
