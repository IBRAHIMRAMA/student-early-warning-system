import { api } from '../api.js';
import { escapeHtml, exportToCsv, formatPercent, getRiskBadgeHtml } from '../utils.js';

const state = {
  page: 1,
  limit: 10,
  search: '',
  risk_status: '',
  age_band: '',
  education: '',
  currentRows: [],
};

let initialized = false;
let searchTimeout = null;
let openProfileHandler = null;

function renderStudentsTable(rows, pagination) {
  const tbody = document.getElementById('students-table-body');
  const infoEl = document.getElementById('students-pagination-info');
  const pageLabel = document.getElementById('students-page-label');
  const prevBtn = document.getElementById('students-prev-btn');
  const nextBtn = document.getElementById('students-next-btn');

  state.currentRows = rows;

  if (!rows.length) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="py-8 text-center text-sm text-slate-400">No students match the selected filters.</td></tr>';
  } else {
    tbody.innerHTML = rows
      .map(
        (student) => `
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 pr-4 font-semibold text-navy-900">${escapeHtml(student.student_id)}</td>
          <td class="py-3.5 pr-4 font-medium text-slate-800">${escapeHtml(student.name)}</td>
          <td class="py-3.5 pr-4 text-slate-600">${escapeHtml(student.age_band)}</td>
          <td class="py-3.5 pr-4 text-slate-600">${escapeHtml(student.highest_education)}</td>
          <td class="py-3.5 pr-4 font-medium">${Number(student.avg_score).toFixed(1)}</td>
          <td class="py-3.5 pr-4 font-semibold ${student.is_at_risk ? 'text-rose-600' : 'text-teal-600'}">
            ${formatPercent(student.risk_probability)}
          </td>
          <td class="py-3.5 pr-4">
            ${getRiskBadgeHtml(student.risk_level, student.is_at_risk ? `At-Risk (${student.risk_level})` : `Safe (${student.risk_level})`)}
          </td>
          <td class="py-3.5 text-right">
            <button data-student-view="${escapeHtml(student.student_id)}" class="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition">
              View
            </button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('[data-student-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (openProfileHandler) openProfileHandler(btn.dataset.studentView);
      });
    });
  }

  infoEl.textContent = `Showing ${rows.length} of ${pagination.total} students`;
  pageLabel.textContent = `Page ${pagination.page} of ${pagination.total_pages}`;
  prevBtn.disabled = pagination.page <= 1;
  nextBtn.disabled = pagination.page >= pagination.total_pages;
}

async function fetchAndRenderStudents() {
  const tbody = document.getElementById('students-table-body');
  try {
    const resp = await api.getStudents({
      page: state.page,
      limit: state.limit,
      search: state.search,
      risk_status: state.risk_status,
      age_band: state.age_band,
      education: state.education,
    });
    renderStudentsTable(resp.data || [], resp.pagination || { total: 0, page: 1, total_pages: 1 });
  } catch (error) {
    tbody.innerHTML = `
      <tr><td colspan="8" class="py-8 text-center text-sm text-rose-600">Error loading students: ${escapeHtml(error.message)}</td></tr>
    `;
  }
}

export async function loadStudentsView({ onOpenProfile }) {
  openProfileHandler = onOpenProfile;

  if (!initialized) {
    initialized = true;

    const searchInput = document.getElementById('students-search');
    const riskSelect = document.getElementById('students-filter-risk');
    const ageSelect = document.getElementById('students-filter-age');
    const eduSelect = document.getElementById('students-filter-edu');
    const prevBtn = document.getElementById('students-prev-btn');
    const nextBtn = document.getElementById('students-next-btn');
    const exportBtn = document.getElementById('students-export-csv');

    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        state.search = searchInput.value;
        state.page = 1;
        fetchAndRenderStudents();
      }, 250);
    });

    [
      [riskSelect, 'risk_status'],
      [ageSelect, 'age_band'],
      [eduSelect, 'education'],
    ].forEach(([el, key]) => {
      el.addEventListener('change', () => {
        state[key] = el.value;
        state.page = 1;
        fetchAndRenderStudents();
      });
    });

    prevBtn.addEventListener('click', () => {
      if (state.page > 1) {
        state.page -= 1;
        fetchAndRenderStudents();
      }
    });

    nextBtn.addEventListener('click', () => {
      state.page += 1;
      fetchAndRenderStudents();
    });

    exportBtn.addEventListener('click', async () => {
      try {
        const resp = await api.getStudents({
          page: 1,
          limit: 100,
          search: state.search,
          risk_status: state.risk_status,
          age_band: state.age_band,
          education: state.education,
        });
        const rows = (resp.data || []).map((s) => [
          s.student_id,
          s.name,
          s.gender,
          s.age_band,
          s.highest_education,
          s.avg_score,
          s.studied_credits,
          s.num_of_prev_attempts,
          s.avg_submission_delay,
          s.is_at_risk ? 'At-Risk' : 'Safe',
          s.risk_level,
          formatPercent(s.risk_probability),
        ]);
        exportToCsv(
          'students_directory.csv',
          [
            'Student ID',
            'Name',
            'Gender',
            'Age Band',
            'Highest Education',
            'Avg Score',
            'Studied Credits',
            'Prev Attempts',
            'Avg Delay',
            'Status',
            'Risk Level',
            'Risk Probability',
          ],
          rows
        );
      } catch (error) {
        alert(`CSV export failed: ${error.message}`);
      }
    });
  }

  await fetchAndRenderStudents();
}
