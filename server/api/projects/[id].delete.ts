export default defineEventHandler((event) => {
  const db = useDb()
  const id = getRouterParam(event, 'id')
  db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  return { ok: true }
})
