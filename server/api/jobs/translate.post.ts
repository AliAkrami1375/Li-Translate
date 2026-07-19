import { startTranslation } from '~~/server/utils/jobs'

export default defineEventHandler(async (event) => {
  openrouterConfig()
  const body = await readBody<{ projectId: string; targetLang: string }>(event)
  if (!body?.projectId || !body?.targetLang) {
    throw createError({ statusCode: 400, statusMessage: 'projectId and targetLang are required.' })
  }
  startTranslation(body.projectId, body.targetLang)
  return { ok: true }
})
