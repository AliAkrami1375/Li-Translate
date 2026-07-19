import type { FFmpeg } from '@ffmpeg/ffmpeg'

export interface AudioChunk {
  blob: Blob
  offsetMs: number
  index: number
}

const CORE_BASE = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'

let ffmpeg: FFmpeg | null = null
let loading: Promise<FFmpeg> | null = null

async function getFfmpeg(onLog?: (msg: string) => void): Promise<FFmpeg> {
  if (ffmpeg) return ffmpeg
  if (loading) return loading

  loading = (async () => {
    const { FFmpeg } = await import('@ffmpeg/ffmpeg')
    const { toBlobURL } = await import('@ffmpeg/util')
    const instance = new FFmpeg()
    if (onLog) instance.on('log', ({ message }) => onLog(message))
    await instance.load({
      coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm')
    })
    ffmpeg = instance
    return instance
  })()

  return loading
}

export function useFfmpeg() {
  const ready = useState('ffmpeg-ready', () => false)

  async function load(onLog?: (msg: string) => void) {
    await getFfmpeg(onLog)
    ready.value = true
  }

  async function extractChunks(
    file: File,
    durationSec: number,
    chunkSec: number,
    onProgress?: (ratio: number) => void
  ): Promise<AudioChunk[]> {
    const ff = await getFfmpeg()
    const { fetchFile } = await import('@ffmpeg/util')

    const inputName = 'input_media'
    await ff.writeFile(inputName, await fetchFile(file))

    const total = Math.max(1, Math.ceil(durationSec / chunkSec)) || 1
    const chunks: AudioChunk[] = []

    for (let i = 0; i < total; i++) {
      const start = i * chunkSec
      const out = `chunk_${i}.mp3`

      ff.on('progress', ({ progress }) => {
        const ratio = (i + Math.min(Math.max(progress, 0), 1)) / total
        onProgress?.(ratio)
      })

      await ff.exec([
        '-i', inputName,
        '-vn',
        '-ac', '1',
        '-ar', '16000',
        '-ss', String(start),
        '-t', String(chunkSec),
        '-b:a', '64k',
        out
      ])

      const data = (await ff.readFile(out)) as Uint8Array
      await ff.deleteFile(out)

      if (data.length > 128) {
        chunks.push({
          blob: new Blob([data], { type: 'audio/mpeg' }),
          offsetMs: start * 1000,
          index: i
        })
      }
    }

    await ff.deleteFile(inputName)
    onProgress?.(1)
    return chunks
  }

  return { ready, load, extractChunks }
}
