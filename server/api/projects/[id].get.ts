export default defineEventHandler((event) => {
  const db = useDb()
  const id = getRouterParam(event, 'id')
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any
  if (!project) {
    throw createError({ statusCode: 404, statusMessage: 'Project not found.' })
  }
  const tracks = (db.prepare('SELECT * FROM tracks WHERE project_id = ? ORDER BY created_at').all(id) as any[]).map(
    (t) => ({
      id: t.id,
      projectId: t.project_id,
      lang: t.lang,
      label: t.label,
      kind: t.kind,
      cues: JSON.parse(t.cues || '[]'),
      style: JSON.parse(t.style || '{}')
    })
  )
  return { project, tracks }
})
