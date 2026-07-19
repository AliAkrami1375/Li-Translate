<script setup lang="ts">
const { items, unread, load, markAllRead, clear } = useNotifications()

const showHelp = ref(false)
const showNotifs = ref(false)

onMounted(load)

function toggleNotifs() {
  showNotifs.value = !showNotifs.value
  if (showNotifs.value) markAllRead()
}

function ago(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
</script>

<template>
  <header class="flex items-center gap-4 border-b border-white/5 px-6 py-4">
    <div class="flex items-center gap-2.5">
      <img src="/favicon.png" alt="LiTranslate" class="h-9 w-9 rounded-xl shadow-glow" />
      <span class="text-lg font-extrabold tracking-tight">
        Li<span class="text-brand-400">Translate</span>
      </span>
    </div>

    <div class="ml-auto flex items-center gap-3">
      <button class="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gray-300 hover:bg-white/10" title="Help" @click="showHelp = true">
        <AppIcon name="help" :size="17" />
      </button>

      <div class="relative">
        <button class="relative grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gray-300 hover:bg-white/10" title="Notifications" @click="toggleNotifs">
          <AppIcon name="bell" :size="17" />
          <span v-if="unread" class="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">{{ unread > 9 ? '9+' : unread }}</span>
        </button>

        <template v-if="showNotifs">
          <button class="fixed inset-0 z-40 cursor-default" @click="showNotifs = false" />
          <div class="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 bg-base-850 shadow-2xl">
            <div class="flex items-center justify-between border-b border-white/5 px-4 py-3">
              <span class="text-sm font-bold">Notifications</span>
              <button v-if="items.length" class="text-xs text-gray-400 hover:text-gray-200" @click="clear">Clear all</button>
            </div>
            <div v-if="!items.length" class="px-4 py-8 text-center text-xs text-gray-500">You're all caught up.</div>
            <div v-else class="max-h-80 overflow-y-auto">
              <div v-for="n in items" :key="n.id" class="flex gap-3 border-b border-white/5 px-4 py-3 last:border-0">
                <div class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-600/15 text-brand-300"><AppIcon name="sparkles" :size="15" /></div>
                <div class="min-w-0">
                  <p class="text-sm font-medium text-gray-100">{{ n.title }}</p>
                  <p class="truncate text-xs text-gray-400">{{ n.message }}</p>
                  <p class="mt-0.5 text-[10px] text-gray-600">{{ ago(n.time) }}</p>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="flex items-center gap-2 rounded-xl bg-white/5 py-1.5 pl-1.5 pr-3">
        <div class="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold">LT</div>
        <span class="hidden text-sm font-medium sm:block">Studio</span>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showHelp" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" @click.self="showHelp = false">
        <div class="w-full max-w-lg rounded-2xl border border-white/10 bg-base-850 p-6 shadow-2xl">
          <div class="flex items-center gap-3">
            <img src="/favicon.png" alt="" class="h-10 w-10 rounded-xl" />
            <div>
              <h3 class="text-base font-bold">About LiTranslate</h3>
              <p class="text-xs text-gray-400">AI subtitling & localization studio</p>
            </div>
            <button class="ml-auto rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-white" @click="showHelp = false"><AppIcon name="plus" :size="18" class="rotate-45" /></button>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-gray-300">
            Drop a video or audio file and LiTranslate extracts the audio in your browser, transcribes it
            with a Whisper-class model, and builds time-aligned subtitles. Translate them into any language,
            fine-tune timing and styling in the editor, then export to SRT, VTT, ASS, or TXT.
          </p>

          <div class="mt-4 space-y-2 text-sm text-gray-300">
            <p class="flex gap-2"><span class="font-bold text-brand-400">1.</span> Choose a file, source/target language, and optional intro branding.</p>
            <p class="flex gap-2"><span class="font-bold text-brand-400">2.</span> Press Generate — cues stream in as the transcription agent works.</p>
            <p class="flex gap-2"><span class="font-bold text-brand-400">3.</span> Translate, edit timing on the video or in the list, and export.</p>
          </div>

          <div class="mt-4 rounded-xl border border-white/5 bg-base-900/60 p-3 text-xs text-gray-400">
            Powered by two agents — one converts speech to text, the other localizes it — running as
            background jobs that keep going even if you refresh.
          </div>

          <div class="mt-5 flex items-center justify-between">
            <a href="https://github.com/AliAkrami1375" target="_blank" rel="noopener" class="btn-ghost text-xs">
              <AppIcon name="api" :size="15" /> GitHub — AliAkrami1375
            </a>
            <button class="btn-primary text-xs" @click="showHelp = false">Got it</button>
          </div>
        </div>
      </div>
    </Teleport>
  </header>
</template>
