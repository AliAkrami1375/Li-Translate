import { cuesToAss, cuesToSrt, cuesToTxt, cuesToVtt, defaultStyle } from '~~/shared/subtitles'

export default defineEventHandler((event) => {
  const db = useDb()
  const id = getRouterParam(event, 'id')
  const q = getQuery(event)
  const trackId = String(q.trackId || '')
  const format = String(q.format || 'srt').toLowerCase()

  const row = db.prepare('SELECT * FROM tracks WHERE id = ? AND project_id = ?').get(trackId, id) as any
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Track not found.' })

  const cues = (JSON.parse(row.cues || '[]') as any[]).sort((a, b) => a.start - b.start)
  const style = { ...defaultStyle(), ...JSON.parse(row.style || '{}') }

  let content = ''
  let mime = 'text/plain'
  if (format === 'vtt') {
    content = cuesToVtt(cues)
    mime = 'text/vtt'
  } else if (format === 'ass') {
    content = cuesToAss(cues, style)
  } else if (format === 'txt') {
    content = cuesToTxt(cues)
  } else {
    content = cuesToSrt(cues)
  }

  const project = db.prepare('SELECT name FROM projects WHERE id = ?').get(id) as any
  const base = (project?.name || 'subtitles').replace(/[^\w.-]+/g, '_')
  const filename = `${base}.${row.lang}.${format}`

  setHeader(event, 'Content-Type', `${mime}; charset=utf-8`)
  setHeader(event, 'Content-Disposition', `attachment; filename="${filename}"`)
  return content
})
