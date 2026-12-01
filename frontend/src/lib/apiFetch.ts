/**
 * Thin fetch wrapper used by all authenticated API calls.
 *
 * Usage:
 *   import { apiFetch } from './apiFetch';
 *   const data = await apiFetch<MyType>('/api/some/endpoint', { method: 'POST', body: JSON.stringify(payload) }, token);
 *
 * Rules:
 * - If a token is provided it is sent as `Authorization: Bearer <token>`.
 * - Content-Type is set to application/json unless the caller overrides it.
 * - Non-2xx responses throw an Error with the server's `message` or `error` field.
 * - The base URL is NOT prepended here because Vite's dev proxy already handles
 *   `/api/*` → Spring Boot, and in production the SPA is served from the same origin.
 */

import { getGlobalToken } from '../context/AuthContext';

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const effectiveToken = token || getGlobalToken();
  if (effectiveToken) {
    headers.set('Authorization', `Bearer ${effectiveToken}`);
  }

  const res = await fetch(path, { ...options, headers });

  // Try to parse JSON; fall back to plain text for error messages.
  const contentType = res.headers.get('content-type') ?? '';
  let body: unknown;
  if (contentType.includes('application/json')) {
    body = await res.json();
  } else {
    body = { message: await res.text() };
  }

  if (!res.ok) {
    const msg =
      (body as Record<string, unknown>)?.message as string ||
      (body as Record<string, unknown>)?.error as string ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return body as T;
}
