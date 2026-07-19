import type { Cue } from '~~/shared/subtitles'

const BATCH = 40

const NAMES: Record<string, string> = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian',
  pt: 'Portuguese', nl: 'Dutch', ru: 'Russian', ja: 'Japanese', ko: 'Korean',
  zh: 'Chinese', ar: 'Arabic', fa: 'Persian', tr: 'Turkish', hi: 'Hindi',
  pl: 'Polish', sv: 'Swedish', uk: 'Ukrainian', vi: 'Vietnamese', id: 'Indonesian',
  th: 'Thai', he: 'Hebrew', ro: 'Romanian', el: 'Greek', cs: 'Czech'
}

export function langName(code: string): string {
  return NAMES[code] || code
}

async function translateBatch(
  batch: Cue[],
  sourceLang: string | undefined,
  targetLang: string
): Promise<string[]> {
  const target = langName(targetLang)
  const source = sourceLang && sourceLang !== 'auto' ? langName(sourceLang) : 'the source language'
  const numbered = batch.map((c, i) => `${i + 1}. ${c.text.replace(/\n/g, ' ')}`).join('\n')

  const system =
    `You are a professional subtitle translator. Translate each numbered subtitle line from ${source} into ${target}. ` +
    `Produce natural, fluent, idiomatic ${target} that fits on screen, not a literal word-for-word rendering. ` +
    `Keep the exact same number of lines and the same numbering. Never merge, split, add, or drop lines. ` +
    `Preserve names, numbers, and proper nouns. Return strictly a JSON object of the form ` +
    `{"lines": ["translation 1", "translation 2", ...]} with one entry per input line, in order.`

  const raw = await chatCompletion(
    [
      { role: 'system', content: system },
      { role: 'user', content: numbered }
    ],
    { temperature: 0.2, jsonMode: true }
  )

  let parsed: any
  try {
    parsed = JSON.parse(raw)
  } catch {
    const match = raw.match(/\{[\s\S]*\}/)
    parsed = match ? JSON.parse(match[0]) : { lines: [] }
  }

  const lines: string[] = Array.isArray(parsed?.lines)
    ? parsed.lines
    : Array.isArray(parsed)
      ? parsed
      : []

  return batch.map((c, i) => (typeof lines[i] === 'string' ? lines[i].trim() : c.text))
}

export async function translateCues(
  cues: Cue[],
  sourceLang: string | undefined,
  targetLang: string,
  onBatch?: (cuesSoFar: Cue[], done: number, total: number) => void
): Promise<Cue[]> {
  const out: Cue[] = []
  for (let i = 0; i < cues.length; i += BATCH) {
    const batch = cues.slice(i, i + BATCH)
    const translated = await translateBatch(batch, sourceLang, targetLang)
    batch.forEach((c, idx) => out.push({ ...c, text: translated[idx] }))
    onBatch?.([...out], Math.min(i + BATCH, cues.length), cues.length)
  }
  return out
}
