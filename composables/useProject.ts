import {
  cueId,
  cuesToAss,
  cuesToSrt,
  cuesToTxt,
  cuesToVtt,
  defaultStyle,
  type Cue,
  type SubtitleTrack,
  type TrackStyle
} from '~~/shared/subtitles'

type Stage = 'idle' | 'extracting' | 'transcribing' | 'translating' | 'saving' | 'done' | 'error'

export interface PipelineStatus {
  stage: Stage
  progress: number
  message: string
}

function genId(prefix: string) {
  return prefix + '_' + Math.random().toString(36).slice(2, 10)
}

export function useProject() {
  const { extractChunks, load: loadFfmpeg } = useFfmpeg()
  const { label: langLabel } = useLanguages()
  const cfg = useRuntimeConfig()

  const projectId = useState('project-id', () => genId('p'))
  const projectName = useState('project-name', () => 'Untitled Project')
  const videoName = useState('video-name', () => '')
  const videoUrl = useState<string>('video-url', () => '')
  const videoFile = useState<File | null>('video-file', () => null)
  const durationMs = useState('duration-ms', () => 0)

  const sourceLang = useState('source-lang', () => 'auto')
  const targetLang = useState('target-lang', () => 'en')

  const tracks = useState<SubtitleTrack[]>('tracks', () => [])
  const activeTrackId = useState<string>('active-track', () => '')

  const status = useState<PipelineStatus>('pipeline-status', () => ({
    stage: 'idle',
    progress: 0,
    message: ''
  }))

  const hasVideo = computed(() => Boolean(videoUrl.value))
  const sourceTrack = computed(() => tracks.value.find((t) => t.kind === 'source') || null)
  const activeTrack = computed(
    () => tracks.value.find((t) => t.id === activeTrackId.value) || tracks.value[0] || null
  )
  const busy = computed(() =>
    ['extracting', 'transcribing', 'translating', 'saving'].includes(status.value.stage)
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

  async function generate() {
    if (!videoFile.value) return
    try {
      setStatus('extracting', 0, 'Loading audio engine…')
      await loadFfmpeg()

      const durationSec = durationMs.value ? durationMs.value / 1000 : 0
      setStatus('extracting', 0.02, 'Extracting audio from video…')
      const chunks = await extractChunks(
        videoFile.value,
        durationSec,
        cfg.public.chunkSeconds,
        (r) => setStatus('extracting', 0.02 + r * 0.28, 'Extracting audio from video…')
      )

      const track: SubtitleTrack = {
        id: genId('t'),
        projectId: projectId.value,
        lang: sourceLang.value,
        label: `${langLabel(sourceLang.value)} (Source)`,
        kind: 'source',
        cues: [],
        style: defaultStyle()
      }
      tracks.value = [track]
      activeTrackId.value = track.id
      const live = tracks.value[0]

      let detected = sourceLang.value

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i]
        setStatus(
          'transcribing',
          0.3 + (i / chunks.length) * 0.65,
          `Transcribing speech (${i + 1}/${chunks.length})…`
        )

        const fd = new FormData()
        fd.append('file', chunk.blob, `chunk_${chunk.index}.mp3`)
        fd.append('language', sourceLang.value)
        fd.append('offset', String(chunk.offsetMs))

        const res = await $fetch<{ language: string; cues: Cue[] }>('/api/transcribe', {
          method: 'POST',
          body: fd
        })
        if (res.language && res.language !== 'auto') detected = res.language

        live.cues = [...live.cues, ...res.cues].sort((a, b) => a.start - b.start)
        live.lang = detected
        live.label = `${langLabel(detected)} (Source)`
      }

      if (detected && detected !== 'auto') sourceLang.value = detected
      setStatus('done', 1, `Generated ${live.cues.length} subtitles.`)
      await save()
    } catch (err: any) {
      setStatus('error', 0, err?.statusMessage || err?.message || 'Generation failed.')
    }
  }

  async function translate(target = targetLang.value) {
    const src = sourceTrack.value
    if (!src?.cues.length) return
    try {
      setStatus('translating', 0.05, `Translating to ${langLabel(target)}…`)
      const res = await $fetch<{ cues: { id: string; text: string }[] }>('/api/translate', {
        method: 'POST',
        body: {
          cues: src.cues.map((c) => ({ id: c.id, text: c.text })),
          sourceLang: src.lang,
          targetLang: target
        }
      })

      const map = new Map(res.cues.map((c) => [c.id, c.text]))
      const cues: Cue[] = src.cues.map((c) => ({
        id: cueId(),
        start: c.start,
        end: c.end,
        text: map.get(c.id) ?? c.text
      }))

      const existing = tracks.value.find((t) => t.kind === 'translation' && t.lang === target)
      if (existing) {
        existing.cues = cues
      } else {
        const track: SubtitleTrack = {
          id: genId('t'),
          projectId: projectId.value,
          lang: target,
          label: langLabel(target),
          kind: 'translation',
          cues,
          style: defaultStyle()
        }
        tracks.value = [...tracks.value, track]
        activeTrackId.value = track.id
      }

      setStatus('done', 1, `Translated to ${langLabel(target)}.`)
      await save()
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
      /* persistence is best-effort */
    }
  }

  async function loadProject(id: string) {
    const data = await $fetch<{ project: any; tracks: SubtitleTrack[] }>(`/api/projects/${id}`)
    projectId.value = data.project.id
    projectName.value = data.project.name
    videoName.value = data.project.video_name || ''
    sourceLang.value = data.project.source_lang || 'auto'
    durationMs.value = data.project.duration_ms || 0
    tracks.value = data.tracks.map((t) => ({ ...t, style: { ...defaultStyle(), ...t.style } }))
    activeTrackId.value = tracks.value[0]?.id || ''
    videoUrl.value = ''
    videoFile.value = null
    setStatus('idle', 0, 'Loaded project — re-select the video file to preview.')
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
    else {
      content = cuesToAss(cues, track.style)
    }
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
    tracks,
    activeTrackId,
    activeTrack,
    sourceTrack,
    status,
    hasVideo,
    busy,
    setVideo,
    setDurationFromVideo,
    generate,
    translate,
    save,
    loadProject,
    exportTrack,
    defaultStyle: () => defaultStyle() as TrackStyle
  }
}
