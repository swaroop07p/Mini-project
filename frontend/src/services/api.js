import axios from 'axios';

export function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (!raw) return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000,
});

// Attach Bearer token automatically for authenticated endpoints
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('qis_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      // Dispatch event so AuthContext can handle expired/invalid tokens gracefully
      window.dispatchEvent(new CustomEvent('qis:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export function getErrorMessage(error, fallback = 'Request failed. Please check your connection and try again.') {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join('; ');
  }
  return error?.message || fallback;
}

// 1. Public Endpoints
export const publicApi = {
  getHealth: () => api.get('/health').then((r) => r.data),
  getCapabilities: () => api.get('/public/capabilities').then((r) => r.data),
  analyzeGuest: (payload) => api.post('/public/analyze', payload).then((r) => r.data),
};

// 2. Authentication
export const authApi = {
  signup: (payload) => api.post('/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  getProfile: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

// 3. Authenticated Analysis & Documents
export const analysisApi = {
  analyzeSingle: (payload) => api.post('/analyses/single', payload).then((r) => r.data),
  getHistory: (limit = 50, skip = 0) =>
    api.get('/analyses/history', { params: { limit, skip } }).then((r) => r.data),
  getById: (id) => api.get(`/analyses/${id}`).then((r) => r.data),
  deleteById: (id) => api.delete(`/analyses/${id}`).then((r) => r.data),
  getBatches: (limit = 25) => api.get('/analyses/batches', { params: { limit } }).then((r) => r.data),
  uploadCsv: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/analyses/batch-csv', fd).then((r) => r.data);
  },
  analyzeBatchQuestions: (payload) => api.post('/analyses/batch-questions', payload).then((r) => r.data),
  extractPdfForReview: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/analyses/pdf/extract', fd).then((r) => r.data);
  },
  uploadPdfDirect: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/analyses/pdf', fd).then((r) => r.data);
  },
};

// 4. Question Bank
export const questionBankApi = {
  list: (filters = {}) => api.get('/question-bank', { params: filters }).then((r) => r.data),
  create: (payload) => api.post('/question-bank', payload).then((r) => r.data),
  remove: (id) => api.delete(`/question-bank/${id}`).then((r) => r.data),
};

// 5. Cognitive Intelligence Lab
export const labApi = {
  getStatus: () => api.get('/lab/status').then((r) => r.data),
  testRobustness: (question_text) =>
    api.post('/lab/robustness', { question_text }, { timeout: 75000 }).then((r) => r.data),
  generateProgression: (payload) =>
    api.post('/lab/progression', payload, { timeout: 75000 }).then((r) => r.data),
  upgradeQuestion: (payload) =>
    api.post('/lab/upgrade', payload, { timeout: 75000 }).then((r) => r.data),
  decomposeQuestion: (question_text) =>
    api.post('/lab/decompose', { question_text }, { timeout: 75000 }).then((r) => r.data),
  optimizeBlueprint: (payload) => api.post('/lab/blueprint', payload).then((r) => r.data),
  checkSimilarity: (question_text, threshold = 0.35) =>
    api.post('/lab/similarity', { question_text, threshold }).then((r) => r.data),
};

// 6. Human Feedback & Review Queue
export const feedbackApi = {
  submit: (payload) => api.post('/feedback', payload).then((r) => r.data),
  list: (status) => api.get('/feedback', { params: status ? { status } : {} }).then((r) => r.data),
  review: (id, status) => api.post(`/feedback/${id}/review`, { status }).then((r) => r.data),
};

// 7. Analytics & Model Insights
export const analyticsApi = {
  getDashboard: () => api.get('/analytics/dashboard').then((r) => r.data),
  getModelInsights: () => api.get('/analytics/model-insights').then((r) => r.data),
};

// 8. Export Downloads (CSV & PDF)
export const reportsApi = {
  downloadCsv: async (itemId, fallbackFilename = 'assessment_report.csv') => {
    const res = await api.get(`/reports/csv/${itemId}`, { responseType: 'blob' });
    triggerBlobDownload(res.data, fallbackFilename);
  },
  downloadPdf: async (itemId, fallbackFilename = 'assessment_report.pdf') => {
    const res = await api.get(`/reports/pdf/${itemId}`, { responseType: 'blob' });
    triggerBlobDownload(res.data, fallbackFilename);
  },
};

// 9. Smart Question Paper Studio (Teacher-Only)
export const paperStudioApi = {
  getTemplates: () => api.get('/paper-studio/templates').then((r) => r.data),
  listDocuments: () => api.get('/paper-studio/documents').then((r) => r.data),
  createDocument: (payload) => api.post('/paper-studio/documents', payload).then((r) => r.data),
  getDocument: (docId) => api.get(`/paper-studio/documents/${docId}`).then((r) => r.data),
  updateDocument: (docId, payload) =>
    api.put(`/paper-studio/documents/${docId}`, payload).then((r) => r.data),
  deleteDocument: (docId) => api.delete(`/paper-studio/documents/${docId}`).then((r) => r.data),
  getAnalyzedQuestions: () => api.get('/paper-studio/analyzed-questions').then((r) => r.data),
  downloadSavedPdf: async (docId, fallbackFilename = 'question_paper.pdf') => {
    const res = await api.get(`/paper-studio/documents/${docId}/export-pdf`, {
      responseType: 'blob',
    });
    triggerBlobDownload(res.data, fallbackFilename);
  },
  downloadLivePdf: async (payload, fallbackFilename = 'question_paper.pdf') => {
    const res = await api.post('/paper-studio/export-pdf', payload, {
      responseType: 'blob',
    });
    triggerBlobDownload(res.data, fallbackFilename);
  },
};

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default api;
