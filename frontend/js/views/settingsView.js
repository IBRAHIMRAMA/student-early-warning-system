import { api } from '../api.js';
import { escapeHtml } from '../utils.js';
import { getSession, saveSession, updateSidebarAdvisor } from './authView.js';

const THRESHOLD_KEY = 'studentrisk_threshold';
let initialized = false;

export async function loadSettingsView() {
  const session = getSession();
  const nameInput = document.getElementById('settings-advisor-name');
  const emailInput = document.getElementById('settings-advisor-email');
  const slider = document.getElementById('settings-threshold-slider');
  const sliderVal = document.getElementById('settings-threshold-value');
  const savedMsg = document.getElementById('settings-saved-msg');

  if (session?.advisor) {
    nameInput.value = session.advisor.name || 'Academic Advisor';
    emailInput.value = session.advisor.email || 'advisor@university.edu';
  }

  const storedThreshold = localStorage.getItem(THRESHOLD_KEY) || '50';
  slider.value = storedThreshold;
  sliderVal.textContent = `${storedThreshold}%`;

  if (!initialized) {
    initialized = true;

    slider.addEventListener('input', () => {
      sliderVal.textContent = `${slider.value}%`;
    });

    document.getElementById('settings-save-btn').addEventListener('click', () => {
      localStorage.setItem(THRESHOLD_KEY, slider.value);
      const current = getSession();
      if (current) {
        const updatedAdvisor = {
          ...current.advisor,
          name: nameInput.value.trim() || current.advisor.name,
        };
        saveSession(current.token, updatedAdvisor);
        updateSidebarAdvisor(updatedAdvisor);
      }
      savedMsg.classList.remove('hidden');
      setTimeout(() => savedMsg.classList.add('hidden'), 2500);
    });
  }

  try {
    const info = await api.getModelInfo();
    const metrics = info.metrics || {};

    document.getElementById('model-info-subtitle').textContent =
      `${info.algorithm} · ${info.dataset}`;
    document.getElementById('metric-accuracy').textContent = metrics.accuracy_percentage || '—';
    document.getElementById('metric-recall').textContent = metrics.recall_percentage || '—';
    document.getElementById('metric-precision').textContent = metrics.precision_percentage || '—';
    document.getElementById('metric-f1').textContent = metrics.f1_percentage || '—';

    const numFeatures = info.features?.numerical || [];
    const catFeatures = info.features?.categorical || [];
    document.getElementById('model-info-details').innerHTML = `
      <p><strong>Target:</strong> ${escapeHtml(info.target)}</p>
      <p><strong>Risk Thresholds:</strong> Low (${escapeHtml(info.risk_thresholds?.Low)}), Moderate (${escapeHtml(info.risk_thresholds?.Moderate)}), High (${escapeHtml(info.risk_thresholds?.High)})</p>
      <p><strong>Numerical Features (${numFeatures.length}):</strong> ${escapeHtml(numFeatures.join(', '))}</p>
      <p><strong>Categorical Features (${catFeatures.length}):</strong> ${escapeHtml(catFeatures.join(', '))}</p>
    `;
  } catch (error) {
    document.getElementById('model-info-subtitle').textContent =
      `Failed to load model info: ${error.message}`;
  }
}
