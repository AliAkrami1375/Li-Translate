export default defineEventHandler(() => {
  const db = useDb()
  const rows = db.prepare('SELECT * FROM projects ORDER BY updated_at DESC LIMIT 30').all() as any[]
  const trackStmt = db.prepare(
    'SELECT id, lang, label, kind FROM tracks WHERE project_id = ? ORDER BY created_at'
  )
  return rows.map((p) => ({ ...p, tracks: trackStmt.all(p.id) }))
})
