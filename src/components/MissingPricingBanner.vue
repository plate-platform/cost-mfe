<template>
  <div
    v-if="count > 0"
    class="rounded-lg border border-rose-300/60 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-900/20 px-4 py-3 mb-4 flex items-start gap-3"
  >
    <ExclamationTriangleIcon class="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
    <div class="flex-1 text-sm text-rose-900 dark:text-rose-100">
      <span class="font-medium">{{ count.toLocaleString() }}</span>
      event{{ count === 1 ? '' : 's' }} in this range have no pricing configured.
      Total cost may be understated.
    </div>
    <a
      :href="adminHref"
      class="text-xs font-medium text-rose-700 dark:text-rose-200 hover:underline whitespace-nowrap"
    >
      View unpriced events →
    </a>
  </div>
</template>

<script setup>
// Plan §17.1 — visible iff summary.missing_pricing_event_count > 0.
// Without this, a low cost number is silently misleading (pricing row missing
// produces $0, not an obvious error).
import { computed } from 'vue'
import { ExclamationTriangleIcon } from '@heroicons/vue/24/outline'

defineProps({
  count: { type: Number, default: 0 },
})

// Deep-link to the unpriced-events admin view. Inside the shell we're
// mounted at /cost so the canonical URL is /cost/admin/unpriced-events.
// In standalone dev (vue-router hash mode) it's #/admin/unpriced-events.
// App.vue's view switcher handles both shapes.
const adminHref = computed(() => {
  if (typeof window === 'undefined') return '#/admin/unpriced-events'
  if (window.location.pathname.startsWith('/cost')) return '/cost/admin/unpriced-events'
  return '#/admin/unpriced-events'
})
</script>
