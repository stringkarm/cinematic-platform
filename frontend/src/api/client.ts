import { handleMockApi } from './mockApi';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('cinematic_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    // If deployed as static frontend on Vercel without a backend, Vercel returns HTML (index.html) or 404/405
    if (!isJson || res.status === 404 || res.status === 405 || res.status >= 500) {
      return await handleMockApi<T>(path, options);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  } catch (err) {
    // Network / ECONNREFUSED error when backend server is not running
    if (err instanceof TypeError) {
      return await handleMockApi<T>(path, options);
    }
    throw err;
  }
}
