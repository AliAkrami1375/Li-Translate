<script setup lang="ts">
const { data: projects, refresh } = useFetch('/api/projects')

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  timer = setInterval(() => refresh(), 3000)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

const formats = ['srt', 'vtt', 'ass', 'txt']

const pendingDelete = ref<{ id: string; name: string } | null>(null)
const deleting = ref(false)

async function confirmDelete() {
  if (!pendingDelete.value) return
  deleting.value = true
  try {
    await $fetch(`/api/projects/${pendingDelete.value.id}`, { method: 'DELETE' })
    await refresh()
  } finally {
    deleting.value = false
    pendingDelete.value = null
  }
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

    <div v-else class="mt-4 space-y-2.5">
      <div v-for="p in projects" :key="p.id" class="rounded-xl border border-white/5 bg-base-900/50 p-3.5 transition hover:border-white/10">
        <div class="flex items-center gap-3">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-600/15 text-brand-300"><AppIcon name="film" :size="18" /></div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium">{{ p.name }}</p>
            <p class="text-[11px] text-gray-500">{{ p.tracks?.length || 0 }} track(s) · {{ ago(p.updated_at) }}</p>
          </div>

          <span
            v-if="p.status === 'processing'"
            class="flex items-center gap-1.5 rounded-md bg-brand-600/20 px-2 py-0.5 text-[10px] font-semibold text-brand-300"
          >
            <span class="h-2.5 w-2.5 animate-spin rounded-full border-2 border-brand-300/40 border-t-brand-300" />
            {{ Math.round((p.progress || 0) * 100) }}%
          </span>
          <span
            v-else
            class="rounded-md px-2 py-0.5 text-[10px] font-semibold"
            :class="p.status === 'error' ? 'bg-red-500/15 text-red-300' : 'bg-emerald-500/15 text-emerald-300'"
          >{{ p.status }}</span>

          <button class="rounded-lg p-2 text-red-400/70 transition hover:bg-red-500/10 hover:text-red-300" title="Delete" @click="pendingDelete = { id: p.id, name: p.name }"><AppIcon name="trash" :size="15" /></button>
        </div>

        <div v-if="p.tracks?.length" class="mt-2.5 flex flex-wrap items-center gap-2 border-t border-white/5 pt-2.5">
          <span class="text-[11px] font-medium text-gray-500">Download</span>
          <div
            v-for="t in p.tracks"
            :key="t.id"
            class="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-[11px]"
          >
            <AppIcon name="download" :size="12" class="text-brand-300" />
            <span class="font-medium text-gray-200">{{ t.label }}</span>
            <span class="text-white/10">|</span>
            <a
              v-for="f in formats"
              :key="f"
              :href="`/api/projects/${p.id}/export?trackId=${t.id}&format=${f}`"
              download
              class="font-semibold uppercase text-gray-400 transition hover:text-brand-300"
            >{{ f }}</a>
          </div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="pendingDelete" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" @click.self="pendingDelete = null">
        <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-base-850 p-6 shadow-2xl">
          <div class="flex items-center gap-3">
            <div class="grid h-11 w-11 place-items-center rounded-xl bg-red-500/15 text-red-300"><AppIcon name="trash" :size="20" /></div>
            <div>
              <h3 class="text-sm font-bold">Delete project?</h3>
              <p class="text-xs text-gray-400">This permanently removes it and all its tracks.</p>
            </div>
          </div>
          <p class="mt-4 truncate rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-200">{{ pendingDelete.name }}</p>
          <div class="mt-5 flex justify-end gap-2">
            <button class="btn-ghost" :disabled="deleting" @click="pendingDelete = null">Cancel</button>
            <button class="btn inline-flex items-center gap-2 bg-red-500/90 text-white hover:bg-red-500 disabled:opacity-50" :disabled="deleting" @click="confirmDelete">
              <span v-if="deleting" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Delete
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
