export default defineEventHandler(() => {
  const db = useDb()
  const rows = db
    .prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM tracks t WHERE t.project_id = p.id) AS track_count
       FROM projects p ORDER BY p.updated_at DESC LIMIT 30`
    )
    .all()
  return rows
})
