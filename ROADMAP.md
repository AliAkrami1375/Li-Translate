# Roadmap

LiTranslate today covers the full **subtitle** pipeline: extract → transcribe → translate → edit
→ export. The roadmap below extends it from a subtitling tool into a complete **localization and
dubbing** studio. Items are grouped by theme and roughly ordered by priority, not by fixed dates.

---

## Now (shipped)

- ✅ In-browser audio extraction (`ffmpeg.wasm`)
- ✅ Transcription agent with segment-level timing and chunk stitching
- ✅ Translation agent with 1:1 cue mapping across languages
- ✅ Subtitle editor — timeline, timing controls, split/merge, styling
- ✅ Multi-track projects with SQLite persistence
- ✅ Export to SRT / VTT / ASS / TXT

---

## Next — Voice & Dubbing

The headline direction: turn a translated subtitle track into a fully **dubbed** video, in the
original speaker's voice.

### Agent 3 — Voice Cloning Agent
- Capture a short voice reference per speaker from the source audio.
- Clone the timbre and speaking style so translated speech sounds like the original person.
- Per-speaker voice profiles stored alongside the project.

### Agent 4 — Dubbing / Speech Synthesis Agent
- Render each translated cue to speech using the cloned voice.
- **Time-stretch to fit** each cue's window so the dub stays in sync with the picture.
- Prosody and emphasis hints derived from the source segment.

### Supporting work
- **Speaker diarization** — detect and label who is speaking, so multi-speaker videos get
  distinct cloned voices.
- **Audio mixing** — duck or remove the original dialogue, preserve background music and SFX,
  and mux the new voice track back onto the video.
- **Dub preview & export** — review the dubbed timeline in the editor and export a finished
  video file (burned-in subtitles optional).

---

## Later — Studio & Quality

- **Translation memory & glossaries** — enforce consistent terminology and reuse approved
  translations across projects.
- **Quality passes** — automated review agent that checks reading speed (CPS), line length, and
  translation faithfulness, flagging cues that need attention.
- **Karaoke / word-level timing** — word-by-word highlighting for songs and emphasis.
- **Collaboration** — shareable projects, comments, and review workflows.
- **Import sources** — YouTube links, direct URLs, and in-app audio recording.
- **Batch processing** — queue many files and localize them into several languages at once.

---

## Guiding principles

- **Agent-per-responsibility** — every new capability ships as a focused agent with a narrow
  contract and a swappable model, the same pattern used by the transcription and translation
  agents today.
- **Timing is sacred** — subtitles and dubs must always stay locked to the picture.
- **Local-first** — keep as much of the pipeline in the browser as possible for speed and privacy.

Suggestions and contributions are welcome — open an issue to discuss a feature before building it.
