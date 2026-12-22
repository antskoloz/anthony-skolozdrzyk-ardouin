# Accent Trainer

Side project on anthonysko.com (not part of the business-tools grid): read sentences in French (Paris), German (Hochdeutsch), American English (General American) or Spanish (Spain) aloud; the browser's speech recognition writes down what it heard, and the page scores the reading 0–100, colours each word green or red and gives a tip for each red word.

- Live: https://anthonysko.com/projects/accent-trainer/
- Behavior: `specs/free-tools.md` → "Side project — Accent Trainer"; decision: `decisions.md` ADR-015 (both local-only docs, ADR-008).
- Static vanilla folder (no build): `index.html`, `tool.css`, `tool.js` (page), `score.js` (normalise, align, score: pure functions), `rules.js` (spelling-rule tips), `sentences.js` (the sentence bank; format explained at its top), `melody.js` (pitch, MFCC, DTW for the melody graph), `share.js`, `favicon.svg`.
- `native/`: computer-generated native recordings for de/en/es and per-word timings (ADR-017), made by `scripts/accent-native/make_native.py`; voices and licences in `CREDITS.md`. Regenerate after changing a de/en/es sentence.
- Tests: `node projects/accent-trainer/score.test.mjs` (scoring, rule examples, sentence-bank checks) and `node projects/accent-trainer/melody.test.mjs` (pitch, MFCC, DTW).
- Exceptions to the free-tool contract: on-device `localStorage` (`at-set`, `at-best`, `at-feat`), speech recognition by the browser (Chrome/Edge send audio to Google/Microsoft, Safari may send it to Apple; this site never receives it), Instagram button in the share bar.
