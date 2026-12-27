# Speaking Practice Studio (v1 prototype)

Voice-follow prompter, take recorder and take reports for rehearsing talks. First script: Jay Cappis's Leadr Pitch Day talk (3:00).

- Live: GitHub Pages (Chrome on desktop; allow the microphone).
- Static site, no build step. `index.html` + `studio.js` (all app logic; DESIGN NOTES at the top of `index.html`).
- Storage: browser localStorage on this deploy (scripts, takes, transcripts, metrics). Take audio is session-only.
- `hark-backend/`: the Hark Page backend used by the original prototype (reference only, not used here).
- Uses Chrome's Web Speech API (`webkitSpeechRecognition`) and MediaRecorder.

Roadmap: AI critic + Q&A drill, per-beat goal check, ElevenLabs read in Jay's voice, pocket card export, cold-open drill.
