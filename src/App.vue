<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
    <UnpricedEventsView v-if="route === 'admin/unpriced-events'" />
    <CostOverviewView v-else />
  </div>
</template>

<script setup>
// Path-based view switcher. Inside the shell, the cost-mfe is mounted at
// /cost/* via Module Federation — sub-paths come through window.location.
// In standalone dev, vue-router's hash mode puts the path after #/.
// Both are matched so deep-links from MissingPricingBanner work the same way
// regardless of host.
import { ref, onMounted, onUnmounted } from 'vue'
import CostOverviewView from './views/CostOverviewView.vue'
import UnpricedEventsView from './views/UnpricedEventsView.vue'

function readRoute() {
  const path = window.location.pathname || ''
  const hash = window.location.hash || ''
  if (path.includes('/admin/unpriced-events') || hash.includes('/admin/unpriced-events')) {
    return 'admin/unpriced-events'
  }
  return ''
}

const route = ref(readRoute())
function update() { route.value = readRoute() }

onMounted(() => {
  window.addEventListener('popstate', update)
  window.addEventListener('hashchange', update)
})
onUnmounted(() => {
  window.removeEventListener('popstate', update)
  window.removeEventListener('hashchange', update)
})
</script>
