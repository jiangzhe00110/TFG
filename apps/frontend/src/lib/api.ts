// Prefer same-origin '/api' in production (nginx 8080),
// but in dev (Next on 3000, API on 3001) default to backend port to avoid 404 from Next server.
const runtimeDefaultBase =
  typeof window !== 'undefined' && window.location.port === '3000'
    ? 'http://127.0.0.1:3001/api'
    : '/api';

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || runtimeDefaultBase;

async function request<T>(path: string, init?: any): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return (await res.json()) as T;
  return (await res.text()) as unknown as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: any) => request<T>(path, { method: 'POST', body: JSON.stringify(body || {}) }),
  put: <T>(path: string, body?: any) => request<T>(path, { method: 'PUT', body: JSON.stringify(body || {}) }),
  patch: <T>(path: string, body?: any) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body || {}) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
