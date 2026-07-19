<script setup lang="ts">
const { hasVideo, hasWork, status, busy, resume } = useProject()

const transcriptRef = ref<HTMLElement | null>(null)
const progressPct = computed(() => Math.round(status.value.progress * 100))

onMounted(resume)

watch(
  () => status.value.stage,
  (stage) => {
    if (stage === 'transcribing') {
      nextTick(() => transcriptRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }
  }
)
</script>

<template>
  <main class="flex h-screen flex-col">
    <AppTopbar />

    <div class="min-h-0 flex-1 overflow-y-auto">
      <div class="mx-auto max-w-6xl space-y-5 p-6">
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-5 lg:items-stretch">
          <div class="lg:col-span-3">
            <VideoStage v-if="hasVideo" />
            <UploadPanel v-else />
          </div>
          <div class="lg:col-span-2">
            <SettingsPanel />
          </div>
        </div>

        <div v-if="busy && !hasVideo" class="card p-4">
          <div class="mb-2 flex items-center justify-between text-xs">
            <span class="flex items-center gap-2 font-medium text-gray-200">
              <span class="h-2 w-2 animate-pulse rounded-full bg-brand-400" />
              {{ status.message || 'Processing…' }}
            </span>
            <span class="text-gray-500">{{ progressPct }}%</span>
          </div>
          <div class="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div class="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all" :style="{ width: progressPct + '%' }" />
          </div>
        </div>

        <StatsRow v-if="!hasWork" />

        <div v-if="hasWork" ref="transcriptRef" class="scroll-mt-6">
          <SubtitleEditor />
        </div>

        <RecentProjects />
      </div>
    </div>
  </main>
</template>
