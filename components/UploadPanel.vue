<script setup lang="ts">
const { setVideo, videoName, hasVideo } = useProject()
const cfg = useRuntimeConfig()

const dragging = ref(false)
const input = ref<HTMLInputElement | null>(null)
const accept = '.mp4,.mov,.mkv,.avi,.webm,.mp3,.wav,.m4a,.flac,.ogg'

function pick(files: FileList | null) {
  const file = files?.[0]
  if (!file) return
  const maxBytes = cfg.public.maxFileSizeGb * 1024 * 1024 * 1024
  if (file.size > maxBytes) {
    alert(`File exceeds the ${cfg.public.maxFileSizeGb} GB limit.`)
    return
  }
  setVideo(file)
}

function onDrop(e: DragEvent) {
  dragging.value = false
  pick(e.dataTransfer?.files || null)
}
</script>

<template>
  <div class="card flex h-full flex-col p-6">
    <div class="text-center">
      <h1 class="text-2xl font-extrabold tracking-tight">
        AI-Powered <span class="bg-gradient-to-r from-brand-400 to-brand-500 bg-clip-text text-transparent">Subtitle Generation</span>
      </h1>
      <p class="mt-1.5 text-sm text-gray-400">Accurate, fast, and supports 100+ languages</p>
    </div>

    <div
      class="mt-5 grid place-items-center rounded-2xl border-2 border-dashed px-6 py-10 transition"
      :class="dragging ? 'border-brand-500 bg-brand-600/5' : 'border-white/10 hover:border-white/20'"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <div class="grid h-16 w-16 place-items-center rounded-full bg-brand-600/15 text-brand-400">
        <AppIcon name="upload" :size="28" />
      </div>
      <p class="mt-4 text-sm font-semibold">
        {{ hasVideo ? videoName : 'Drag & drop your video or audio file' }}
      </p>
      <p class="my-2 text-xs text-gray-500">or</p>
      <button class="btn-primary" @click="input?.click()">
        <AppIcon name="film" :size="16" /> Browse Files
      </button>
      <input ref="input" type="file" :accept="accept" class="hidden" @change="pick(($event.target as HTMLInputElement).files)" />
      <p class="mt-4 text-[11px] text-gray-500">Supports: MP4, MOV, MKV, AVI, WEBM, MP3, WAV, M4A, FLAC</p>
      <p class="text-[11px] text-gray-600">Max file size: {{ cfg.public.maxFileSizeGb }}GB</p>
    </div>

    <div class="mt-4 grid grid-cols-3 gap-3">
      <div class="card flex items-center gap-3 p-3 opacity-60">
        <AppIcon name="youtube" :size="20" class="text-red-400" />
        <div><p class="text-xs font-semibold">From YouTube</p><p class="text-[11px] text-gray-500">Coming soon</p></div>
      </div>
      <div class="card flex items-center gap-3 p-3 opacity-60">
        <AppIcon name="link" :size="20" class="text-brand-400" />
        <div><p class="text-xs font-semibold">From Link</p><p class="text-[11px] text-gray-500">Coming soon</p></div>
      </div>
      <div class="card flex items-center gap-3 p-3 opacity-60">
        <AppIcon name="mic" :size="20" class="text-emerald-400" />
        <div><p class="text-xs font-semibold">Record Audio</p><p class="text-[11px] text-gray-500">Coming soon</p></div>
      </div>
    </div>
  </div>
</template>
