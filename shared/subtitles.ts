export interface Cue {
  id: string
  start: number
  end: number
  text: string
}

export interface TrackStyle {
  fontFamily: string
  fontSize: number
  color: string
  background: string
  bold: boolean
  italic: boolean
  outline: number
  position: 'bottom' | 'top' | 'middle'
}

export interface SubtitleTrack {
  id: string
  projectId: string
  lang: string
  label: string
  kind: 'source' | 'translation'
  cues: Cue[]
  style: TrackStyle
}

export const defaultStyle = (): TrackStyle => ({
  fontFamily: 'Inter',
  fontSize: 22,
  color: '#ffffff',
  background: 'rgba(0,0,0,0.65)',
  bold: false,
  italic: false,
  outline: 2,
  position: 'bottom'
})

export function pad(n: number, len = 2): string {
  return String(Math.floor(n)).padStart(len, '0')
}

export function msToTimestamp(ms: number, sep = ','): string {
  ms = Math.max(0, Math.round(ms))
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const millis = ms % 1000
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(millis, 3)}`
}

export function timestampToMs(value: string): number {
  const m = value.trim().match(/(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/)
  if (!m) return 0
  const [, h, min, s, ms] = m
  return (
    Number(h) * 3600000 +
    Number(min) * 60000 +
    Number(s) * 1000 +
    Number(ms.padEnd(3, '0'))
  )
}

export function cuesToSrt(cues: Cue[]): string {
  return cues
    .map((c, i) => {
      return `${i + 1}\n${msToTimestamp(c.start)} --> ${msToTimestamp(c.end)}\n${c.text.trim()}\n`
    })
    .join('\n')
}

export function cuesToVtt(cues: Cue[]): string {
  const body = cues
    .map((c) => {
      return `${msToTimestamp(c.start, '.')} --> ${msToTimestamp(c.end, '.')}\n${c.text.trim()}\n`
    })
    .join('\n')
  return `WEBVTT\n\n${body}`
}

export function cuesToTxt(cues: Cue[]): string {
  return cues.map((c) => c.text.trim()).join('\n')
}

function hexToAss(hex: string): string {
  const clean = hex.replace('#', '')
  if (clean.length < 6) return '&H00FFFFFF'
  const r = clean.slice(0, 2)
  const g = clean.slice(2, 4)
  const b = clean.slice(4, 6)
  return `&H00${b}${g}${r}`.toUpperCase()
}

export function cuesToAss(cues: Cue[], style: TrackStyle): string {
  const align = style.position === 'top' ? 8 : style.position === 'middle' ? 5 : 2
  const primary = hexToAss(style.color)
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${style.fontFamily},${Math.round(style.fontSize * 2.2)},${primary},&H00000000,&H80000000,${style.bold ? -1 : 0},${style.italic ? -1 : 0},1,${style.outline},1,${align},60,60,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`

  const events = cues
    .map((c) => {
      const text = c.text.replace(/\r?\n/g, '\\N').trim()
      return `Dialogue: 0,${msToTimestamp(c.start, '.').slice(0, -1)},${msToTimestamp(
        c.end,
        '.'
      ).slice(0, -1)},Default,,0,0,0,,${text}`
    })
    .join('\n')

  return `${header}\n${events}\n`
}

export function parseSrt(input: string): Cue[] {
  const blocks = input.replace(/\r\n/g, '\n').split(/\n\n+/)
  const cues: Cue[] = []
  for (const block of blocks) {
    const lines = block.split('\n').filter(Boolean)
    if (!lines.length) continue
    const timeLine = lines.find((l) => l.includes('-->'))
    if (!timeLine) continue
    const [start, end] = timeLine.split('-->').map((s) => timestampToMs(s))
    const textLines = lines.slice(lines.indexOf(timeLine) + 1)
    cues.push({
      id: cueId(),
      start,
      end,
      text: textLines.join('\n')
    })
  }
  return cues
}

export function cueId(): string {
  return 'c_' + Math.random().toString(36).slice(2, 10)
}
