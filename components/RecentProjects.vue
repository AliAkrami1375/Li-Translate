<script setup lang="ts">
const { loadProject } = useProject()
const { data: projects, refresh } = useFetch('/api/projects')

async function open(id: string) {
  await loadProject(id)
}
async function remove(id: string) {
  await $fetch(`/api/projects/${id}`, { method: 'DELETE' })
  refresh()
}

function ago(ts: number) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
</script>

<template>
  <div class="card p-5">
    <div class="flex items-center justify-between">
      <h2 class="text-base font-bold">Recent Projects</h2>
      <button class="text-xs text-brand-400 hover:text-brand-300" @click="refresh()">Refresh</button>
    </div>

    <div v-if="!projects?.length" class="mt-6 grid place-items-center rounded-xl border border-dashed border-white/10 py-10 text-sm text-gray-500">
      Your generated projects will appear here.
    </div>

    <div v-else class="mt-4 space-y-2">
      <div
        v-for="p in projects"
        :key="p.id"
        class="group flex items-center gap-3 rounded-xl border border-white/5 bg-base-900/50 p-3 transition hover:border-white/10"
      >
        <div class="grid h-10 w-10 place-items-center rounded-lg bg-brand-600/15 text-brand-300"><AppIcon name="film" :size="18" /></div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{{ p.name }}</p>
          <p class="text-[11px] text-gray-500">{{ p.track_count }} track(s) · {{ ago(p.updated_at) }}</p>
        </div>
        <span class="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">{{ p.status }}</span>
        <button class="rounded-lg px-2 py-1.5 text-xs text-gray-400 opacity-0 transition hover:bg-white/5 group-hover:opacity-100" @click="open(p.id)">Open</button>
        <button class="rounded-lg p-1.5 text-red-400/70 opacity-0 transition hover:bg-white/5 group-hover:opacity-100" @click="remove(p.id)"><AppIcon name="trash" :size="14" /></button>
      </div>
    </div>
  </div>
</template>
