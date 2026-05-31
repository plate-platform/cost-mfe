<template>
  <div class="rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 p-5">
    <div class="flex items-center justify-between mb-2">
      <span class="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">{{ label }}</span>
      <component v-if="icon" :is="icon" class="w-4 h-4 text-slate-400 dark:text-slate-500" />
    </div>
    <div class="text-2xl font-semibold text-slate-900 dark:text-slate-100">
      <slot>{{ value }}</slot>
    </div>
    <div v-if="$slots.detail || detail" class="mt-1 text-xs text-slate-500 dark:text-slate-400">
      <slot name="detail">{{ detail }}</slot>
    </div>
  </div>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], default: '' },
  detail: { type: String, default: '' },
  // Heroicons compile to functional render components in Vue 3, which Vue
  // typechecks as Function not Object — accept both so we don't warn.
  icon: { type: [Object, Function], default: null },
})
</script>
