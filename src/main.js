import './style.css'
import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import CostOverviewView from './views/CostOverviewView.vue'

// Theme sync with shell — same pattern as chat-mfe.
function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

window.addEventListener('message', (event) => {
  const data = event?.data
  if (data && data.type === 'plate:theme:changed') applyTheme(data.theme)
})

try {
  const stored = localStorage.getItem('plate_theme')
  if (stored === 'light') applyTheme('light')
  else applyTheme('dark')
} catch { /* localStorage unavailable */ }

if (window.parent !== window) {
  try { window.parent.postMessage({ type: 'plate:theme:request' }, '*') }
  catch { /* cross-origin restrictions */ }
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
