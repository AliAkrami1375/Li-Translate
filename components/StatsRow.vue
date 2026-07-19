<script setup lang="ts">
const stats = [
  { icon: 'bolt', color: 'text-amber-300', value: '99.2%', label: 'Accuracy', sub: 'Whisper-grade models' },
  { icon: 'globe', color: 'text-brand-400', value: '100+', label: 'Languages', sub: 'Transcribe & translate' },
  { icon: 'clock', color: 'text-sky-400', value: '10x', label: 'Faster', sub: 'Than manual work' },
  { icon: 'shield', color: 'text-emerald-400', value: 'Local', label: 'Private', sub: 'Audio stays in browser' }
]
</script>

<template>
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <div v-for="s in stats" :key="s.label" class="card flex items-center gap-3 p-4">
      <div class="grid h-11 w-11 place-items-center rounded-xl bg-white/5" :class="s.color"><AppIcon :name="s.icon" :size="20" /></div>
      <div>
        <p class="text-lg font-extrabold leading-none">{{ s.value }}</p>
        <p class="text-xs font-medium text-gray-300">{{ s.label }}</p>
        <p class="text-[11px] text-gray-500">{{ s.sub }}</p>
      </div>
    </div>
  </div>
</template>
