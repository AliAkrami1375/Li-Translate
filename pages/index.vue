<script setup lang="ts">
const { hasVideo, status } = useProject()

const transcriptRef = ref<HTMLElement | null>(null)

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
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div class="xl:col-span-2">
            <VideoStage v-if="hasVideo" />
            <UploadPanel v-else />
          </div>
          <div>
            <SettingsPanel />
          </div>
        </div>

        <StatsRow v-if="!hasVideo" />

        <div v-if="hasVideo" ref="transcriptRef" class="scroll-mt-6">
          <SubtitleEditor />
        </div>

        <RecentProjects />
      </div>
    </div>
  </main>
</template>
