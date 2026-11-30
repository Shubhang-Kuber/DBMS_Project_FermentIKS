const BASE = import.meta.env.VITE_API_URL;

export function getToken() { return localStorage.getItem('token'); }
export function getLab() {
  try { return JSON.parse(localStorage.getItem('lab')); } catch { return null; }
}
export function saveSession(token, lab) {
  localStorage.setItem('token', token);
  localStorage.setItem('lab', JSON.stringify(lab));
}
export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('lab');
}

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function request(method, path, body) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  // A 401 on the login call itself just means bad credentials, not an expired session.
  if (res.status === 401 && path !== '/auth/login') {
    clearSession();
    window.location.assign('/login');
    throw new ApiError(401, 'Session expired');
  }
  if (!res.ok) throw new ApiError(res.status, (data && (data.error || data.message)) || res.statusText);
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b),
  put: (p, b) => request('PUT', p, b),
};
