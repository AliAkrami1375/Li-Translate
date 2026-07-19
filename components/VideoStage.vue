<script setup lang="ts">
import { msToTimestamp } from '~~/shared/subtitles'

const { videoUrl, durationMs, setDurationFromVideo, activeTrack, busy } = useProject()
const { currentMs, playing, rate, volume, seekToken, playToken, seek } = usePlayer()

const video = ref<HTMLVideoElement | null>(null)
const stage = ref<HTMLElement | null>(null)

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
  return p === 'top' ? 'items-start pt-6' : p === 'middle' ? 'items-center' : 'items-end pb-8'
})

const progress = computed(() => (durationMs.value ? (currentMs.value / durationMs.value) * 100 : 0))

function onLoaded() {
  if (video.value) setDurationFromVideo(video.value.duration)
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
  const ratio = (e.clientX - rect.left) / rect.width
  seek(ratio * durationMs.value)
}
function cyclesRate() {
  const steps = [0.5, 0.75, 1, 1.25, 1.5, 2]
  const idx = steps.indexOf(rate.value)
  rate.value = steps[(idx + 1) % steps.length]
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
  <div class="card overflow-hidden">
    <div ref="stage" class="relative bg-black">
      <video
        ref="video"
        :src="videoUrl"
        class="aspect-video w-full bg-black"
        @loadedmetadata="onLoaded"
        @timeupdate="onTime"
        @play="playing = true"
        @pause="playing = false"
        @click="togglePlay"
      />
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
  </div>
</template>
