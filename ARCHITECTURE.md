# Speaking Practice Studio — architecture and handoff notes

A browser tool for rehearsing any talk: a voice-follow prompter, recorded takes, and take
reports (timing per beat, words said vs script, comfort-rewrite candidates, fillers, pauses).
First script: Jay Cappis's Leadr Pitch Day talk (3:00). Built as a static site so it runs
anywhere; meant to be rebuilt as a durable tool (possibly a Hadaforge tool) by Forge/Codex.

## Pieces
| Piece | Where | What it does |
|---|---|---|
| UI shell | `index.html` | Tabs (Rehearse, Report, History, Library, Roadmap), styles, DESIGN NOTES comment |
| App logic | `studio.js` | Everything below, one IIFE, no build step |
| Token service | `worker/sps-token.js` (Cloudflare Worker `sps-token`) | Mints ElevenLabs single-use tokens; holds the API key |
| Tracker test | `tests/align-sim.js` | Simulated noisy reads; run with `node tests/align-sim.js` |
| Hark backend (legacy) | `hark-backend/` | Original Hark Page backend; not used on GitHub Pages |

## studio.js modules (in file order)
1. **Text**: `norm()` (lowercase, numbers and "3:00" to words, aliases like Cappis), `sim()` fuzzy match, `build(script)` turns paragraphs into tokens with beat, sentence, pause and stopword flags.
2. **Store**: scripts and takes in `localStorage` (`sps-scripts`, `sps-takes`); Hark backend if present. Export/Import JSON from History.
3. **Prompter**: renders tokens, centers the current line (scrolls only when the line changes), memory-ladder modes (full, keywords, first word per beat, blank).
4. **Follow tracker** (`alignStep`, `heard`): pure state machine. Local matches commit; far jumps need a confirming next word (two if >30 words ahead); confirmed backward jumps are restarts and un-strike. Shared by live follow, interim preview and `rescore()`.
5. **Engines**: Chrome Web Speech (`listen()`, free, bursts 3-8 s late) or ElevenLabs Scribe v2 Realtime (`startScribe()`, ~150 ms, 16 kHz PCM over WebSocket, VAD commits). Chosen in Library > Speech engine; stored in `sps-engine` (never in the repo).
6. **Scoring** (`score()`): marks per token (s said, k skipped, - unreached), beat starts (in order, need two consecutive words), take end at the last heard word (+0.8 s), WPM, accuracy, fillers, pause cues honored.
7. **Report / History / Library**: per-beat table, diff, comfort-rewrite candidates (suggestions only; the script never changes by itself), history chart, script editor with beat boundaries and targets.

## Data model
- Script: `{id, title, target (s), paragraphs[], beats[{name, start (paragraph index), target (s)}]}`
- Take: `{id, scriptId, scriptTitle, date, mode, target, tracker, total (s, trimmed), pressed (s), trimmed (s), wpm, accuracy, fillers, fillerTotal, restarts, pauses{honored,total}, beats[{name,target,actual,words}], marks (string, one char per token), times[] (ms per token), spoken[[word, ms, tokenIndex|-1, insertAt]], snap (script copy), v1? (pre-rescore numbers)}`

## Token service
POST with header `x-studio-pass` from an allowed origin returns `{token}` (single use, 15 min,
session capped at 900 s). Secrets on the Worker: `ELEVENLABS_API_KEY` (a key scoped to Speech
to Text only), `STUDIO_PASS`. Var: `ALLOWED_ORIGINS`. Cost: about $0.22 per hour of audio.

## Toward a standalone tool
- Move storage to a real backend (Supabase or the Worker + D1/KV) so takes follow Jay across devices; keep Export.
- Store take audio (Worker + R2) instead of session-only blobs.
- Use Scribe word timestamps (`include_timestamps=true`) for exact beat and pause timing.
- Roadmap features: AI critic and Q&A drill, per-beat goal check, Jay's own voice read (ElevenLabs Starter), pocket cue cards, cold-open drill.
- Release rule: bump `studio.js?v=` and the header version on every push (GitHub Pages caches 10 min).
