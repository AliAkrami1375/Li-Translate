import { cueId, type Cue } from '~~/shared/subtitles'

const MAX_CHARS = 84
const MAX_DURATION = 6000
const MIN_DURATION = 900

function splitSentences(text: string): string[] {
  const parts = text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?…؟])\s+|(?<=[،,;:])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return parts.length ? parts : [text.trim()]
}

function packWords(sentence: string): string[] {
  if (sentence.length <= MAX_CHARS) return [sentence]
  const words = sentence.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    if ((current + ' ' + word).trim().length > MAX_CHARS) {
      if (current) lines.push(current.trim())
      current = word
    } else {
      current = (current + ' ' + word).trim()
    }
  }
  if (current) lines.push(current.trim())
  return lines
}

function buildLines(text: string): string[] {
  const lines: string[] = []
  let current = ''
  for (const sentence of splitSentences(text)) {
    for (const piece of packWords(sentence)) {
      if (!current) {
        current = piece
      } else if ((current + ' ' + piece).length <= MAX_CHARS) {
        current = current + ' ' + piece
      } else {
        lines.push(current)
        current = piece
      }
    }
  }
  if (current) lines.push(current)
  return lines
}

export function segmentCues(cues: Cue[]): Cue[] {
  const out: Cue[] = []

  for (const cue of cues) {
    const text = cue.text.trim()
    const duration = cue.end - cue.start
    if (!text) continue

    if (text.length <= MAX_CHARS && duration <= MAX_DURATION) {
      out.push({ ...cue, text })
      continue
    }

    const lines = buildLines(text)
    const totalChars = lines.reduce((sum, l) => sum + l.length, 0) || 1
    let cursor = cue.start

    lines.forEach((line, i) => {
      const share = Math.round(duration * (line.length / totalChars))
      const end = i === lines.length - 1 ? cue.end : Math.min(cue.end, cursor + Math.max(MIN_DURATION, share))
      out.push({ id: cueId(), start: cursor, end: Math.max(end, cursor + MIN_DURATION), text: line })
      cursor = end
    })
  }

  return out.sort((a, b) => a.start - b.start)
}
