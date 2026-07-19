<div align="center">

# LiTranslate

### AI-powered video subtitling & localization studio

Extract audio in the browser, transcribe it with a Whisper-class model, translate it into any
language, and fine-tune every cue in a full timeline editor — all from a single page.

<br/>

![LiTranslate dashboard](docs/screenshot.png)

<br/>

<a href="#getting-started"><b>Getting started</b></a> ·
<a href="#the-agent-system"><b>Agent system</b></a> ·
<a href="#architecture"><b>Architecture</b></a> ·
<a href="ROADMAP.md"><b>Roadmap</b></a>

</div>

---

## Overview

LiTranslate turns any video or audio file into clean, time-aligned subtitles and then localizes
them into other languages. The heavy lifting is split between two focused AI agents — one that
listens, one that writes — coordinated in the browser so your media never has to leave the client
before it is ready.

The result is a fast, private, single-page workflow: **drop a file → generate subtitles →
translate → edit → export**.

## Highlights

- **In-browser audio extraction** — `ffmpeg.wasm` demuxes and resamples audio to 16 kHz mono
  locally; the raw video is never uploaded.
- **Two-agent pipeline** — a transcription agent and a translation agent with clearly separated
  responsibilities and configurable models.
- **Frame-accurate timing** — segment-level timestamps, chunk-offset stitching, and per-cue
  nudging keep subtitles locked to the audio.
- **Full subtitle editor** — video player with live caption overlay, timeline, split/merge,
  timing controls, and styling (font, size, color, background, outline, position).
- **Multi-language tracks** — keep the source transcript and any number of translations side by
  side and switch between them instantly.
- **Export anywhere** — SRT, VTT, ASS, and TXT.
- **Local persistence** — projects and tracks are stored in an embedded SQLite database.

## The Agent System

LiTranslate is built around two independent, single-purpose agents. Each owns one stage of the
pipeline, exposes a narrow HTTP contract, and can be pointed at a different model. Keeping them
decoupled means the transcription quality and the translation quality can be tuned — or swapped —
without touching the rest of the app.

### Agent 1 — Transcription Agent (Speech → Text)

**Responsibility:** convert spoken audio into time-aligned text segments.

| | |
| --- | --- |
| **Endpoint** | `POST /api/transcribe` |
| **Model** | Whisper-class model, configurable via `TRANSCRIPTION_MODEL` |
| **Input** | 16 kHz mono audio chunk + optional source-language hint + chunk offset |
| **Output** | Normalized cues `{ start, end, text }` with millisecond timestamps |

How it works:

1. The client extracts audio and splits long media into fixed-length chunks (`CHUNK_SECONDS`).
   Chunking keeps accuracy high on long-form content and stays within model limits.
2. Each chunk is sent to the model requesting `verbose_json` with **segment-level granularity**,
   which returns start/end times for every spoken segment rather than a single flat transcript.
3. The agent shifts every segment by its chunk offset, so timestamps remain globally correct once
   all chunks are merged.
4. Segments are cleaned, sorted, and returned as cues. If a source language is provided it is
   passed to the model as a hint; otherwise the detected language is reported back.

The agent is intentionally stateless — timing correctness comes from the offset math and
segment timestamps, not from any server-side session.

### Agent 2 — Translation Agent (Subtitle Localization)

**Responsibility:** localize source cues into a target language **without disturbing timing**.

| | |
| --- | --- |
| **Endpoint** | `POST /api/translate` |
| **Model** | Instruction-following LLM, configurable via `TRANSLATION_MODEL` |
| **Input** | Source cues + source/target language |
| **Output** | One translated line per source cue, index-aligned |

How it works:

1. Cues are processed in **batches** to balance context and latency.
2. Each batch is sent with a strict contract: return exactly one line per input line, in order,
   as structured JSON. The agent never merges, splits, adds, or drops lines — this guarantees a
   **1:1 mapping** so the original timestamps are reused verbatim.
3. The prompt steers the model toward natural, idiomatic, on-screen phrasing (not literal
   word-for-word translation) while preserving names, numbers, and proper nouns.
4. If the model ever returns a malformed or short batch, the agent falls back to the source text
   for the missing lines, so a project never ends up with holes.

Because translation reuses the source cue boundaries, a translated track inherits perfect timing
for free and can be exported immediately.

### Orchestration

The browser is the conductor. It runs Agent 1 chunk-by-chunk to build the source track, then
invokes Agent 2 on demand for each requested language. Progress is streamed to the UI at every
stage (extraction → transcription → translation), and completed work is persisted so it survives
a refresh.

## Architecture

```mermaid
flowchart LR
    A[Video / Audio file] --> B[ffmpeg.wasm<br/>extract + chunk audio]
    B --> C{{Agent 1<br/>Transcription}}
    C --> D[Source subtitle track<br/>time-aligned cues]
    D --> E{{Agent 2<br/>Translation}}
    E --> F[Translated tracks]
    D --> G[Subtitle Editor]
    F --> G
    G --> H[Export<br/>SRT · VTT · ASS · TXT]
    D --> I[(SQLite)]
    F --> I
```

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Nuxt 3 / Vue 3 (SSR) |
| Styling | Tailwind CSS |
| Audio | `ffmpeg.wasm` (client-side) |
| AI gateway | OpenRouter (OpenAI-compatible API) |
| Storage | Embedded SQLite (`node:sqlite`, no native build) |

## Getting started

> Requires **Node 22.5+** (uses the built-in `node:sqlite`) and a Chromium-based browser
> (audio extraction relies on cross-origin isolation).

```bash
git clone https://github.com/AliAkrami1375/Li-Translate.git
cd Li-Translate
cp .env.example .env      # add your OpenRouter key and pick models
npm install
npm run dev               # http://localhost:3000
```

### Configuration

All configuration lives in `.env`:

| Variable | Description | Default |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | Your OpenRouter API key | — |
| `OPENROUTER_BASE_URL` | API base URL | `https://openrouter.ai/api/v1` |
| `TRANSCRIPTION_MODEL` | Model used by the transcription agent | `openai/whisper-1` |
| `TRANSLATION_MODEL` | Model used by the translation agent | `anthropic/claude-sonnet-5` |
| `CHUNK_SECONDS` | Audio chunk length before transcription | `480` |
| `MAX_FILE_SIZE_GB` | Upload size guard | `10` |

> **Transcription endpoint:** Agent 1 posts audio to the OpenAI-compatible
> `/audio/transcriptions` route with `verbose_json` to obtain segment timestamps. Point
> `OPENROUTER_BASE_URL` at any provider that serves that endpoint for your chosen Whisper model.
> Translation uses the standard `/chat/completions` route and works with any chat model.

## Usage

1. Drop a video or audio file onto the page.
2. Pick the source language (or leave **Auto Detect**) and, optionally, a target language.
3. Press **Generate Subtitles**. Audio is extracted locally and transcribed into a source track.
4. Use **Translate** to localize the track into any language.
5. Refine cues in the editor — timing, splits/merges, text, and caption styling.
6. **Export** to SRT, VTT, ASS, or TXT.

Every project is saved automatically and reappears under **Recent Projects**.

## Project structure

```
├── server/api/          HTTP routes — transcribe, translate, projects, config
│   └── utils/           OpenRouter client + SQLite layer
├── composables/         Pipeline orchestration, ffmpeg, player, languages
├── components/          Upload, settings, editor, timeline, styling, cue list
├── shared/              Subtitle model + SRT/VTT/ASS/TXT serializers
└── pages/index.vue      The single-page workflow
```

## License

MIT
