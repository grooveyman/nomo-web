import { API_BASE_URL } from '../config';

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let token: string | null = sessionStorage.getItem('nomo_jwt');
let onUnauthorized: () => void = () => {};

export const setToken = (t: string | null) => {
  token = t;
  if (t) sessionStorage.setItem('nomo_jwt', t);
  else sessionStorage.removeItem('nomo_jwt');
};
export const getToken = () => token;
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.json !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const { json, ...rest } = init;
  const res = await fetch(API_BASE_URL + path, {
    ...rest,
    headers: { ...headers, ...(init.headers as Record<string, string>) },
    body: json !== undefined ? JSON.stringify(json) : init.body,
  });
  if (res.status === 204) return undefined as T;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const code = body?.error?.code ?? 'ERROR';
    const message = body?.error?.message ?? res.statusText;
    if (res.status === 401 && !path.startsWith('/v1/auth/login')) {
      setToken(null);
      onUnauthorized();
    }
    throw new ApiError(res.status, code, message);
  }
  return body as T;
}

/** Downloads a file that needs the JWT (CSV export). */
export async function download(path: string, filename: string) {
  const res = await fetch(API_BASE_URL + path, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) {
    if (res.status === 401) {
      setToken(null);
      onUnauthorized();
    }
    let message = 'Download failed';
    try {
      const body = await res.json();
      message = body?.error?.message ?? message;
    } catch {
      /* body was not JSON */
    }
    throw new ApiError(res.status, 'DOWNLOAD_FAILED', message);
  }
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
