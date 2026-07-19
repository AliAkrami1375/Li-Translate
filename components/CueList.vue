<script setup lang="ts">
import { cueId, msToTimestamp, timestampToMs, type Cue } from '~~/shared/subtitles'

const { activeTrack, save, status } = useProject()
const { currentMs, seek } = usePlayer()

const cues = computed(() => activeTrack.value?.cues ?? [])
const listEl = ref<HTMLElement | null>(null)

function isActive(c: Cue) {
  return currentMs.value >= c.start && currentMs.value <= c.end
}

const activeIndex = computed(() => cues.value.findIndex((c) => isActive(c)))

watch(
  () => cues.value.length,
  async () => {
    if (status.value.stage !== 'transcribing') return
    await nextTick()
    listEl.value?.scrollTo({ top: listEl.value.scrollHeight, behavior: 'smooth' })
  }
)

watch(activeIndex, async (i) => {
  if (i < 0 || status.value.stage === 'transcribing') return
  await nextTick()
  const el = listEl.value?.querySelector<HTMLElement>(`[data-cue="${cues.value[i]?.id}"]`)
  el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
})

function cps(c: Cue) {
  const dur = (c.end - c.start) / 1000
  if (dur <= 0) return 0
  return Math.round(c.text.replace(/\s/g, '').length / dur)
}

function setTime(c: Cue, field: 'start' | 'end', value: string) {
  const ms = timestampToMs(value)
  c[field] = ms
  if (c.end < c.start) c.end = c.start + 200
  scheduleSave()
}

function nudge(c: Cue, field: 'start' | 'end', delta: number) {
  c[field] = Math.max(0, c[field] + delta)
  if (c.end <= c.start) c.end = c.start + 200
  scheduleSave()
}

function shiftBoth(c: Cue, delta: number) {
  c.start = Math.max(0, c.start + delta)
  c.end = Math.max(c.start + 200, c.end + delta)
  scheduleSave()
}

function onText(c: Cue, value: string) {
  c.text = value
  scheduleSave()
}

function addAfter(index: number) {
  const t = activeTrack.value
  if (!t) return
  const prev = t.cues[index]
  const start = prev ? prev.end + 50 : currentMs.value
  t.cues.splice(index + 1, 0, { id: cueId(), start, end: start + 1500, text: '' })
  scheduleSave()
}

function splitCue(index: number) {
  const t = activeTrack.value
  if (!t) return
  const c = t.cues[index]
  const mid = Math.round((c.start + c.end) / 2)
  const words = c.text.split(' ')
  const half = Math.ceil(words.length / 2)
  const first = words.slice(0, half).join(' ')
  const second = words.slice(half).join(' ')
  const end = c.end
  c.end = mid
  c.text = first
  t.cues.splice(index + 1, 0, { id: cueId(), start: mid, end, text: second })
  scheduleSave()
}

function mergeNext(index: number) {
  const t = activeTrack.value
  if (!t || index >= t.cues.length - 1) return
  const c = t.cues[index]
  const next = t.cues[index + 1]
  c.end = next.end
  c.text = (c.text + ' ' + next.text).trim()
  t.cues.splice(index + 1, 1)
  scheduleSave()
}

function remove(index: number) {
  activeTrack.value?.cues.splice(index, 1)
  scheduleSave()
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => save(), 800)
}
</script>

<template>
  <div class="flex h-full flex-col">
    <div v-if="!cues.length" class="grid flex-1 place-items-center py-16 text-sm text-gray-500">
      No subtitles yet. Generate them from your video to start editing.
    </div>

    <div v-else ref="listEl" class="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
      <div
        v-for="(c, i) in cues"
        :key="c.id"
        :data-cue="c.id"
        class="rounded-xl border p-3 transition"
        :class="isActive(c) ? 'border-brand-500/70 bg-brand-600/10' : 'border-white/5 bg-base-900/50 hover:border-white/10'"
      >
        <div class="flex items-center gap-2 text-[11px] text-gray-400">
          <span class="grid h-5 w-5 place-items-center rounded bg-white/5 font-mono">{{ i + 1 }}</span>
          <button class="rounded px-1 hover:text-white" title="Seek here" @click="seek(c.start)"><AppIcon name="play" :size="12" /></button>

          <input
            class="w-[92px] rounded bg-base-800 px-1.5 py-0.5 text-center font-mono outline-none focus:ring-1 focus:ring-brand-500"
            :value="msToTimestamp(c.start)"
            @change="setTime(c, 'start', ($event.target as HTMLInputElement).value)"
          />
          <span>→</span>
          <input
            class="w-[92px] rounded bg-base-800 px-1.5 py-0.5 text-center font-mono outline-none focus:ring-1 focus:ring-brand-500"
            :value="msToTimestamp(c.end)"
            @change="setTime(c, 'end', ($event.target as HTMLInputElement).value)"
          />

          <span class="ml-auto" :class="cps(c) > 21 ? 'text-amber-400' : 'text-gray-500'">{{ cps(c) }} CPS</span>
        </div>

        <textarea
          class="mt-2 w-full resize-none rounded-lg bg-transparent text-sm text-gray-100 outline-none"
          rows="2"
          :value="c.text"
          @input="onText(c, ($event.target as HTMLTextAreaElement).value)"
        />

        <div class="mt-1 flex items-center gap-1 text-[10px] text-gray-500">
          <button class="rounded px-1.5 py-0.5 hover:bg-white/5" title="Nudge cue -100ms" @click="shiftBoth(c, -100)">«</button>
          <button class="rounded px-1.5 py-0.5 hover:bg-white/5" title="Start -100ms" @click="nudge(c, 'start', -100)">[-</button>
          <button class="rounded px-1.5 py-0.5 hover:bg-white/5" title="Start +100ms" @click="nudge(c, 'start', 100)">[+</button>
          <button class="rounded px-1.5 py-0.5 hover:bg-white/5" title="End -100ms" @click="nudge(c, 'end', -100)">-]</button>
          <button class="rounded px-1.5 py-0.5 hover:bg-white/5" title="End +100ms" @click="nudge(c, 'end', 100)">+]</button>
          <button class="rounded px-1.5 py-0.5 hover:bg-white/5" title="Nudge cue +100ms" @click="shiftBoth(c, 100)">»</button>

          <div class="ml-auto flex items-center gap-1">
            <button class="rounded p-1 hover:bg-white/5" title="Split" @click="splitCue(i)"><AppIcon name="split" :size="13" /></button>
            <button class="rounded p-1 hover:bg-white/5" title="Merge with next" @click="mergeNext(i)"><AppIcon name="merge" :size="13" /></button>
            <button class="rounded p-1 hover:bg-white/5" title="Add below" @click="addAfter(i)"><AppIcon name="plus" :size="13" /></button>
            <button class="rounded p-1 text-red-400/80 hover:bg-white/5" title="Delete" @click="remove(i)"><AppIcon name="trash" :size="13" /></button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
