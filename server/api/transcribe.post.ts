import { cueId } from '~~/shared/subtitles'

interface WhisperSegment {
  start: number
  end: number
  text: string
}

export default defineEventHandler(async (event) => {
  const cfg = openrouterConfig()
  const form = await readMultipartFormData(event)
  if (!form) {
    throw createError({ statusCode: 400, statusMessage: 'Missing audio payload.' })
  }

  const filePart = form.find((p) => p.name === 'file')
  if (!filePart?.data) {
    throw createError({ statusCode: 400, statusMessage: 'Audio file part is required.' })
  }

  const language = form.find((p) => p.name === 'language')?.data?.toString().trim()
  const offset = Number(form.find((p) => p.name === 'offset')?.data?.toString() || '0')

  const fd = new FormData()
  fd.append('model', cfg.transcriptionModel)
  fd.append('response_format', 'verbose_json')
  fd.append('timestamp_granularities[]', 'segment')
  if (language && language !== 'auto') fd.append('language', language)
  fd.append(
    'file',
    new Blob([filePart.data], { type: filePart.type || 'audio/mpeg' }),
    filePart.filename || 'audio.mp3'
  )

  let result: any
  try {
    result = await $fetch<any>(`${cfg.openrouterBaseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: orHeaders(cfg),
      body: fd
    })
  } catch (err: any) {
    const detail = err?.data?.error?.message || err?.data?.message || err?.statusMessage || err?.message
    throw createError({ statusCode: 502, statusMessage: `Transcription failed: ${detail}` })
  }

  const segments: WhisperSegment[] = Array.isArray(result?.segments) ? result.segments : []

  const cues = segments.length
    ? segments
        .filter((s) => s.text?.trim())
        .map((s) => ({
          id: cueId(),
          start: Math.round(s.start * 1000) + offset,
          end: Math.round(s.end * 1000) + offset,
          text: s.text.trim()
        }))
    : result?.text
      ? [{ id: cueId(), start: offset, end: offset + 4000, text: String(result.text).trim() }]
      : []

  return {
    language: result?.language || language || 'auto',
    cues
  }
})
