<script setup lang="ts">
const { status } = useProject()

const order = ['extracting', 'transcribing', 'translating']

const genSteps = [
  { key: 'extracting', label: 'Extracting audio', icon: 'wave' },
  { key: 'transcribing', label: 'Transcribing speech', icon: 'translate2' }
]
const translateSteps = [{ key: 'translating', label: 'Translating subtitles', icon: 'translate2' }]

const steps = computed(() => (status.value.stage === 'translating' ? translateSteps : genSteps))
const pct = computed(() => Math.round(status.value.progress * 100))

function state(key: string) {
  const cur = order.indexOf(status.value.stage)
  const idx = order.indexOf(key)
  if (status.value.stage === 'done') return 'done'
  if (idx < cur) return 'done'
  if (idx === cur) return 'active'
  return 'pending'
}
</script>

<template>
  <div class="absolute inset-0 z-10 flex items-center justify-center bg-black/55 backdrop-blur-md">
    <div class="w-[86%] max-w-md rounded-2xl border border-white/10 bg-base-850/90 p-6 shadow-2xl">
      <div class="flex items-center gap-4">
        <div class="relative grid h-14 w-14 shrink-0 place-items-center">
          <span class="absolute inset-0 animate-spin rounded-full border-2 border-brand-500/30 border-t-brand-400" />
          <span class="absolute inset-0 animate-ping rounded-full bg-brand-500/10" />
          <AppIcon name="sparkles" :size="22" class="text-brand-300" />
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-white">{{ status.message || 'Working…' }}</p>
          <p class="text-xs text-gray-400">Processing locally, then streaming to the model</p>
        </div>
        <span class="ml-auto font-mono text-sm font-bold text-brand-300">{{ pct }}%</span>
      </div>

      <div class="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div class="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-500" :style="{ width: pct + '%' }" />
      </div>

      <div class="mt-5 space-y-2.5">
        <div v-for="s in steps" :key="s.key" class="flex items-center gap-3">
          <div
            class="grid h-7 w-7 place-items-center rounded-lg transition"
            :class="{
              'bg-emerald-500/15 text-emerald-400': state(s.key) === 'done',
              'bg-brand-600/25 text-brand-300': state(s.key) === 'active',
              'bg-white/5 text-gray-600': state(s.key) === 'pending'
            }"
          >
            <AppIcon v-if="state(s.key) === 'done'" name="check" :size="15" />
            <span v-else-if="state(s.key) === 'active'" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-300/40 border-t-brand-300" />
            <AppIcon v-else :name="s.icon" :size="15" />
          </div>
          <span
            class="text-sm transition"
            :class="{
              'text-gray-200': state(s.key) === 'active',
              'text-gray-400': state(s.key) === 'done',
              'text-gray-600': state(s.key) === 'pending'
            }"
          >{{ s.label }}</span>
          <span v-if="state(s.key) === 'active'" class="ml-auto text-[11px] font-medium text-brand-300">in progress</span>
          <AppIcon v-else-if="state(s.key) === 'done'" name="check" :size="14" class="ml-auto text-emerald-400" />
        </div>
      </div>
    </div>
  </div>
</template>
