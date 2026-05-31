<template>
  <div
    v-if="visible"
    class="rounded-lg border border-amber-300/60 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 mb-4 flex items-start gap-3"
  >
    <InformationCircleIcon class="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
    <div class="text-sm text-amber-900 dark:text-amber-100">
      Data available since launch. Historical Assure data will appear after migration completes.
      <span v-if="status" class="text-xs ml-1 text-amber-700/80 dark:text-amber-200/70">
        (backfill: {{ status }})
      </span>
    </div>
  </div>
</template>

<script setup>
// Plan §17.4 — controlled by historical_backfill_status, NOT reconciliation
// variance. Visible iff the value !== 'complete'.
import { InformationCircleIcon } from '@heroicons/vue/24/outline'
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, default: 'not_started' },
})

const visible = computed(() => props.status !== 'complete')
</script>
