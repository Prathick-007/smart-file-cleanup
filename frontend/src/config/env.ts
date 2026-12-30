const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

// Uses env var in production (e.g. https://your-backend.onrender.com/api/v1)
// and falls back to relative '/api/v1' locally via Vite's dev proxy.
export const API_BASE_URL = rawApiBase
  ? rawApiBase.endsWith('/api/v1')
    ? rawApiBase
    : `${rawApiBase}/api/v1`
  : '/api/v1';

export function getWebSocketUrl(): string {
  const configuredWs = (import.meta.env.VITE_WS_URL || '').trim().replace(/\/+$/, '');
  if (configuredWs) {
    return configuredWs.endsWith('/ws/live') ? configuredWs : `${configuredWs}/ws/live`;
  }

  if (rawApiBase) {
    const httpOrigin = rawApiBase.replace(/\/api\/v1$/, '');
    const wsOrigin = httpOrigin.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
    return `${wsOrigin}/ws/live`;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/live`;
}
