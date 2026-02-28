const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.crewdone.io';

export const getToken = (): string | null =>
  typeof window !== 'undefined' ? localStorage.getItem('crew_token') : null;

export const setToken = (token: string): void =>
  localStorage.setItem('crew_token', token);

export const clearAuth = (): void => {
  localStorage.removeItem('crew_token');
  localStorage.removeItem('crew_user');
};

export const getUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(localStorage.getItem('crew_user') || 'null');
  } catch { return null; }
};

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
}

export async function apiFetch(path: string, options: FetchOptions = {}): Promise<Response | null> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    clearAuth();
    window.location.href = '/login';
    return null;
  }

  return res;
}

export const apiGet = async (path: string) => {
  const res = await apiFetch(path);
  if (!res || !res.ok) return null;
  return res.json();
};

export const apiPost = async (path: string, body: object) =>
  apiFetch(path, { method: 'POST', body: JSON.stringify(body) });
