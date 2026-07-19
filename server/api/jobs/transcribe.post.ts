import { startTranscription, type ChunkInput } from '~~/server/utils/jobs'

export default defineEventHandler(async (event) => {
  openrouterConfig()

  const form = await readMultipartFormData(event)
  if (!form) throw createError({ statusCode: 400, statusMessage: 'Missing form data.' })

  const field = (name: string) => form.find((p) => p.name === name)?.data?.toString()
  const metaRaw = field('meta')
  const offsetsRaw = field('offsets')
  if (!metaRaw) throw createError({ statusCode: 400, statusMessage: 'Missing meta.' })

  const meta = JSON.parse(metaRaw)
  const offsets: number[] = offsetsRaw ? JSON.parse(offsetsRaw) : []

  const chunks: ChunkInput[] = form
    .filter((p) => p.name === 'chunk' && p.data)
    .map((p, i) => ({ data: new Uint8Array(p.data), offsetMs: offsets[i] ?? 0, index: i }))

  if (!chunks.length) throw createError({ statusCode: 400, statusMessage: 'No audio chunks received.' })

  startTranscription(meta, chunks)
  return { ok: true, id: meta.id }
})
