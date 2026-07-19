import {
  cuesToAss,
  cuesToSrt,
  cuesToTxt,
  cuesToVtt,
  defaultStyle,
  type SubtitleTrack,
  type TrackStyle
} from '~~/shared/subtitles'

type Stage = 'idle' | 'extracting' | 'transcribing' | 'translating' | 'done' | 'error'

export interface PipelineStatus {
  stage: Stage
  progress: number
  message: string
}

const STORAGE_KEY = 'li-active-project'
let pollTimer: ReturnType<typeof setTimeout> | null = null

function genId(prefix: string) {
  return prefix + '_' + Math.random().toString(36).slice(2, 10)
}

export function useProject() {
  const { extractChunks, load: loadFfmpeg } = useFfmpeg()
  const { label: langLabel } = useLanguages()
  const { push: notify } = useNotifications()
  const cfg = useRuntimeConfig()

  const projectId = useState('project-id', () => genId('p'))
  const projectName = useState('project-name', () => 'Untitled Project')
  const videoName = useState('video-name', () => '')
  const videoUrl = useState<string>('video-url', () => '')
  const videoFile = useState<File | null>('video-file', () => null)
  const durationMs = useState('duration-ms', () => 0)

  const sourceLang = useState('source-lang', () => 'auto')
  const targetLang = useState('target-lang', () => 'en')
  const branding = useState('branding', () => '')
  const pendingTarget = useState<string>('pending-target', () => '')
  const autoTranslateLang = useState<string>('auto-translate', () => '')

  const tracks = useState<SubtitleTrack[]>('tracks', () => [])
  const activeTrackId = useState<string>('active-track', () => '')

  const status = useState<PipelineStatus>('pipeline-status', () => ({
    stage: 'idle',
    progress: 0,
    message: ''
  }))

  const hasVideo = computed(() => Boolean(videoUrl.value))
  const hasWork = computed(() => Boolean(videoUrl.value) || tracks.value.length > 0)
  const sourceTrack = computed(() => tracks.value.find((t) => t.kind === 'source') || null)
  const activeTrack = computed(
    () => tracks.value.find((t) => t.id === activeTrackId.value) || tracks.value[0] || null
  )
  const busy = computed(() =>
    ['extracting', 'transcribing', 'translating'].includes(status.value.stage)
  )

  function setStatus(stage: Stage, progress: number, message: string) {
    status.value = { stage, progress, message }
  }

  function setVideo(file: File) {
    if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
    videoFile.value = file
    videoUrl.value = URL.createObjectURL(file)
    videoName.value = file.name
    projectName.value = file.name.replace(/\.[^.]+$/, '')
    projectId.value = genId('p')
    tracks.value = []
    activeTrackId.value = ''
    durationMs.value = 0
    setStatus('idle', 0, '')
  }

  function setDurationFromVideo(seconds: number) {
    if (Number.isFinite(seconds) && seconds > 0) durationMs.value = Math.round(seconds * 1000)
  }

  function applyProjectData(data: { project: any; tracks: SubtitleTrack[] }) {
    const p = data.project
    projectId.value = p.id
    projectName.value = p.name
    videoName.value = p.video_name || videoName.value
    if (p.source_lang) sourceLang.value = p.source_lang
    if (p.duration_ms) durationMs.value = p.duration_ms
    tracks.value = data.tracks.map((t) => ({ ...t, style: { ...defaultStyle(), ...t.style } }))
    const exists = tracks.value.some((t) => t.id === activeTrackId.value)
    if (!exists) {
      activeTrackId.value = (sourceTrack.value || tracks.value[0])?.id || ''
    }
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  function poll(id: string) {
    stopPolling()
    let sawProcessing = false
    const tick = async () => {
      try {
        const data = await $fetch<{ project: any; tracks: SubtitleTrack[] }>(`/api/projects/${id}`)
        applyProjectData(data)
        const p = data.project
        status.value = { stage: p.stage || 'idle', progress: p.progress || 0, message: p.message || '' }

        if (p.status === 'processing') {
          sawProcessing = true
          pollTimer = setTimeout(tick, 1500)
        } else if (p.status === 'error') {
          status.value = { stage: 'error', progress: 0, message: p.message || 'Failed.' }
          if (sawProcessing) notify('Job failed', `${p.name}: ${p.message || 'Something went wrong.'}`)
        } else {
          if (pendingTarget.value) {
            const target = pendingTarget.value
            const tt = tracks.value.find((t) => t.lang === target && t.kind === 'translation')
            if (tt) activeTrackId.value = tt.id
            pendingTarget.value = ''
            if (sawProcessing) notify('Translation ready', `${p.name} — ${langLabel(target)} subtitles are done.`)
          } else if (autoTranslateLang.value) {
            const t = autoTranslateLang.value
            autoTranslateLang.value = ''
            status.value = { stage: 'done', progress: 1, message: p.message || 'Done.' }
            translate(t)
            return
          } else if (sawProcessing) {
            const count = sourceTrack.value?.cues.length || 0
            notify('Subtitles ready', `${p.name} — ${count} lines transcribed.`)
          }
          status.value = { stage: 'done', progress: 1, message: p.message || 'Done.' }
        }
      } catch {
        pollTimer = setTimeout(tick, 2500)
      }
    }
    tick()
  }

  async function generate(autoTranslateTo?: string) {
    if (!videoFile.value) return
    try {
      autoTranslateLang.value = autoTranslateTo || ''
      if (import.meta.client) localStorage.setItem(STORAGE_KEY, projectId.value)
      setStatus('extracting', 0, 'Loading audio engine…')
      await loadFfmpeg()

      const durationSec = durationMs.value ? durationMs.value / 1000 : 0
      setStatus('extracting', 0.02, 'Extracting audio from video…')
      const chunks = await extractChunks(videoFile.value, durationSec, cfg.public.chunkSeconds, (r) =>
        setStatus('extracting', 0.02 + r * 0.9, 'Extracting audio from video…')
      )
      if (!chunks.length) throw new Error('No audio track was found in this file.')

      setStatus('transcribing', 0, 'Uploading audio to the transcription agent…')
      const fd = new FormData()
      fd.append(
        'meta',
        JSON.stringify({
          id: projectId.value,
          name: projectName.value,
          videoName: videoName.value,
          sourceLang: sourceLang.value,
          durationMs: durationMs.value,
          branding: branding.value.trim()
        })
      )
      fd.append('offsets', JSON.stringify(chunks.map((c) => c.offsetMs)))
      for (const c of chunks) fd.append('chunk', c.blob, `chunk_${c.index}.mp3`)

      await $fetch('/api/jobs/transcribe', { method: 'POST', body: fd })
      poll(projectId.value)
    } catch (err: any) {
      setStatus('error', 0, err?.statusMessage || err?.message || 'Generation failed.')
    }
  }

  async function translate(target = targetLang.value) {
    if (!sourceTrack.value?.cues.length) return
    try {
      pendingTarget.value = target
      setStatus('translating', 0.02, `Translating to ${langLabel(target)}…`)
      await $fetch('/api/jobs/translate', {
        method: 'POST',
        body: { projectId: projectId.value, targetLang: target }
      })
      poll(projectId.value)
    } catch (err: any) {
      setStatus('error', 0, err?.statusMessage || err?.message || 'Translation failed.')
    }
  }

  async function save() {
    try {
      await $fetch('/api/projects', {
        method: 'POST',
        body: {
          id: projectId.value,
          name: projectName.value,
          videoName: videoName.value,
          sourceLang: sourceLang.value,
          durationMs: durationMs.value,
          status: tracks.value.length ? 'completed' : 'draft',
          tracks: tracks.value
        }
      })
    } catch {
      /* best-effort */
    }
  }

  async function loadProject(id: string) {
    stopPolling()
    const data = await $fetch<{ project: any; tracks: SubtitleTrack[] }>(`/api/projects/${id}`)
    activeTrackId.value = ''
    applyProjectData(data)
    videoUrl.value = ''
    videoFile.value = null
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, id)
    const p = data.project
    status.value = { stage: p.stage || 'idle', progress: p.progress || 0, message: p.message || '' }
    if (p.status === 'processing') poll(id)
  }

  async function resume() {
    if (!import.meta.client) return
    const id = localStorage.getItem(STORAGE_KEY)
    if (!id) return
    try {
      const data = await $fetch<{ project: any; tracks: SubtitleTrack[] }>(`/api/projects/${id}`)
      applyProjectData(data)
      const p = data.project
      status.value = { stage: p.stage || 'idle', progress: p.progress || 0, message: p.message || '' }
      if (p.status === 'processing') poll(id)
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  function exportTrack(trackId: string, format: 'srt' | 'vtt' | 'ass' | 'txt') {
    const track = tracks.value.find((t) => t.id === trackId)
    if (!track) return
    const cues = [...track.cues].sort((a, b) => a.start - b.start)
    let content = ''
    let mime = 'text/plain'
    if (format === 'srt') content = cuesToSrt(cues)
    else if (format === 'vtt') content = cuesToVtt(cues)
    else if (format === 'txt') content = cuesToTxt(cues)
    else content = cuesToAss(cues, track.style)
    if (format === 'vtt') mime = 'text/vtt'
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${projectName.value}.${track.lang}.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    projectId,
    projectName,
    videoName,
    videoUrl,
    videoFile,
    durationMs,
    sourceLang,
    targetLang,
    branding,
    tracks,
    activeTrackId,
    activeTrack,
    sourceTrack,
    status,
    hasVideo,
    hasWork,
    busy,
    setVideo,
    setDurationFromVideo,
    generate,
    translate,
    save,
    loadProject,
    resume,
    exportTrack,
    defaultStyle: () => defaultStyle() as TrackStyle
  }
}
