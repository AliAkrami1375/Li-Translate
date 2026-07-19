<script setup lang="ts">
const {
  projectName,
  tracks,
  activeTrackId,
  activeTrack,
  sourceTrack,
  targetLang,
  translate,
  busy,
  exportTrack,
  status
} = useProject()
const { languages } = useLanguages()

const showStyle = ref(true)
const exportOpen = ref(false)
const translateOpen = ref(false)

const targetLanguages = computed(() => languages.filter((l) => l.code !== 'auto'))
const formats: Array<'srt' | 'vtt' | 'ass' | 'txt'> = ['srt', 'vtt', 'ass', 'txt']

const stats = computed(() => {
  const t = activeTrack.value
  if (!t?.cues.length) return { count: 0, words: 0, cps: 0 }
  const words = t.cues.reduce((a, c) => a + c.text.trim().split(/\s+/).filter(Boolean).length, 0)
  const totalChars = t.cues.reduce((a, c) => a + c.text.replace(/\s/g, '').length, 0)
  const totalDur = t.cues.reduce((a, c) => a + Math.max(0, c.end - c.start), 0) / 1000
  return { count: t.cues.length, words, cps: totalDur ? Math.round(totalChars / totalDur) : 0 }
})

async function runTranslate() {
  translateOpen.value = false
  await translate(targetLang.value)
}
function doExport(f: 'srt' | 'vtt' | 'ass' | 'txt') {
  exportOpen.value = false
  if (activeTrackId.value) exportTrack(activeTrackId.value, f)
}
</script>

<template>
  <div class="card p-5">
    <div class="flex flex-wrap items-center gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-base font-bold"><AppIcon name="editor" :size="18" /> Subtitle Editor</h2>
        <p class="text-xs text-gray-500">{{ projectName }}</p>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <button class="btn-ghost !py-2 text-xs" :class="{ '!bg-brand-600/20 !text-white': showStyle }" @click="showStyle = !showStyle">
          <AppIcon name="settings" :size="14" /> Style
        </button>

        <div class="relative">
          <button class="btn-ghost !py-2 text-xs" :disabled="!sourceTrack || busy" @click="translateOpen = !translateOpen">
            <AppIcon name="translate2" :size="14" /> Translate
          </button>
          <div v-if="translateOpen" class="absolute right-0 z-20 mt-1 w-52 rounded-xl border border-white/10 bg-base-800 p-2 shadow-xl">
            <select v-model="targetLang" class="field mb-2 !py-2">
              <option v-for="l in targetLanguages" :key="l.code" :value="l.code">{{ l.flag }} {{ l.name }}</option>
            </select>
            <button class="btn-primary w-full text-xs" @click="runTranslate">Create translation</button>
          </div>
        </div>

        <div class="relative">
          <button class="btn-primary !py-2 text-xs" :disabled="!activeTrack?.cues.length" @click="exportOpen = !exportOpen">
            <AppIcon name="download" :size="14" /> Export
          </button>
          <div v-if="exportOpen" class="absolute right-0 z-20 mt-1 w-36 rounded-xl border border-white/10 bg-base-800 p-1.5 shadow-xl">
            <button v-for="f in formats" :key="f" class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/5" @click="doExport(f)">
              <span class="uppercase">{{ f }}</span>
              <AppIcon name="download" :size="13" class="text-gray-500" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="tracks.length" class="mt-4 flex flex-wrap gap-2">
      <button
        v-for="t in tracks"
        :key="t.id"
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition"
        :class="t.id === activeTrackId ? 'border-brand-500 bg-brand-600/20 text-white' : 'border-white/10 text-gray-400 hover:text-gray-200'"
        @click="activeTrackId = t.id"
      >
        {{ t.label }}
        <span v-if="t.kind === 'source'" class="ml-1 text-[10px] text-brand-300">src</span>
      </button>
    </div>

    <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="order-2 lg:order-1">
        <div class="flex h-[560px] flex-col">
          <CueList class="flex-1" />
          <div v-if="activeTrack?.cues.length" class="mt-3 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-gray-500">
            <span>{{ stats.count }} cues · {{ stats.words }} words · {{ stats.cps }} CPS avg</span>
            <span class="flex items-center gap-1 text-emerald-400"><AppIcon name="check" :size="13" /> Auto-saved</span>
          </div>
        </div>
      </div>

      <div class="order-1 space-y-4 lg:order-2">
        <VideoStage />
        <div v-if="showStyle" class="card p-4">
          <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Caption Style</p>
          <StylePanel />
        </div>
      </div>
    </div>

    <p v-if="status.stage === 'error'" class="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
      {{ status.message }}
    </p>
  </div>
</template>
