<script setup lang="ts">
import { cueId, msToTimestamp } from '~~/shared/subtitles'

const { videoUrl, durationMs, setDurationFromVideo, activeTrack, busy, save } = useProject()
const { currentMs, playing, rate, volume, seekToken, playToken, seek } = usePlayer()

const video = ref<HTMLVideoElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const previewError = ref(false)

watch(videoUrl, () => {
  previewError.value = false
})

const activeCue = computed(() => {
  const t = activeTrack.value
  if (!t) return null
  return t.cues.find((c) => currentMs.value >= c.start && currentMs.value <= c.end) || null
})

const overlayStyle = computed(() => {
  const s = activeTrack.value?.style
  if (!s) return {}
  return {
    fontFamily: s.fontFamily,
    fontSize: s.fontSize + 'px',
    color: s.color,
    background: s.background,
    fontWeight: s.bold ? '700' : '500',
    fontStyle: s.italic ? 'italic' : 'normal',
    textShadow: s.outline ? `0 0 ${s.outline}px #000, 0 0 ${s.outline * 2}px #000` : 'none'
  }
})

const overlayAlign = computed(() => {
  const p = activeTrack.value?.style.position
  return p === 'top' ? 'items-start pt-14' : p === 'middle' ? 'items-center' : 'items-end pb-8'
})

const progress = computed(() => (durationMs.value ? (currentMs.value / durationMs.value) * 100 : 0))

let saveTimer: ReturnType<typeof setTimeout> | null = null
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => save(), 800)
}

function nudgeActive(field: 'start' | 'end', delta: number) {
  const c = activeCue.value
  if (!c) return
  c[field] = Math.max(0, c[field] + delta)
  if (c.end <= c.start) c.end = c.start + 200
  scheduleSave()
}
function setActiveTime(field: 'start' | 'end') {
  const c = activeCue.value
  if (!c) return
  c[field] = Math.round(currentMs.value)
  if (c.end <= c.start) {
    if (field === 'start') c.end = c.start + 800
    else c.start = Math.max(0, c.end - 800)
  }
  scheduleSave()
}
function addCueHere() {
  const t = activeTrack.value
  if (!t) return
  const start = Math.round(currentMs.value)
  const idx = t.cues.findIndex((c) => c.start > start)
  const cue = { id: cueId(), start, end: start + 1500, text: '' }
  if (idx === -1) t.cues.push(cue)
  else t.cues.splice(idx, 0, cue)
  scheduleSave()
}

function onLoaded() {
  if (!video.value) return
  setDurationFromVideo(video.value.duration)
  video.value.muted = false
  video.value.volume = volume.value
  video.value.playbackRate = rate.value
}
function onTime() {
  if (video.value) currentMs.value = video.value.currentTime * 1000
}
function togglePlay() {
  const v = video.value
  if (!v) return
  if (v.paused) v.play()
  else v.pause()
}
function skip(seconds: number) {
  if (video.value) video.value.currentTime = Math.max(0, video.value.currentTime + seconds)
}
function scrub(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  seek(((e.clientX - rect.left) / rect.width) * durationMs.value)
}
function cyclesRate() {
  const steps = [0.5, 0.75, 1, 1.25, 1.5, 2]
  rate.value = steps[(steps.indexOf(rate.value) + 1) % steps.length]
}
function toggleFullscreen() {
  if (!document.fullscreenElement) stage.value?.requestFullscreen?.()
  else document.exitFullscreen?.()
}

watch(() => seekToken.value.n, () => {
  if (video.value) video.value.currentTime = seekToken.value.ms / 1000
})
watch(() => playToken.value.n, () => {
  if (!video.value) return
  if (playToken.value.play) video.value.play()
  else video.value.pause()
})
watch(rate, (r) => { if (video.value) video.value.playbackRate = r })
watch(volume, (v) => { if (video.value) video.value.volume = v })

const cueBlocks = computed(() => {
  const t = activeTrack.value
  if (!t || !durationMs.value) return []
  return t.cues.map((c) => ({
    id: c.id,
    left: (c.start / durationMs.value) * 100,
    width: Math.max(0.4, ((c.end - c.start) / durationMs.value) * 100),
    text: c.text
  }))
})
</script>

<template>
  <div class="card flex h-full flex-col overflow-hidden">
    <div ref="stage" class="relative aspect-video w-full shrink-0 bg-black">
      <video
        ref="video"
        :src="videoUrl"
        preload="metadata"
        class="h-full w-full bg-black object-contain"
        @loadedmetadata="onLoaded"
        @timeupdate="onTime"
        @play="playing = true"
        @pause="playing = false"
        @error="previewError = true"
        @click="togglePlay"
      />

      <div v-if="previewError" class="pointer-events-none absolute inset-0 z-[4] flex flex-col items-center justify-center gap-2 bg-black/70 p-6 text-center">
        <AppIcon name="film" :size="26" class="text-gray-400" />
        <p class="text-sm font-semibold text-gray-200">This format can't be previewed in the browser</p>
        <p class="max-w-sm text-xs text-gray-400">Subtitles are still generated from the audio. For in-app preview, use an MP4 (H.264 / AAC) source.</p>
      </div>

      <div v-if="!busy" class="pointer-events-none absolute inset-x-0 top-0 z-[5] flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent p-2.5 text-xs">
        <span v-if="activeCue" class="pointer-events-none mr-auto max-w-[40%] truncate text-white/70">{{ activeCue.text || '—' }}</span>
        <span v-else class="mr-auto text-white/40">No caption at {{ msToTimestamp(currentMs).slice(3, 8) }}</span>

        <template v-if="activeCue">
          <div class="pointer-events-auto flex items-center gap-0.5 rounded-lg bg-black/55 p-1 backdrop-blur">
            <span class="px-1 text-[10px] text-gray-300">Start</span>
            <button class="rounded px-1.5 py-0.5 text-gray-200 hover:bg-white/15" title="Start −100ms" @click="nudgeActive('start', -100)">−</button>
            <button class="rounded px-1.5 py-0.5 text-gray-200 hover:bg-white/15" title="Start +100ms" @click="nudgeActive('start', 100)">+</button>
            <button class="rounded px-1.5 py-0.5 text-brand-300 hover:bg-white/15" title="Set start to current time" @click="setActiveTime('start')">⇥</button>
          </div>
          <div class="pointer-events-auto flex items-center gap-0.5 rounded-lg bg-black/55 p-1 backdrop-blur">
            <span class="px-1 text-[10px] text-gray-300">End</span>
            <button class="rounded px-1.5 py-0.5 text-gray-200 hover:bg-white/15" title="End −100ms" @click="nudgeActive('end', -100)">−</button>
            <button class="rounded px-1.5 py-0.5 text-gray-200 hover:bg-white/15" title="End +100ms" @click="nudgeActive('end', 100)">+</button>
            <button class="rounded px-1.5 py-0.5 text-brand-300 hover:bg-white/15" title="Set end to current time" @click="setActiveTime('end')">⇤</button>
          </div>
        </template>
        <button v-else-if="activeTrack" class="pointer-events-auto rounded-lg bg-black/55 px-2 py-1 text-brand-200 hover:bg-black/70" @click="addCueHere">+ Add caption</button>
      </div>

      <div class="pointer-events-none absolute inset-0 flex justify-center px-8" :class="overlayAlign">
        <span
          v-if="activeCue"
          class="max-w-[85%] whitespace-pre-line rounded-md px-3 py-1.5 text-center leading-snug"
          :style="overlayStyle"
        >{{ activeCue.text }}</span>
      </div>

      <ProcessingOverlay v-if="busy" />
    </div>

    <div class="space-y-3 p-4">
      <div class="flex items-center gap-3">
        <button class="btn-ghost !px-2.5" @click="skip(-5)"><AppIcon name="skipback" :size="16" /></button>
        <button class="btn-primary !px-3" @click="togglePlay">
          <AppIcon :name="playing ? 'pause' : 'play'" :size="16" />
        </button>
        <button class="btn-ghost !px-2.5" @click="skip(5)"><AppIcon name="skipforward" :size="16" /></button>

        <div class="ml-1 font-mono text-xs text-gray-400">
          {{ msToTimestamp(currentMs).slice(0, 8) }} / {{ msToTimestamp(durationMs).slice(0, 8) }}
        </div>

        <div class="ml-auto flex items-center gap-2">
          <button class="btn-ghost !px-2.5 !text-xs" @click="cyclesRate">{{ rate }}x</button>
          <div class="flex items-center gap-1.5">
            <AppIcon name="volume" :size="15" class="text-gray-400" />
            <input v-model.number="volume" type="range" min="0" max="1" step="0.05" class="w-20 accent-brand-500" />
          </div>
          <button class="btn-ghost !px-2.5" @click="toggleFullscreen"><AppIcon name="fullscreen" :size="15" /></button>
        </div>
      </div>

      <div class="relative h-2 cursor-pointer rounded-full bg-white/10" @click="scrub">
        <div class="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-brand-600 to-brand-400" :style="{ width: progress + '%' }" />
        <div class="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" :style="{ left: progress + '%' }" />
      </div>

      <div class="relative h-10 overflow-hidden rounded-lg border border-white/5 bg-base-900/60" @click="scrub">
        <div
          v-for="b in cueBlocks"
          :key="b.id"
          class="absolute top-1 bottom-1 overflow-hidden rounded bg-brand-600/30 px-1 text-[9px] leading-tight text-brand-100"
          :style="{ left: b.left + '%', width: b.width + '%' }"
          :title="b.text"
        >{{ b.text }}</div>
        <div class="pointer-events-none absolute inset-y-0 w-0.5 bg-white/80" :style="{ left: progress + '%' }" />
      </div>
    </div>

    <div class="flex-1" />
  </div>
</template>
