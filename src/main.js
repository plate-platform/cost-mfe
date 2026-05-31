import './style.css'
import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import CostOverviewView from './views/CostOverviewView.vue'

// Theme sync with shell — same pattern as chat-mfe.
function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

// Auth-token handoff from the shell (MicroFrontendView.vue postMessage flow).
// The shell broadcasts plate:auth:token on iframe load and on every token
// refresh. We mirror it into window.__PLATE_AUTH_TOKEN__ so costApi.js
// (and anything else in this MFE) can attach Authorization: Bearer <token>
// without per-component subscription.
//
// Race condition: onMounted fetches in CostOverviewView fire synchronously,
// but the token arrives on a postMessage tick *after* mount. To stop the
// first batch from going out unauthenticated, we expose a Promise
// (window.__PLATE_AUTH_READY__) that resolves when either:
//   - a token arrives (plate:auth:token)
//   - the shell signals auth is disabled (plate:auth:disabled)
//   - we're running standalone (no parent iframe)
//   - 3-second safety timeout, so a misconfigured shell never freezes the UI.
// costApi.js awaits this before every request.
let resolveAuthReady
window.__PLATE_AUTH_READY__ = new Promise((resolve) => { resolveAuthReady = resolve })
function markAuthReady() {
  if (resolveAuthReady) { resolveAuthReady(); resolveAuthReady = null }
}

window.addEventListener('message', (event) => {
  const data = event?.data
  if (!data) return
  if (data.type === 'plate:theme:changed') {
    applyTheme(data.theme)
  } else if (data.type === 'plate:auth:token' && data.token) {
    window.__PLATE_AUTH_TOKEN__ = data.token
    markAuthReady()
  } else if (data.type === 'plate:auth:disabled') {
    window.__PLATE_AUTH_TOKEN__ = ''
    markAuthReady()
  } else if (data.type === 'plate:permissions:changed' && data.permissions) {
    window.__PLATE_USER_PERMISSIONS__ = data.permissions
  }
})

// Standalone dev (npm run dev) has no parent iframe; nothing will ever
// broadcast a token, so resolve immediately.
if (window.parent === window) markAuthReady()
// Safety net — if the shell never responds (misconfigured or running OSS
// with no auth wired up), give up after 3s and let the fetch go through.
// cost-api still returns 401 if auth.enabled=true, but the UI surfaces a
// clean error instead of spinning forever.
setTimeout(markAuthReady, 3000)

try {
  const stored = localStorage.getItem('plate_theme')
  if (stored === 'light') applyTheme('light')
  else applyTheme('dark')
} catch { /* localStorage unavailable */ }

if (window.parent !== window) {
  try {
    window.parent.postMessage({ type: 'plate:theme:request' }, '*')
    // Race-condition guard — if the shell already broadcast plate:auth:token
    // before our listener attached (slow iframe boot), this prompts it to
    // resend. MicroFrontendView.vue has an explicit handler for this.
    window.parent.postMessage({ type: 'plate:auth:request-token' }, '*')
  } catch { /* cross-origin restrictions */ }
}

// Local hash router — used in standalone dev. When loaded as a federated
// remote, the shell's router takes over.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'cost-overview', component: CostOverviewView },
  ],
})

createApp(App).use(router).mount('#app')
