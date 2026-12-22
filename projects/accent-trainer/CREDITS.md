# Accent Trainer: voices and credits (ADR-017)

The native model recordings in `native/` (German, American English, Spanish) were generated offline with the Piper text-to-speech engine by `scripts/accent-native/make_native.py`. Only the generated audio is published; no voice model or software is distributed. Rule: only voices trained exclusively on public-domain / CC0 recordings, with a CC0 base model, are used.

| Language | Voice | Training data | Base model |
|---|---|---|---|
| German | Thorsten (medium) | Thorsten-Voice, Thorsten Müller, CC0 1.0, https://github.com/thorstenMueller/Thorsten-Voice | rdh (CC0) |
| English (US) | Mike (medium) | Nabu Casa / Open Home Foundation voice-datasets "mike", CC0 1.0, https://github.com/OHF-Voice/voice-datasets | rdh (CC0) |
| Spanish (Spain) | Davefx (medium) | Nabu Casa / Open Home Foundation voice-datasets "dave", CC0 1.0, https://github.com/OHF-Voice/voice-datasets | rdh (CC0) |

Base model "rdh": dutch-vl-tts dataset, CC0 1.0, https://github.com/r-dh/dutch-vl-tts

Voice models: https://huggingface.co/rhasspy/piper-voices, MIT License:

```
MIT License

Copyright (c) 2022 Michael Hansen

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

Tools used offline only (not distributed): Piper (https://github.com/OHF-Voice/piper1-gpl, GPL-3.0), eSpeak NG (https://github.com/espeak-ng/espeak-ng, GPL-3.0), libsndfile/LAME through the Python soundfile package for MP3 encoding.

French has no voice meeting the rule (checked 2026-12-22: Siwis and MLS CC BY 4.0, UPMC CC BY-SA 4.0, Tom AGPL-3.0, Gilles fine-tuned from the CC BY-NC-SA Ryan voice) and uses the device's built-in voice.
