<template>
  <div class="max-w-7xl mx-auto px-6 py-8">
    <!-- Header -->
    <div class="flex items-start justify-between mb-6">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">AI Cost</h1>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {{ rangeLabel }} · All costs in USD
        </p>
      </div>
      <div class="flex items-center gap-2">
        <select
          v-model="rangeDays"
          class="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option :value="1">Last 24 hours</option>
          <option :value="7">Last 7 days</option>
          <option :value="30">Last 30 days</option>
          <option :value="90">Last 90 days</option>
        </select>
        <select
          v-model="payerFilter"
          class="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="">All payers</option>
          <option value="plate_managed">Plate-managed</option>
          <option value="customer_byok">Customer BYOK</option>
        </select>
      </div>
    </div>

    <!-- Launch banner — driven by historical_backfill_status. -->
    <LaunchBanner :status="backfillStatus" />

    <!-- Missing-pricing banner — driven by summary.missing_pricing_event_count. -->
    <MissingPricingBanner v-if="summary" :count="summary.missing_pricing_event_count" />

    <!-- Error state -->
    <div
      v-if="error"
      class="rounded-lg border border-rose-300/60 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-900/20 px-4 py-3 mb-4 text-sm text-rose-900 dark:text-rose-100"
    >
      Failed to load cost data: {{ error }}
    </div>

    <!-- Stat cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <StatCard label="Total cost" :icon="CurrencyDollarIcon">
        <span v-if="loading" class="text-slate-400">···</span>
        <span v-else>{{ formatUSD(summary?.total_cost_usd ?? 0) }}</span>
      </StatCard>
      <StatCard label="AI calls">
        <span v-if="loading" class="text-slate-400">···</span>
        <span v-else>{{ (summary?.event_count ?? 0).toLocaleString() }}</span>
        <template #detail>
          {{ ((summary?.total_input_tokens ?? 0) + (summary?.total_output_tokens ?? 0)).toLocaleString() }} tokens
        </template>
      </StatCard>
      <StatCard label="Plate-managed">
        <span v-if="loading" class="text-slate-400">···</span>
        <span v-else>{{ formatUSD(summary?.plate_managed_cost_usd ?? 0) }}</span>
        <template #detail>
          {{ (summary?.plate_managed_event_count ?? 0).toLocaleString() }} calls
        </template>
      </StatCard>
      <StatCard label="Customer BYOK">
        <span v-if="loading" class="text-slate-400">···</span>
        <span v-else>{{ formatUSD(summary?.customer_byok_cost_usd ?? 0) }}</span>
        <template #detail>
          {{ (summary?.customer_byok_event_count ?? 0).toLocaleString() }} calls
        </template>
      </StatCard>
    </div>

    <!-- By-component + By-model side by side -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <header class="px-5 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h2 class="text-sm font-medium tracking-wide uppercase text-slate-600 dark:text-slate-300">By component</h2>
          <span class="text-xs text-slate-400">{{ byComponent.length }} rows</span>
        </header>
        <table class="w-full text-sm">
          <thead class="text-xs text-slate-500 dark:text-slate-400 uppercase">
            <tr>
              <th class="text-left px-5 py-2 font-medium">Component</th>
              <th class="text-right px-5 py-2 font-medium">Calls</th>
              <th class="text-right px-5 py-2 font-medium">Cost</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading && !byComponent.length">
              <td colspan="3" class="px-5 py-4 text-center text-slate-400">Loading…</td>
            </tr>
            <tr v-else-if="!byComponent.length">
              <td colspan="3" class="px-5 py-4 text-center text-slate-400">No data in this range</td>
            </tr>
            <tr
              v-for="row in byComponent"
              :key="row.component"
              class="border-t border-slate-100 dark:border-slate-700/50"
            >
              <td class="px-5 py-2 font-mono text-xs">{{ row.component }}</td>
              <td class="px-5 py-2 text-right tabular-nums">{{ row.event_count.toLocaleString() }}</td>
              <td class="px-5 py-2 text-right tabular-nums font-medium">{{ formatUSD(row.total_cost_usd) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <header class="px-5 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h2 class="text-sm font-medium tracking-wide uppercase text-slate-600 dark:text-slate-300">By model</h2>
          <span class="text-xs text-slate-400">{{ byModel.length }} rows</span>
        </header>
        <table class="w-full text-sm">
          <thead class="text-xs text-slate-500 dark:text-slate-400 uppercase">
            <tr>
              <th class="text-left px-5 py-2 font-medium">Provider / Model</th>
              <th class="text-right px-5 py-2 font-medium">Calls</th>
              <th class="text-right px-5 py-2 font-medium">Cost</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading && !byModel.length">
              <td colspan="3" class="px-5 py-4 text-center text-slate-400">Loading…</td>
            </tr>
            <tr v-else-if="!byModel.length">
              <td colspan="3" class="px-5 py-4 text-center text-slate-400">No data in this range</td>
            </tr>
            <tr
              v-for="row in byModel"
              :key="row.provider + ':' + row.model"
              class="border-t border-slate-100 dark:border-slate-700/50"
            >
              <td class="px-5 py-2 font-mono text-xs">
                <div>{{ row.model }}</div>
                <div class="text-slate-400">{{ row.provider }}</div>
              </td>
              <td class="px-5 py-2 text-right tabular-nums">{{ row.event_count.toLocaleString() }}</td>
              <td class="px-5 py-2 text-right tabular-nums font-medium">{{ formatUSD(row.total_cost_usd) }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <!-- By-project (cross-cutting view) -->
    <section class="mt-4 rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
      <header class="px-5 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h2 class="text-sm font-medium tracking-wide uppercase text-slate-600 dark:text-slate-300">By project</h2>
        <span class="text-xs text-slate-400">{{ byProject.length }} rows</span>
      </header>
      <table class="w-full text-sm">
        <thead class="text-xs text-slate-500 dark:text-slate-400 uppercase">
          <tr>
            <th class="text-left px-5 py-2 font-medium">Project</th>
            <th class="text-right px-5 py-2 font-medium">Calls</th>
            <th class="text-right px-5 py-2 font-medium">Tokens</th>
            <th class="text-right px-5 py-2 font-medium">Cost</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && !byProject.length">
            <td colspan="4" class="px-5 py-4 text-center text-slate-400">Loading…</td>
          </tr>
          <tr v-else-if="!byProject.length">
            <td colspan="4" class="px-5 py-4 text-center text-slate-400">No data in this range</td>
          </tr>
          <tr
            v-for="row in byProject"
            :key="(row.project_id ?? '__none__') + ':' + (row.component ?? '')"
            class="border-t border-slate-100 dark:border-slate-700/50"
          >
            <td class="px-5 py-2 font-mono text-xs">
              <span v-if="row.project_id">{{ row.project_id }}</span>
              <span v-else-if="row.component" class="text-slate-500">
                <span class="text-slate-900 dark:text-slate-100">{{ row.component }}</span>
                <span class="italic text-slate-400"> (no project context)</span>
              </span>
              <span v-else class="italic text-slate-400">(unattributed)</span>
            </td>
            <td class="px-5 py-2 text-right tabular-nums">{{ row.event_count.toLocaleString() }}</td>
            <td class="px-5 py-2 text-right tabular-nums">
              {{ (row.input_tokens + row.output_tokens).toLocaleString() }}
            </td>
            <td class="px-5 py-2 text-right tabular-nums font-medium">{{ formatUSD(row.total_cost_usd) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <footer class="mt-8 text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-700 pt-4">
      Detailed usage data is retained for 24 months. Monthly finance/reconciliation records
      are retained for 7 years. Prompts and responses are not stored.
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { CurrencyDollarIcon } from '@heroicons/vue/24/outline'
import StatCard from '../components/StatCard.vue'
import LaunchBanner from '../components/LaunchBanner.vue'
import MissingPricingBanner from '../components/MissingPricingBanner.vue'
import {
  getSummary,
  getByComponent,
  getByModel,
  getByProject,
  getBackfillStatus,
} from '../services/costApi.js'

// ── Filter state (URL hash params would be a v2 add) ──────────────────────
const rangeDays = ref(30)
const payerFilter = ref('')

// Deep-link from Assure tab pre-sets filters via URL.
// Shell mounts cost-mfe at /cost — query string is in window.location.search
//   (e.g. /cost?component=assure&project_id=xyz).
// In standalone dev (`npm run dev`) the hash router puts the query after #.
const deepLinkFilters = parseDeepLinkFilters()
const componentFilter = ref(deepLinkFilters.component ?? '')
const projectFilter = ref(deepLinkFilters.project_id ?? '')
const environmentFilter = ref(deepLinkFilters.environment ?? '')

function parseDeepLinkFilters() {
  try {
    if (window.location.search) {
      return Object.fromEntries(new URLSearchParams(window.location.search).entries())
    }
    const hash = window.location.hash || ''
    const q = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : ''
    return Object.fromEntries(new URLSearchParams(q).entries())
  } catch {
    return {}
  }
}

// ── Data state ────────────────────────────────────────────────────────────
const loading = ref(true)
const error = ref(null)
const summary = ref(null)
const byComponent = ref([])
const byModel = ref([])
const byProject = ref([])
const backfillStatus = ref('not_started')

const rangeLabel = computed(() => {
  switch (rangeDays.value) {
    case 1:  return 'Last 24 hours'
    case 7:  return 'Last 7 days'
    case 90: return 'Last 90 days'
    default: return 'Last 30 days'
  }
})

function currentFilters() {
  const now = new Date()
  const from = new Date(now.getTime() - rangeDays.value * 24 * 3600 * 1000)
  return {
    from: from.toISOString(),
    to: now.toISOString(),
    payer: payerFilter.value || undefined,
    component: componentFilter.value || undefined,
    project_id: projectFilter.value || undefined,
    environment: environmentFilter.value || undefined,
  }
}

let abortCtrl = null

async function refresh() {
  if (abortCtrl) abortCtrl.abort()
  abortCtrl = new AbortController()
  loading.value = true
  error.value = null
  const filters = currentFilters()
  const opts = { signal: abortCtrl.signal }
  try {
    const [sum, comp, mod, proj] = await Promise.all([
      getSummary(filters, opts),
      getByComponent(filters, opts),
      getByModel(filters, opts),
      getByProject(filters, opts),
    ])
    summary.value = sum
    byComponent.value = comp.rows ?? []
    byModel.value = mod.rows ?? []
    byProject.value = proj.rows ?? []
  } catch (err) {
    if (err?.name !== 'AbortError') error.value = err?.message ?? String(err)
  } finally {
    loading.value = false
  }
}

async function loadBackfillStatus() {
  try {
    const r = await getBackfillStatus()
    backfillStatus.value = r?.value ?? 'not_started'
  } catch {
    // Banner falls back to 'not_started' on error — better visible than missing.
  }
}

watch([rangeDays, payerFilter, componentFilter, projectFilter, environmentFilter], () => {
  refresh()
})

onMounted(() => {
  loadBackfillStatus()
  refresh()
})

onUnmounted(() => {
  if (abortCtrl) abortCtrl.abort()
})

// ── Formatting ────────────────────────────────────────────────────────────
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})
function formatUSD(n) {
  return usd.format(Number(n) || 0)
}
</script>
