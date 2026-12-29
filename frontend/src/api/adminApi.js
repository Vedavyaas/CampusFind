import axios from 'axios';

const TOKEN_KEY = 'campus_find_admin_token';
const rawBaseURL = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '';
const baseURL = rawBaseURL.trim().replace(/\/+$/, '').replace(/\/api$/i, '');

/**
 * Shared authenticated Axios instance for Admin endpoints
 */
export const adminApiClient = axios.create({
  baseURL,
  timeout: 25000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

/**
 * Parse JWT payload without verifying signature (for client-side UX expiry check only).
 * Actual verification ALWAYS happens server-side.
 */
function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // storage unavailable
  }
}

export function removeAdminToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage unavailable
  }
}

export function isTokenExpired(token) {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  return Date.now() >= payload.exp * 1000;
}

export function isAuthenticated() {
  const token = getAdminToken();
  if (!token || !token.trim()) return false;
  if (isTokenExpired(token)) {
    removeAdminToken();
    return false;
  }
  return true;
}

// Request interceptor: Attach Authorization Bearer token if present
adminApiClient.interceptors.request.use(
  (config) => {
    const token = getAdminToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Purge token on 401
adminApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      removeAdminToken();
    }
    return Promise.reject(error);
  }
);

/**
 * Admin Login API
 * POST /api/admin/login
 */
export async function adminLogin(username, password) {
  const response = await adminApiClient.post('/api/admin/login', {
    username,
    password,
  });

  if (response.data?.token) {
    setAdminToken(response.data.token);
  }
  return response.data;
}

/**
 * Verify Admin Session
 * GET /api/admin/session
 */
export async function verifyAdminSession() {
  const response = await adminApiClient.get('/api/admin/session');
  return response.data;
}

/**
 * Fetch Lost Reports (supports filters, sorting, pagination)
 * GET /api/admin/lost-reports
 */
export async function getActiveLostReports(params = {}) {
  const response = await adminApiClient.get('/api/admin/lost-reports', { params });
  return response.data;
}

/**
 * Fetch Found Queries (supports filters, sorting, pagination)
 * GET /api/admin/found-queries
 */
export async function getPendingFoundQueries(params = {}) {
  const response = await adminApiClient.get('/api/admin/found-queries', { params });
  return response.data;
}

/**
 * Update Lost Report status / internal staff notes
 * PATCH /api/admin/lost-reports/:id
 */
export async function updateLostReport(id, updates) {
  const response = await adminApiClient.patch(`/api/admin/lost-reports/${id}`, updates);
  return response.data;
}

/**
 * Update Found Query status / internal staff notes
 * PATCH /api/admin/found-queries/:id
 */
export async function updateFoundQuery(id, updates) {
  const response = await adminApiClient.patch(`/api/admin/found-queries/${id}`, updates);
  return response.data;
}

/**
 * Permanently purge a rejected case record
 * DELETE /api/admin/rejected/:kind/:id
 */
export async function purgeRejectedRecord(kind, id, resolutionNote) {
  const response = await adminApiClient.delete(`/api/admin/rejected/${kind}/${id}`, {
    data: { resolutionNote },
  });
  return response.data;
}

/**
 * Securely fetch an authenticated evidence image as a Blob URL.
 * Sends JWT via Authorization header (never in URL query string).
 */
export async function fetchEvidenceImageUrl(filename, { signal } = {}) {
  const response = await adminApiClient.get(`/api/admin/media/${encodeURIComponent(filename)}`, {
    responseType: 'blob',
    signal,
  });
  return URL.createObjectURL(response.data);
}

/**
 * Resolve Match
 * POST /api/admin/resolve
 * Preserves support for both object payload and positional arguments.
 */
export async function resolveMatch(lostReportIdOrPayload, foundQueryId, resolvedCategory, resolutionNote) {
  let body;
  if (
    lostReportIdOrPayload &&
    typeof lostReportIdOrPayload === 'object' &&
    !Array.isArray(lostReportIdOrPayload)
  ) {
    body = {
      lostReportId: lostReportIdOrPayload.lostReportId,
      foundQueryId: lostReportIdOrPayload.foundQueryId,
      resolvedCategory: lostReportIdOrPayload.resolvedCategory,
      resolutionNote: lostReportIdOrPayload.resolutionNote,
    };
  } else {
    body = {
      lostReportId: lostReportIdOrPayload,
      foundQueryId,
      resolvedCategory,
      resolutionNote,
    };
  }

  const response = await adminApiClient.post('/api/admin/resolve', body);
  return response.data;
}

/**
 * Fetch Real Anonymized Admin Metrics & Recent Activity
 * GET /api/admin/metrics
 */
export async function getAdminMetrics() {
  const response = await adminApiClient.get('/api/admin/metrics');
  return response.data;
}

/**
 * Fetch Anonymized Audit Logs (Case History)
 * GET /api/admin/audit-logs
 */
export async function getAuditLogs() {
  const response = await adminApiClient.get('/api/admin/audit-logs');
  return response.data;
}

/**
 * List all admin accounts
 * GET /api/admin/admins
 */
export async function getAdmins() {
  const response = await adminApiClient.get('/api/admin/admins');
  return response.data;
}

/**
 * Create a new admin account
 * POST /api/admin/admins
 */
export async function createAdmin({ username, password }) {
  const response = await adminApiClient.post('/api/admin/admins', { username, password });
  return response.data;
}

/**
 * Reset an admin's password
 * PATCH /api/admin/admins/:id/password
 */
export async function resetAdminPassword(id, password) {
  const response = await adminApiClient.patch(`/api/admin/admins/${id}/password`, { password });
  return response.data;
}

/**
 * Admin Logout
 */
export function adminLogout() {
  removeAdminToken();
}
