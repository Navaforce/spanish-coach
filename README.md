# Spanish Coach

Spoken-Spanish conversation coach, installed to the iPhone Home Screen from Safari. Hosted on GitHub Pages.

- Requirements: `docs/REQUIREMENTS.md`
- Brief: `docs/BRIEF.md`
- Current build 0.10.0: conversation, Escenarios, Translate and Ask tabs (`index.html`), rating and profile engine (`profile.js`, tests in `tests-profile.js`), Gemini proxy Worker (`worker/`), device check (`check.html`).
- Run the engine tests: `bun tests-profile.js`.
- No API keys or personal data in this repo. Progress is stored on the phone only.

Public repo: never commit keys, tokens, audio or progress data.

Never delete the Home Screen app to refresh it: iOS erases its stored progress. Close and reopen it instead (progress is also backed up to the Worker).
