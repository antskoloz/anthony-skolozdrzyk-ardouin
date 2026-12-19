# Piano Sight-Reading Trainer

Side project on anthonysko.com (not part of the business-tools grid): read 29 real public-domain pieces or random phrases at four levels on the treble (G) and bass (F) clef and play them on a piano; every note is checked through MIDI, the microphone or the on-screen 88-key keyboard.

- Live: https://anthonysko.com/projects/piano-reader/
- Behavior: `specs/free-tools.md` → "Side project"; decisions: `decisions.md` ADR-012, ADR-013, ADR-014 (both local-only docs, ADR-008).
- Static vanilla folder (no build): `index.html`, `tool.css`, `tool.js`, `pieces.js` (the piece library; notation explained at its top), `share.js`, `favicon.svg`, `clefs.woff2`.
- `clefs.woff2` is a two-glyph subset (𝄞 𝄢) of Noto Music, SIL Open Font License 1.1.
- Exceptions to the free-tool contract: on-device `localStorage` (`ct-set`, `ct-stats`, `ct-best`), microphone input analysed in the browser only, Instagram button in the share bar.
- Formerly at `https://antskoloz.github.io/piano-reader/`, which now redirects here.
