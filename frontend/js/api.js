const API_BASE = '/api/v1';

async function request(path, options = {}) {
  const token = localStorage.getItem('studentrisk_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) {
      localStorage.removeItem('studentrisk_token');
      localStorage.removeItem('studentrisk_advisor');
      window.location.reload();
    }
    const detailsText = Array.isArray(data.details) ? data.details.join(' ') : '';
    const message = data.message || detailsText || data.error || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value).trim());
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request('/auth/me'),

  getHealth: () => request('/health'),

  getDashboardStats: () => request('/dashboard/stats'),

  getStudents: (params) => request(`/students${buildQuery(params)}`),

  getStudentById: (id) => request(`/students/${encodeURIComponent(id)}`),

  addIntervention: (studentId, payload) =>
    request(`/students/${encodeURIComponent(studentId)}/interventions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleIntervention: (studentId, interventionId) =>
    request(`/students/${encodeURIComponent(studentId)}/interventions/${encodeURIComponent(interventionId)}`, {
      method: 'PATCH',
    }),

  predictRisk: (payload) =>
    request('/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPredictions: (params) => request(`/predictions${buildQuery(params)}`),

  getModelInfo: () => request('/model-info'),
};