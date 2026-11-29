import { api } from '../api.js';
import {
  createSemiCircleGauge,
  escapeHtml,
  formatPercent,
  getRiskBadgeHtml,
} from '../utils.js';

let predictGaugeChart = null;
let initialized = false;

function mapOuladAgeToUi(ageBand) {
  if (ageBand === '0-35') return '18-25';
  if (ageBand === '35-55') return '36-55';
  if (ageBand === '55<=') return '55<=';
  return '18-25';
}

function mapOuladEduToUi(edu) {
  if (edu === 'HE Qualification' || edu === 'Post Graduate Qualification') return "Bachelor's";
  if (edu === 'A Level or Equivalent') return 'High School';
  if (edu === 'Lower Than A Level') return 'Lower Than A Level';
  if (edu === 'No Formal quals') return 'No Formal quals';
  return "Bachelor's";
}

function setFormValues(data) {
  document.getElementById('pred-student-id').value = data.student_id || '';
  document.getElementById('pred-student-name').value = data.name || '';
  document.getElementById('pred-avg-score').value = data.avg_score ?? '';
  document.getElementById('pred-min-score').value = data.min_score ?? '';
  document.getElementById('pred-max-score').value = data.max_score ?? '';
  document.getElementById('pred-num-assessments').value = data.num_assessments ?? '';
  document.getElementById('pred-delay').value = data.avg_submission_delay ?? '';
  document.getElementById('pred-credits').value = data.studied_credits ?? '';
  document.getElementById('pred-attempts').value = data.num_of_prev_attempts ?? '';
  document.getElementById('pred-gender').value = data.gender === 'F' || data.gender === 'Female' ? 'Female' : 'Male';
  document.getElementById('pred-age-band').value = ['18-25', '26-35', '36-55', '55<='].includes(data.age_band)
    ? data.age_band
    : mapOuladAgeToUi(data.age_band);
  document.getElementById('pred-education').value = [
    "Bachelor's",
    "Master's",
    'High School',
    'Lower Than A Level',
    'No Formal quals',
  ].includes(data.highest_education)
    ? data.highest_education
    : mapOuladEduToUi(data.highest_education);
  document.getElementById('pred-disability').value =
    data.disability === 'Y' || data.disability === 'Yes' ? 'Yes' : 'No';
  document.getElementById('pred-region').value = data.region || 'East Anglian Region';
  document.getElementById('pred-imd-band').value = data.imd_band || '20-30%';
}

export function prefillPredictForm(student) {
  setFormValues(student);
  document.getElementById('predict-error-banner').classList.add('hidden');
}

function validateClientPayload(payload) {
  const errors = [];
  if (payload.avg_score < 0 || payload.avg_score > 100) errors.push('Avg score must be between 0 and 100.');
  if (payload.min_score < 0 || payload.min_score > 100) errors.push('Min score must be between 0 and 100.');
  if (payload.max_score < 0 || payload.max_score > 100) errors.push('Max score must be between 0 and 100.');
  if (payload.min_score > payload.max_score) errors.push('Min score cannot exceed max score.');
  if (payload.avg_score < payload.min_score || payload.avg_score > payload.max_score) {
    errors.push('Avg score must fall between min score and max score.');
  }
  if (payload.studied_credits <= 0) errors.push('Studied credits must be greater than 0.');
  if (payload.num_of_prev_attempts < 0) errors.push('Previous attempts cannot be negative.');
  if (payload.num_assessments < 0) errors.push('Number of assessments cannot be negative.');
  return errors;
}

function renderPredictionResult(result) {
  document.getElementById('predict-empty-state').classList.add('hidden');
  document.getElementById('predict-result-panel').classList.remove('hidden');

  const badgeEl = document.getElementById('predict-risk-badge');
  badgeEl.classList.remove('hidden');
  badgeEl.innerHTML = getRiskBadgeHtml(
    result.risk_level,
    result.is_at_risk ? `At-Risk · ${result.risk_level}` : `Safe · ${result.risk_level}`
  );

  const canvas = document.getElementById('predict-gauge-chart');
  predictGaugeChart = createSemiCircleGauge(
    canvas,
    predictGaugeChart,
    result.risk_probability,
    result.risk_level
  );
  document.getElementById('predict-gauge-percent').textContent = formatPercent(result.risk_probability);
  document.getElementById('predict-gauge-status').textContent = `${result.risk_level} Risk`;

  const syncEl = document.getElementById('predict-sync-note');
  if (result.student_updated && result.student_id) {
    const isNew = !result.student?.updatedAt || result.student.createdAt === result.student.updatedAt;
    const action = isNew ? 'Created new student record' : 'Updated student profile';
    const nameLabel = result.student_name ? ` (${result.student_name})` : '';
    syncEl.textContent = `${action} ${result.student_id}${nameLabel} and logged prediction in MongoDB.`;
    syncEl.classList.remove('hidden');
  } else {
    syncEl.classList.add('hidden');
  }

  const insightsEl = document.getElementById('predict-key-insights');
  insightsEl.innerHTML = (result.key_factors || [])
    .map(
      (item) => `
      <li class="p-2.5 rounded-xl bg-surface text-slate-700 text-xs flex items-start gap-2">
        <span class="text-navy-900 font-bold">•</span>
        <span>${escapeHtml(item)}</span>
      </li>
    `
    )
    .join('');

  const recsEl = document.getElementById('predict-recommendations');
  recsEl.innerHTML = (result.recommendations || [])
    .map(
      (item) => `
      <li class="p-2.5 rounded-xl bg-teal-50/70 border border-teal-100 text-slate-700 text-xs flex items-start gap-2">
        <span class="text-teal-600 font-bold">✓</span>
        <span>${escapeHtml(item)}</span>
      </li>
    `
    )
    .join('');
}

export function initPredictView() {
  if (initialized) return;
  initialized = true;

  const form = document.getElementById('predict-form');
  const errorBanner = document.getElementById('predict-error-banner');
  const submitBtn = document.getElementById('predict-submit-btn');

  document.getElementById('preset-risk-btn').addEventListener('click', () => {
    setFormValues({
      student_id: '',
      avg_score: 42.5,
      min_score: 30,
      max_score: 55,
      num_assessments: 2,
      avg_submission_delay: 5.5,
      studied_credits: 120,
      num_of_prev_attempts: 2,
      gender: 'Male',
      age_band: '18-25',
      highest_education: 'High School',
      disability: 'Yes',
      region: 'London Region',
      imd_band: '0-10%',
    });
    errorBanner.classList.add('hidden');
  });

  document.getElementById('preset-safe-btn').addEventListener('click', () => {
    setFormValues({
      student_id: '',
      avg_score: 84.5,
      min_score: 78,
      max_score: 92,
      num_assessments: 5,
      avg_submission_delay: -1.8,
      studied_credits: 60,
      num_of_prev_attempts: 0,
      gender: 'Female',
      age_band: '26-35',
      highest_education: "Bachelor's",
      disability: 'No',
      region: 'East Anglian Region',
      imd_band: '50-60%',
    });
    errorBanner.classList.add('hidden');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBanner.classList.add('hidden');

    const payload = {
      student_id: document.getElementById('pred-student-id').value.trim() || undefined,
      name: document.getElementById('pred-student-name').value.trim() || undefined,
      avg_score: Number(document.getElementById('pred-avg-score').value),
      min_score: Number(document.getElementById('pred-min-score').value),
      max_score: Number(document.getElementById('pred-max-score').value),
      num_assessments: Number(document.getElementById('pred-num-assessments').value),
      avg_submission_delay: Number(document.getElementById('pred-delay').value),
      studied_credits: Number(document.getElementById('pred-credits').value),
      num_of_prev_attempts: Number(document.getElementById('pred-attempts').value),
      gender: document.getElementById('pred-gender').value,
      age_band: document.getElementById('pred-age-band').value,
      highest_education: document.getElementById('pred-education').value,
      disability: document.getElementById('pred-disability').value,
      region: document.getElementById('pred-region').value,
      imd_band: document.getElementById('pred-imd-band').value,
    };

    const validationErrors = validateClientPayload(payload);
    if (validationErrors.length > 0) {
      errorBanner.textContent = validationErrors.join(' ');
      errorBanner.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Running ML Prediction...';

    try {
      const result = await api.predictRisk(payload);
      renderPredictionResult(result);
    } catch (error) {
      errorBanner.textContent = error.message;
      errorBanner.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Run Risk Prediction';
    }
  });
}
