<template>
  <div class="max-w-7xl mx-auto px-6 py-8">
    <!-- Header with back link -->
    <div class="flex items-start justify-between mb-6">
      <div>
        <a :href="backHref" class="inline-flex items-center text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-2">
          <ArrowLeftIcon class="w-4 h-4 mr-1" />
          Back to overview
        </a>
        <h1 class="text-2xl font-semibold tracking-tight">Unpriced events</h1>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {{ rangeLabel }} · Events captured with usage but no pricing row matched
        </p>
      </div>
      <div class="flex items-center gap-2">
        <select
          v-model="rangeDays"
          class="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option :value="7">Last 7 days</option>
          <option :value="30">Last 30 days</option>
          <option :value="90">Last 90 days</option>
          <option :value="365">Last 12 months</option>
        </select>
        <button
          @click="refresh"
          :disabled="loading"
          class="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
        >
          {{ loading ? 'Loading…' : 'Refresh' }}
        </button>
      </div>
    </div>

    <!-- Explanatory note -->
    <div class="rounded-lg border border-violet-300/60 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-900/20 px-4 py-3 mb-6 text-sm text-violet-900 dark:text-violet-100">
      <p class="font-medium mb-1">What you're seeing</p>
      <p>
        These events landed in the ledger with token counts from the provider but
        no matching row in <code class="text-xs font-mono">ai_model_pricing</code>.
        After adding the missing rate-card row, run the
        <code class="text-xs font-mono">recompute-pricing</code> CLI to backfill cost
        on these events.
      </p>
    </div>

    <!-- Error state -->
    <div
      v-if="error"
      class="rounded-lg border border-rose-300/60 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-900/20 px-4 py-3 mb-4 text-sm text-rose-900 dark:text-rose-100"
    >
      Failed to load unpriced events: {{ error }}
    </div>

    <!-- Rows table -->
    <section class="rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
      <header class="px-5 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h2 class="text-sm font-medium tracking-wide uppercase text-slate-600 dark:text-slate-300">
          By provider / model
        </h2>
        <span class="text-xs text-slate-400">{{ rows.length }} {{ rows.length === 1 ? 'group' : 'groups' }}</span>
      </header>
      <table class="w-full text-sm">
        <thead class="text-xs text-slate-500 dark:text-slate-400 uppercase">
          <tr>
            <th class="text-left px-5 py-2 font-medium">Provider / Model</th>
            <th class="text-right px-5 py-2 font-medium">Events</th>
            <th class="text-right px-5 py-2 font-medium">Input tokens</th>
            <th class="text-right px-5 py-2 font-medium">Output tokens</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && !rows.length">
            <td colspan="4" class="px-5 py-6 text-center text-slate-400">Loading…</td>
          </tr>
          <tr v-else-if="!rows.length">
            <td colspan="4" class="px-5 py-6 text-center text-slate-400">
              No unpriced events in this range — all captured events have matching pricing rows.
            </td>
          </tr>
          <tr
            v-for="row in rows"
            :key="row.provider + ':' + row.model"
            class="border-t border-slate-100 dark:border-slate-700/50"
          >
            <td class="px-5 py-2 font-mono text-xs">
              <div>{{ row.model }}</div>
              <div class="text-slate-400">{{ row.provider }}</div>
            </td>
            <td class="px-5 py-2 text-right tabular-nums font-medium">{{ row.event_count.toLocaleString() }}</td>
            <td class="px-5 py-2 text-right tabular-nums">{{ row.input_tokens.toLocaleString() }}</td>
            <td class="px-5 py-2 text-right tabular-nums">{{ row.output_tokens.toLocaleString() }}</td>
          </tr>
        </tbody>
        <tfoot v-if="rows.length" class="text-xs text-slate-500 dark:text-slate-400">
          <tr class="border-t border-slate-200 dark:border-slate-700">
            <td class="px-5 py-2 font-medium uppercase tracking-wide">Total</td>
            <td class="px-5 py-2 text-right tabular-nums font-medium">{{ totalEvents.toLocaleString() }}</td>
            <td class="px-5 py-2 text-right tabular-nums">{{ totalInput.toLocaleString() }}</td>
            <td class="px-5 py-2 text-right tabular-nums">{{ totalOutput.toLocaleString() }}</td>
          </tr>
        </tfoot>
      </table>
    </section>

    <!-- CLI snippet for ops -->
    <section v-if="rows.length" class="mt-6 rounded-xl border bg-slate-900 border-slate-700 text-slate-200 px-5 py-4 text-xs font-mono">
      <p class="text-slate-400 mb-2 font-sans uppercase tracking-wide text-[10px]">After adding the pricing row, run:</p>
      <pre class="overflow-x-auto"><code># For each provider/model above, e.g.:
go run ./cmd/recompute-pricing \
  --cost-dsn="$POSTGRES_DSN" \
  --provider={{ rows[0].provider }} \
  --model={{ rows[0].model }} \
  --from={{ fromIso }} \
  --to={{ toIso }} \
  --dry-run</code></pre>
    </section>

    <footer class="mt-8 text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-700 pt-4">
      Pricing is configured in the <code class="text-[11px] font-mono">ai_model_pricing</code> table.
      Per plan §9.4, customer-specific rate-card rows take precedence over the default rate card.
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { ArrowLeftIcon } from '@heroicons/vue/24/outline'
import { getUnpricedEvents } from '../services/costApi.js'

const rangeDays = ref(30)
const loading = ref(true)
const error = ref(null)
const rows = ref([])

const rangeLabel = computed(() => {
  switch (rangeDays.value) {
    case 7:   return 'Last 7 days'
    case 90:  return 'Last 90 days'
    case 365: return 'Last 12 months'
    default:  return 'Last 30 days'
  }
})

const fromDate = computed(() => new Date(Date.now() - rangeDays.value * 24 * 3600 * 1000))
const toDate = computed(() => new Date())
const fromIso = computed(() => fromDate.value.toISOString())
const toIso = computed(() => toDate.value.toISOString())

const totalEvents = computed(() => rows.value.reduce((acc, r) => acc + r.event_count, 0))
const totalInput = computed(() => rows.value.reduce((acc, r) => acc + r.input_tokens, 0))
const totalOutput = computed(() => rows.value.reduce((acc, r) => acc + r.output_tokens, 0))

// Back-link route. Inside the shell we live at /cost/admin/unpriced-events;
// in standalone dev we live at #/admin/unpriced-events. Match each case so
// the link clears the admin sub-path correctly.
const backHref = computed(() => {
  if (window.location.pathname.startsWith('/cost/')) return '/cost'
  return '#/'
})

let abortCtrl = null

async function refresh() {
  if (abortCtrl) abortCtrl.abort()
  abortCtrl = new AbortController()
  loading.value = true
  error.value = null
  try {
    const res = await getUnpricedEvents(
      { from: fromIso.value, to: toIso.value },
      { signal: abortCtrl.signal },
    )
    rows.value = res?.rows ?? []
  } catch (err) {
    if (err?.name !== 'AbortError') error.value = err?.message ?? String(err)
  } finally {
    loading.value = false
  }
}

watch(rangeDays, () => refresh())
onMounted(refresh)
onUnmounted(() => { if (abortCtrl) abortCtrl.abort() })
</script>
