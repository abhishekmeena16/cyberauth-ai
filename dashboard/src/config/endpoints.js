/**
 * Centralized API, telemetry ingestion, and WebSocket endpoint resolver.
 * Falls back to relative `/api/v1` and same-host `/ws/risk-feed` when Vite proxy is used locally,
 * and targets the configured Render backend origin when deployed on Vercel.
 */

function normalizeOrigin(url) {
  const trimmed = String(url || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

const rawApiBase = normalizeOrigin(import.meta.env.VITE_API_BASE_URL);
const rawBackendOrigin = normalizeOrigin(import.meta.env.VITE_BACKEND_URL);

export const API_BASE = rawApiBase || (rawBackendOrigin ? `${rawBackendOrigin}/api/v1` : '/api/v1');
export const BEHAVIOR_EVENT_ENDPOINT = `${API_BASE}/behavior/event`;

export function getWsRiskFeedUrl() {
  const explicitWs = String(import.meta.env.VITE_WS_URL || '').trim().replace(/\/+$/, '');
  if (explicitWs) return explicitWs;

  const originSource =
    rawBackendOrigin ||
    (/^https?:\/\//i.test(API_BASE) ? API_BASE.replace(/\/api\/v1$/i, '') : '');

  if (originSource) {
    const parsed = new URL(originSource);
    const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProto}//${parsed.host}/ws/risk-feed`;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/risk-feed`;
}
