<script setup lang="ts">
const { languages } = useLanguages()
const { sourceLang, targetLang, branding, hasVideo, busy, generate, status } = useProject()

const { data: config } = useFetch('/api/config')

const task = ref<'transcribe' | 'translate'>('transcribe')
const outputFormat = useState<'srt' | 'vtt' | 'ass' | 'txt'>('output-format', () => 'srt')
const formats: Array<'srt' | 'vtt' | 'ass' | 'txt'> = ['srt', 'vtt', 'ass', 'txt']

const targetLanguages = computed(() => languages.filter((l) => l.code !== 'auto'))

function onGenerate() {
  generate(task.value === 'translate' ? targetLang.value : undefined)
}
</script>

<template>
  <div class="card flex h-full flex-col p-5">
    <div class="flex items-center justify-between">
      <h2 class="text-base font-bold">Project Settings</h2>
      <button class="text-xs text-gray-500 hover:text-gray-300" @click="sourceLang = 'auto'; targetLang = 'en'; task = 'transcribe'">Reset</button>
    </div>

    <div class="mt-4 flex flex-1 flex-col gap-4">
      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Source Language</label>
        <select v-model="sourceLang" class="field">
          <option v-for="l in languages" :key="l.code" :value="l.code">{{ l.flag }} {{ l.name }}</option>
        </select>
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Translate To (Optional)</label>
        <select v-model="targetLang" class="field">
          <option v-for="l in targetLanguages" :key="l.code" :value="l.code">{{ l.flag }} {{ l.name }}</option>
        </select>
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Transcription Model</label>
        <div class="flex items-center justify-between rounded-xl border border-white/10 bg-base-900/80 px-3.5 py-2.5">
          <span class="truncate text-sm text-gray-200">{{ config?.transcriptionModel || '—' }}</span>
          <span class="ml-2 shrink-0 rounded-md bg-brand-600/20 px-2 py-0.5 text-[10px] font-semibold text-brand-300">
            {{ config?.configured ? 'Ready' : 'No key' }}
          </span>
        </div>
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Task</label>
        <div class="flex gap-1 rounded-xl border border-white/10 bg-base-900/60 p-1">
          <button class="seg-tab" :class="{ 'seg-tab-active': task === 'transcribe' }" @click="task = 'transcribe'">Transcribe</button>
          <button class="seg-tab" :class="{ 'seg-tab-active': task === 'translate' }" @click="task = 'translate'">Transcribe + Translate</button>
        </div>
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Intro Branding (Optional)</label>
        <input
          v-model="branding"
          class="field"
          placeholder="e.g. Subtitles by Your Brand"
        />
        <p class="mt-1 text-[11px] text-gray-500">Shown at the start — as its own caption if the intro is silent, or merged with the first line if speech starts immediately.</p>
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Output Format</label>
        <div class="grid grid-cols-4 gap-2">
          <button
            v-for="f in formats"
            :key="f"
            class="rounded-lg border py-2 text-xs font-semibold uppercase transition"
            :class="outputFormat === f ? 'border-brand-500 bg-brand-600/20 text-white' : 'border-white/10 text-gray-400 hover:text-gray-200'"
            @click="outputFormat = f"
          >
            {{ f }}
          </button>
        </div>
      </div>

      <button class="btn-primary mt-auto w-full" :disabled="!hasVideo || busy" @click="onGenerate">
        <AppIcon name="sparkles" :size="16" />
        {{ busy ? status.message || 'Working…' : 'Generate Subtitles' }}
      </button>
    </div>
  </div>
</template>
