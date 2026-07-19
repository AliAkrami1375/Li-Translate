interface SaveTrack {
  id: string
  lang: string
  label: string
  kind: 'source' | 'translation'
  cues: unknown[]
  style: Record<string, unknown>
}

interface SaveBody {
  id: string
  name: string
  videoName?: string
  sourceLang?: string
  durationMs?: number
  status?: string
  tracks: SaveTrack[]
}

export default defineEventHandler(async (event) => {
  const db = useDb()
  const body = await readBody<SaveBody>(event)
  if (!body?.id || !body?.name) {
    throw createError({ statusCode: 400, statusMessage: 'id and name are required.' })
  }

  const ts = now()

  db.prepare(
    `INSERT INTO projects (id, name, video_name, source_lang, duration_ms, status, created_at, updated_at)
     VALUES (@id, @name, @video_name, @source_lang, @duration_ms, @status, @ts, @ts)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       video_name = excluded.video_name,
       source_lang = excluded.source_lang,
       duration_ms = excluded.duration_ms,
       status = excluded.status,
       updated_at = excluded.updated_at`
  ).run({
    id: body.id,
    name: body.name,
    video_name: body.videoName || null,
    source_lang: body.sourceLang || null,
    duration_ms: body.durationMs || 0,
    status: body.status || 'draft',
    ts
  })

  const insertTrack = db.prepare(
    `INSERT INTO tracks (id, project_id, lang, label, kind, cues, style, created_at, updated_at)
     VALUES (@id, @project_id, @lang, @label, @kind, @cues, @style, @ts, @ts)
     ON CONFLICT(id) DO UPDATE SET
       lang = excluded.lang,
       label = excluded.label,
       kind = excluded.kind,
       cues = excluded.cues,
       style = excluded.style,
       updated_at = excluded.updated_at`
  )

  const keep = new Set((body.tracks || []).map((t) => t.id))
  const existing = db.prepare('SELECT id FROM tracks WHERE project_id = ?').all(body.id) as {
    id: string
  }[]
  const del = db.prepare('DELETE FROM tracks WHERE id = ?')

  db.exec('BEGIN')
  try {
    for (const row of existing) {
      if (!keep.has(row.id)) del.run(row.id)
    }
    for (const t of body.tracks || []) {
      insertTrack.run({
        id: t.id,
        project_id: body.id,
        lang: t.lang,
        label: t.label || t.lang,
        kind: t.kind,
        cues: JSON.stringify(t.cues || []),
        style: JSON.stringify(t.style || {}),
        ts
      })
    }
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }

  return { ok: true, id: body.id, updatedAt: ts }
})
