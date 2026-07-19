<script setup lang="ts">
const { activeTrack, save } = useProject()

const style = computed(() => activeTrack.value?.style)

const fonts = ['Inter', 'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Tahoma']
const positions = [
  { value: 'top', label: 'Top' },
  { value: 'middle', label: 'Middle' },
  { value: 'bottom', label: 'Bottom' }
] as const

let t: ReturnType<typeof setTimeout> | null = null
function touched() {
  if (t) clearTimeout(t)
  t = setTimeout(() => save(), 800)
}

function bgColor(): string {
  const bg = style.value?.background || ''
  const m = bg.match(/#([0-9a-f]{6})/i)
  return m ? '#' + m[1] : '#000000'
}
function bgOpacity(): number {
  const bg = style.value?.background || ''
  const m = bg.match(/rgba?\([^)]*,\s*([\d.]+)\)/)
  return m ? Number(m[1]) : 0.65
}
function setBg(color: string, opacity: number) {
  if (!style.value) return
  const c = color.replace('#', '')
  const r = parseInt(c.slice(0, 2), 16)
  const g = parseInt(c.slice(2, 4), 16)
  const b = parseInt(c.slice(4, 6), 16)
  style.value.background = `rgba(${r},${g},${b},${opacity})`
  touched()
}
</script>

<template>
  <div v-if="style" class="space-y-4">
    <div>
      <label class="mb-1.5 block text-xs font-medium text-gray-400">Font</label>
      <select v-model="style.fontFamily" class="field" @change="touched">
        <option v-for="f in fonts" :key="f" :value="f">{{ f }}</option>
      </select>
    </div>

    <div>
      <label class="mb-1.5 flex justify-between text-xs font-medium text-gray-400">
        <span>Size</span><span>{{ style.fontSize }}px</span>
      </label>
      <input v-model.number="style.fontSize" type="range" min="12" max="48" class="w-full accent-brand-500" @change="touched" />
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Text color</label>
        <input v-model="style.color" type="color" class="h-9 w-full cursor-pointer rounded-lg border border-white/10 bg-transparent" @change="touched" />
      </div>
      <div>
        <label class="mb-1.5 block text-xs font-medium text-gray-400">Background</label>
        <input :value="bgColor()" type="color" class="h-9 w-full cursor-pointer rounded-lg border border-white/10 bg-transparent" @input="setBg(($event.target as HTMLInputElement).value, bgOpacity())" />
      </div>
    </div>

    <div>
      <label class="mb-1.5 flex justify-between text-xs font-medium text-gray-400">
        <span>Background opacity</span><span>{{ Math.round(bgOpacity() * 100) }}%</span>
      </label>
      <input :value="bgOpacity()" type="range" min="0" max="1" step="0.05" class="w-full accent-brand-500" @input="setBg(bgColor(), Number(($event.target as HTMLInputElement).value))" />
    </div>

    <div>
      <label class="mb-1.5 flex justify-between text-xs font-medium text-gray-400">
        <span>Outline</span><span>{{ style.outline }}px</span>
      </label>
      <input v-model.number="style.outline" type="range" min="0" max="6" class="w-full accent-brand-500" @change="touched" />
    </div>

    <div class="flex items-center gap-2">
      <button class="btn-ghost flex-1" :class="{ '!bg-brand-600/30 !text-white': style.bold }" @click="style.bold = !style.bold; touched()"><b>B</b></button>
      <button class="btn-ghost flex-1" :class="{ '!bg-brand-600/30 !text-white': style.italic }" @click="style.italic = !style.italic; touched()"><i>I</i></button>
    </div>

    <div>
      <label class="mb-1.5 block text-xs font-medium text-gray-400">Position</label>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="p in positions"
          :key="p.value"
          class="rounded-lg border py-2 text-xs font-medium transition"
          :class="style.position === p.value ? 'border-brand-500 bg-brand-600/20 text-white' : 'border-white/10 text-gray-400 hover:text-gray-200'"
          @click="style.position = p.value; touched()"
        >{{ p.label }}</button>
      </div>
    </div>
  </div>
</template>
