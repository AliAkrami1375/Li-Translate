import { cueId, type Cue } from '~~/shared/subtitles'

export interface TranscriptionResult {
  language: string
  cues: Cue[]
}

export async function transcribeAudio(
  data: Uint8Array,
  filename: string,
  mime: string,
  language: string,
  offsetMs: number,
  onRetry?: (attempt: number) => void
): Promise<TranscriptionResult> {
  const cfg = openrouterConfig()

  const build = () => {
    const fd = new FormData()
    fd.append('model', cfg.transcriptionModel)
    fd.append('response_format', 'verbose_json')
    fd.append('timestamp_granularities[]', 'segment')
    if (language && language !== 'auto') fd.append('language', language)
    fd.append('file', new Blob([data], { type: mime }), filename)
    return fd
  }

  let result: any
  try {
    result = await withRetry(
      () =>
        $fetch<any>(`${cfg.openrouterBaseUrl}/audio/transcriptions`, {
          method: 'POST',
          headers: orHeaders(cfg),
          body: build(),
          timeout: 180000
        }),
      { retries: 4, onRetry: (attempt) => onRetry?.(attempt) }
    )
  } catch (err: any) {
    const detail = err?.data?.error?.message || err?.data?.message || err?.message
    throw new Error(`Transcription failed after multiple attempts: ${detail}`)
  }

  const segments: Array<{ start: number; end: number; text: string }> = Array.isArray(result?.segments)
    ? result.segments
    : []

  const cues: Cue[] = segments
    .filter((s) => s.text?.trim())
    .map((s) => ({
      id: cueId(),
      start: Math.round(s.start * 1000) + offsetMs,
      end: Math.round(s.end * 1000) + offsetMs,
      text: s.text.trim()
    }))

  return {
    language: result?.language || language || 'auto',
    cues: cues.length
      ? cues
      : result?.text
        ? [{ id: cueId(), start: offsetMs, end: offsetMs + 4000, text: String(result.text).trim() }]
        : []
  }
}
