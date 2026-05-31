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
// without per-component subscription. plate:auth:disabled means the shell
// is running with AUTH_ENABLED=false; we set an empty token so callers know
// not to bother with auth headers.
window.addEventListener('message', (event) => {
  const data = event?.data
  if (!data) return
  if (data.type === 'plate:theme:changed') {
    applyTheme(data.theme)
  } else if (data.type === 'plate:auth:token' && data.token) {
    window.__PLATE_AUTH_TOKEN__ = data.token
  } else if (data.type === 'plate:auth:disabled') {
    window.__PLATE_AUTH_TOKEN__ = ''
  } else if (data.type === 'plate:permissions:changed' && data.permissions) {
    window.__PLATE_USER_PERMISSIONS__ = data.permissions
  }
})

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
