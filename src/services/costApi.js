// cost-api client wrapper. Plain fetch + bearer token, matching the
// existing `assure-mfe/src/services/assureApi.js` pattern.
//
// URL: window.__PLATE_CONFIG__.COST_API_URL (e.g. http://localhost:8090).
// Auth: window.__PLATE_AUTH_TOKEN__ set by the shell on every token change.

const DEFAULT_TIMEOUT_MS = 12000

function baseUrl() {
  const cfg = window.__PLATE_CONFIG__ || {}
  return cfg.COST_API_URL || 'http://localhost:8090'
}

function authToken() {
  if (window.__PLATE_AUTH_TOKEN__) return window.__PLATE_AUTH_TOKEN__
  try { return localStorage.getItem('plate_auth_token') } catch { return null }
}

async function request(path, { method = 'GET', query = null, signal = null } = {}) {
  // Block on the shell's plate:auth:token broadcast before sending. main.js
  // exposes window.__PLATE_AUTH_READY__ which resolves on token arrival /
  // auth-disabled signal / standalone-dev / 3-second safety timeout. Without
  // this await every onMounted fetch fires before the token postMessage tick
  // and 401s on cost-api.
  if (typeof window !== 'undefined' && window.__PLATE_AUTH_READY__) {
    try { await window.__PLATE_AUTH_READY__ } catch { /* never rejects */ }
  }

  const url = new URL(`${baseUrl()}${path}`)
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
    }
  }
  const token = authToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  // Combine caller's abort signal with our timeout so either can cancel.
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(new Error('timeout')), DEFAULT_TIMEOUT_MS)
  if (signal) {
    if (signal.aborted) ctrl.abort()
    else signal.addEventListener('abort', () => ctrl.abort(), { once: true })
  }

  try {
    const res = await fetch(url, { method, headers, signal: ctrl.signal })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      const err = new Error(`cost-api ${res.status}: ${text.slice(0, 200)}`)
      err.status = res.status
      throw err
    }
    if (res.status === 204) return null
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

// ─── Endpoints ─────────────────────────────────────────────────────────────

/** GET /api/v1/cost/summary */
export function getSummary(filters, opts) {
  return request('/api/v1/cost/summary', { query: filters, ...opts })
}

/** GET /api/v1/cost/by-component */
export function getByComponent(filters, opts) {
  return request('/api/v1/cost/by-component', { query: filters, ...opts })
}

/** GET /api/v1/cost/by-model */
export function getByModel(filters, opts) {
  return request('/api/v1/cost/by-model', { query: filters, ...opts })
}

/** GET /api/v1/cost/by-project */
export function getByProject(filters, opts) {
  return request('/api/v1/cost/by-project', { query: filters, ...opts })
}

/** GET /api/v1/cost/runs/{run_id} */
export function getRun(runId, opts) {
  return request(`/api/v1/cost/runs/${encodeURIComponent(runId)}`, opts)
}

/** GET /api/v1/admin/backfill-status — drives the launch banner (plan §17.4). */
export function getBackfillStatus(opts) {
  return request('/api/v1/admin/backfill-status', opts)
}

/** GET /api/v1/admin/unpriced-events — admin/ops view (plan §17.3). */
export function getUnpricedEvents(filters, opts) {
  return request('/api/v1/admin/unpriced-events', { query: filters, ...opts })
}
