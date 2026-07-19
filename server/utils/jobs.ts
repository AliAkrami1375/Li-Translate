import { cueId, defaultStyle, type Cue, type SubtitleTrack } from '~~/shared/subtitles'
import { segmentCues } from './segment'
import { transcribeAudio } from './transcription'
import { langName, translateCues } from './translation'

export interface ChunkInput {
  data: Uint8Array
  offsetMs: number
  index: number
}

const active = new Set<string>()

export function isActive(projectId: string): boolean {
  return active.has(projectId)
}

function ensureProject(meta: {
  id: string
  name: string
  videoName?: string
  sourceLang?: string
  durationMs?: number
}) {
  const db = useDb()
  const ts = now()
  db.prepare(
    `INSERT INTO projects (id, name, video_name, source_lang, duration_ms, status, stage, progress, message, created_at, updated_at)
     VALUES (@id, @name, @video_name, @source_lang, @duration_ms, 'processing', 'extracting', 0, 'Starting…', @ts, @ts)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       video_name = excluded.video_name,
       source_lang = excluded.source_lang,
       duration_ms = excluded.duration_ms,
       status = 'processing',
       updated_at = excluded.updated_at`
  ).run({
    id: meta.id,
    name: meta.name,
    video_name: meta.videoName || null,
    source_lang: meta.sourceLang || 'auto',
    duration_ms: meta.durationMs || 0,
    ts
  })
}

function setStage(
  projectId: string,
  stage: string,
  progress: number,
  message: string,
  status = 'processing'
) {
  const db = useDb()
  db.prepare(
    `UPDATE projects SET stage = @stage, progress = @progress, message = @message, status = @status, updated_at = @ts WHERE id = @id`
  ).run({ id: projectId, stage, progress, message, status, ts: now() })
}

function upsertTrack(track: SubtitleTrack) {
  const db = useDb()
  const ts = now()
  db.prepare(
    `INSERT INTO tracks (id, project_id, lang, label, kind, cues, style, created_at, updated_at)
     VALUES (@id, @project_id, @lang, @label, @kind, @cues, @style, @ts, @ts)
     ON CONFLICT(id) DO UPDATE SET
       lang = excluded.lang, label = excluded.label, kind = excluded.kind,
       cues = excluded.cues, style = excluded.style, updated_at = excluded.updated_at`
  ).run({
    id: track.id,
    project_id: track.projectId,
    lang: track.lang,
    label: track.label,
    kind: track.kind,
    cues: JSON.stringify(track.cues),
    style: JSON.stringify(track.style),
    ts
  })
}

function loadTrack(projectId: string, trackId: string): SubtitleTrack | null {
  const db = useDb()
  const row = db.prepare('SELECT * FROM tracks WHERE id = ? AND project_id = ?').get(trackId, projectId) as any
  if (!row) return null
  return {
    id: row.id,
    projectId: row.project_id,
    lang: row.lang,
    label: row.label,
    kind: row.kind,
    cues: JSON.parse(row.cues || '[]'),
    style: JSON.parse(row.style || '{}')
  }
}

function applyBranding(cues: Cue[], branding: string): Cue[] {
  const text = branding.trim()
  if (!text) return cues
  const first = cues[0]
  if (!first) return [{ id: cueId(), start: 0, end: 3000, text }]
  if (first.start > 1200) {
    return [{ id: cueId(), start: 0, end: Math.min(first.start - 100, 4000), text }, ...cues]
  }
  return [{ ...first, text: `${text}\n${first.text}` }, ...cues.slice(1)]
}

export function startTranscription(
  meta: {
    id: string
    name: string
    videoName?: string
    sourceLang?: string
    durationMs?: number
    branding?: string
  },
  chunks: ChunkInput[]
) {
  if (active.has(meta.id)) return
  active.add(meta.id)

  ensureProject(meta)
  const trackId = `${meta.id}_src`
  const track: SubtitleTrack = {
    id: trackId,
    projectId: meta.id,
    lang: meta.sourceLang || 'auto',
    label: `${langName(meta.sourceLang || 'auto')} (Source)`,
    kind: 'source',
    cues: [],
    style: defaultStyle()
  }
  upsertTrack(track)

  ;(async () => {
    try {
      let detected = meta.sourceLang || 'auto'
      let cues: Cue[] = []

      for (let i = 0; i < chunks.length; i++) {
        setStage(
          meta.id,
          'transcribing',
          0.05 + (i / chunks.length) * 0.9,
          `Transcribing speech (${i + 1}/${chunks.length})…`
        )
        const chunk = chunks[i]
        const res = await transcribeAudio(
          chunk.data,
          `chunk_${chunk.index}.mp3`,
          'audio/mpeg',
          meta.sourceLang || 'auto',
          chunk.offsetMs,
          (attempt) =>
            setStage(
              meta.id,
              'transcribing',
              0.05 + (i / chunks.length) * 0.9,
              `Connection issue — retrying (${attempt}/4)…`
            )
        )
        if (res.language && res.language !== 'auto') detected = res.language
        cues = segmentCues([...cues, ...res.cues])

        track.lang = detected
        track.label = `${langName(detected)} (Source)`
        track.cues = meta.branding ? applyBranding(cues, meta.branding) : cues
        upsertTrack(track)
      }

      const db = useDb()
      db.prepare('UPDATE projects SET source_lang = ? WHERE id = ?').run(detected, meta.id)
      setStage(meta.id, 'done', 1, `Generated ${track.cues.length} subtitles.`, 'completed')
    } catch (err: any) {
      setStage(meta.id, 'error', 0, err?.message || 'Transcription failed.', 'error')
    } finally {
      active.delete(meta.id)
    }
  })()
}

export function startTranslation(projectId: string, targetLang: string) {
  if (active.has(projectId)) return
  const source = loadTrack(projectId, `${projectId}_src`)
  if (!source?.cues.length) return
  active.add(projectId)

  const targetTrackId = `${projectId}_${targetLang}`
  const track: SubtitleTrack = {
    id: targetTrackId,
    projectId,
    lang: targetLang,
    label: langName(targetLang),
    kind: 'translation',
    cues: [],
    style: defaultStyle()
  }
  upsertTrack(track)

  ;(async () => {
    try {
      setStage(projectId, 'translating', 0.05, `Translating to ${langName(targetLang)}…`)
      await translateCues(source.cues, source.lang, targetLang, (cuesSoFar, done, total) => {
        track.cues = cuesSoFar
        upsertTrack(track)
        setStage(projectId, 'translating', 0.05 + (done / total) * 0.9, `Translating to ${langName(targetLang)}…`)
      })
      setStage(projectId, 'done', 1, `Translated to ${langName(targetLang)}.`, 'completed')
    } catch (err: any) {
      setStage(projectId, 'error', 0, err?.message || 'Translation failed.', 'error')
    } finally {
      active.delete(projectId)
    }
  })()
}
