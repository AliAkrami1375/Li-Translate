<script setup lang="ts">
const { hasVideo, tracks, status, busy } = useProject()

const showEditor = computed(() => hasVideo.value || tracks.value.length > 0)
const progressPct = computed(() => Math.round(status.value.progress * 100))
</script>

<template>
  <main class="flex h-screen flex-col">
    <AppTopbar />

    <div class="min-h-0 flex-1 overflow-y-auto">
      <div class="mx-auto max-w-6xl space-y-5 p-6">
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div class="xl:col-span-2">
            <UploadPanel />
          </div>
          <div>
            <SettingsPanel />
          </div>
        </div>

        <div v-if="busy" class="card p-4">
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

        <StatsRow />

        <SubtitleEditor v-if="showEditor" />

        <RecentProjects />
      </div>
    </div>
  </main>
</template>
