# Speaking Practice Studio (v1 prototype)

Voice-follow prompter, take recorder and take reports for rehearsing talks. First script: Jay Cappis's Leadr Pitch Day talk (3:00).

- Live: GitHub Pages (Chrome on desktop; allow the microphone).
- Static site, no build step. `index.html` + `studio.js` (all app logic; DESIGN NOTES at the top of `index.html`).
- Storage: browser localStorage on this deploy (scripts, takes, transcripts, metrics). Take audio is session-only.
- `hark-backend/`: the Hark Page backend used by the original prototype (reference only, not used here).
- Uses Chrome's Web Speech API (`webkitSpeechRecognition`) and MediaRecorder.

Roadmap: AI critic + Q&A drill, per-beat goal check, ElevenLabs read in Jay's voice, pocket card export, cold-open drill.

## Changelog
- v2.2 (Dec 28, 2026): real-time lead (cursor walks ahead at your pace between ElevenLabs updates, max 3 words, only while voice is heard); reports use ElevenLabs exact word timestamps.
- v2.1 (Dec 28, 2026): ElevenLabs Scribe v2 Realtime engine (default) via Cloudflare Worker token service https://sps-token.jay-cappis.workers.dev/; Chrome engine kept as fallback; Library > Speech engine settings; see ARCHITECTURE.md.
- v1.4 (Dec 28, 2026): wait up to 8 s for Chrome to finalize the last phrase after stop (closing lines were being dropped).
- v1.3 (Dec 28, 2026): takes end at the last heard word (+0.8 s) instead of the Esc press; auto-stop 4 s after the final words; report shows trimmed silence. Re-score applies it to old takes.
- v1.2 (Dec 28, 2026): "3:00"-style times read as words, name aliases (Cappis), 3-letter near-misses (led/let), word times kept in order.
- v1.1 (Dec 28, 2026): follow tracker rewrite. v1 jumped ahead on any single misheard word and struck out everything it skipped, which also moved the beat clock into the wrong beat. Far jumps now need a confirming next word; confirmed backward jumps count as restarts and un-strike; beat starts stay in order. Old takes can be re-scored from History. Added Export/Import of takes (JSON). `tests/align-sim.js` checks the tracker on simulated noisy reads.
