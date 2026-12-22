"""Generate the Accent Trainer's native model recordings (ADR-017).

For every German, English and Spanish sentence in projects/accent-trainer/sentences.js this writes
  projects/accent-trainer/native/<lang>/<sentence id>.mp3
and projects/accent-trainer/native/<lang>.json with, per sentence id, the duration and the
start/end time (seconds) of each written word, taken from Piper's own phoneme durations.

Only voices whose data is public domain / CC0 and whose base model is CC0 are allowed
(Anthony's hard rule; licences checked 2026-12-22, see decisions.md ADR-017 and CREDITS.md).
French has no such voice and is skipped.

Run locally (nothing of Piper or the voices is shipped with the site):
  python -m venv scripts/accent-native/.venv
  scripts/accent-native/.venv/Scripts/python -m pip install -r scripts/accent-native/requirements.txt
  scripts/accent-native/.venv/Scripts/python scripts/accent-native/make_native.py [--only de|en|es] [--force]
Voices are downloaded to scripts/accent-native/.cache/ (gitignored).
"""
import argparse, difflib, json, os, re, shutil, subprocess, sys, urllib.request
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TOOL = os.path.join(ROOT, 'projects', 'accent-trainer')
CACHE = os.path.join(os.path.dirname(__file__), '.cache')
HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/'

# Fully free voices only: data CC0 / public domain, base model CC0 (rdh, nl_BE).
VOICES = {
    'de': ('de/de_DE/thorsten/medium/de_DE-thorsten-medium', 'Thorsten (Thorsten-Voice, CC0)'),
    'en': ('en/en_US/mike/medium/en_US-mike-medium', 'Mike (Nabu Casa / Open Home Foundation voice-datasets, CC0)'),
    'es': ('es/es_ES/davefx/medium/es_ES-davefx-medium', 'Davefx (Nabu Casa / Open Home Foundation voice-datasets "dave", CC0)'),
}

# Words the voice engine pronounces wrongly in context: {lang: {sentence: {word index: IPA}}}.
# Add an entry when the listening check finds a wrong pronunciation or stress, then re-run with --force.
OVERRIDES = {
    'en': {
        'Please record the meeting, and keep the record safe.': {1: 'ɹɪkˈɔːɹd'},
        'They will present a photograph at the conference.': {2: 'pɹɪzˈɛnt'},
    },
}

STRESS = set('ˈˌ')
SKIP = set(' ^$_.,!?;:¿¡"«»“”()-–—')


def sentences():
    """Read the sentence bank through Node, so ids are computed exactly as in the browser."""
    js = ("const vm=require('vm'),fs=require('fs');const c={window:{}};vm.createContext(c);"
          "vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),c);const D=c.window.AccentData;"
          "const o={};for(const l of ['fr','de','en','es'])o[l]=D.sentences(l).map(s=>({id:s.id,text:s.text}));"
          "process.stdout.write(JSON.stringify(o));")
    out = subprocess.run(['node', '-e', js, os.path.join(TOOL, 'sentences.js')], capture_output=True, check=True)
    return json.loads(out.stdout.decode('utf-8'))


def voice(lang):
    """Download the voice once and add its duration node as a second output, so Piper returns phoneme timings."""
    import onnx
    from piper_tts import PiperVoice
    path, _ = VOICES[lang]
    name = os.path.basename(path)
    os.makedirs(CACHE, exist_ok=True)
    patched = os.path.join(CACHE, name + '-al.onnx')
    if not os.path.exists(patched):
        for ext in ('.onnx', '.onnx.json'):
            dst = os.path.join(CACHE, name + ext)
            if not os.path.exists(dst):
                print('downloading', name + ext)
                urllib.request.urlretrieve(HF + path + ext, dst)
        m = onnx.load(os.path.join(CACHE, name + '.onnx'))
        if len(m.graph.output) == 1:
            if not any(n.output and n.output[0] == '/Ceil_output_0' for n in m.graph.node):
                sys.exit(f'{name}: no /Ceil duration node, cannot get word timings')
            m.graph.output.append(onnx.helper.make_tensor_value_info('/Ceil_output_0', onnx.TensorProto.FLOAT, None))
        onnx.save(m, patched)
        shutil.copy(os.path.join(CACHE, name + '.onnx.json'), patched + '.json')
    return PiperVoice.load(patched)


def display_words(text):
    """The words the page scores: whitespace-separated, keeping only those with a letter or digit (as score.js)."""
    return [w for w in text.split() if re.search(r'\w', w)]


def strip(ph):
    return ''.join(c for c in ph if c not in STRESS and c not in SKIP)


def synth(v, lang, text):
    words = display_words(text)
    ov = OVERRIDES.get(lang, {}).get(text, {})
    parts, wi = [], 0
    for w in text.split():
        if re.search(r'\w', w) and wi in ov:
            m = re.match(r'^(\W*)(.*?)(\W*)$', w)
            parts.append(f'{m.group(1)}[[ {ov[wi]} ]]{m.group(3)}')
        else:
            parts.append(w)
        if re.search(r'\w', w): wi += 1
    sr = v.config.sample_rate
    audio, chars, t = [], [], 0  # chars: (phoneme char, start sample, end sample)
    for ch in v.synthesize(' '.join(parts), include_alignments=True):
        audio.append(ch.audio_float_array)
        if not ch.phoneme_alignments:
            sys.exit('no phoneme alignments: the duration output patch did not work')
        for a in ch.phoneme_alignments:
            for c in strip(a.phoneme):
                chars.append((c, t, t + a.num_samples))
            t += a.num_samples
    x = np.concatenate(audio)
    # Reference phonemes per written word, to map the sentence's phoneme stream back to words
    # (espeak sometimes merges words, e.g. "in the" -> "ɪnðə").
    ref, owner = '', []
    for i, w in enumerate(words):
        ph = ov[i] if i in ov else ''.join(''.join(s) for s in v.phonemize(w))
        ph = strip(ph)
        ref += ph; owner += [i] * len(ph)
    got = ''.join(c for c, _, _ in chars)
    span = [[None, None] for _ in words]
    for a, b, n in difflib.SequenceMatcher(None, ref, got, autojunk=False).get_matching_blocks():
        for k in range(n):
            wi_, (_, s0, s1) = owner[a + k], chars[b + k]
            span[wi_][0] = s0 if span[wi_][0] is None else min(span[wi_][0], s0)
            span[wi_][1] = s1 if span[wi_][1] is None else max(span[wi_][1], s1)
    # Words with no matched phoneme: place them between their neighbours.
    for i in range(len(span)):
        if span[i][0] is None:
            prev_end = next((span[j][1] for j in range(i - 1, -1, -1) if span[j][1] is not None), 0)
            next_start = next((span[j][0] for j in range(i + 1, len(span)) if span[j][0] is not None), len(x))
            span[i] = [prev_end, max(prev_end, next_start)]
    # Keep words in order and non-overlapping.
    for i in range(1, len(span)):
        if span[i][0] < span[i - 1][1]: span[i][0] = span[i - 1][1]
        if span[i][1] < span[i][0]: span[i][1] = span[i][0]
    peak = np.max(np.abs(x)) or 1
    x = x / peak * 0.89  # -1 dBFS, no clipping
    return x, sr, [[round(s / sr, 3), round(e / sr, 3)] for s, e in span], ' '.join(got)


def main():
    import soundfile as sf
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', choices=list(VOICES))
    ap.add_argument('--force', action='store_true', help='regenerate existing recordings')
    args = ap.parse_args()
    bank = sentences()
    for lang in VOICES:
        if args.only and lang != args.only: continue
        v = voice(lang)
        outdir = os.path.join(TOOL, 'native', lang)
        os.makedirs(outdir, exist_ok=True)
        idx_path = os.path.join(TOOL, 'native', lang + '.json')
        old = json.load(open(idx_path, encoding='utf-8'))['items'] if os.path.exists(idx_path) else {}
        items, report = {}, []
        for s in bank[lang]:
            mp3 = os.path.join(outdir, s['id'] + '.mp3')
            if not args.force and s['id'] in old and os.path.exists(mp3):
                items[s['id']] = old[s['id']]; continue
            x, sr, words, ph = synth(v, lang, s['text'])
            sf.write(mp3, x, sr, format='MP3', subtype='MPEG_LAYER_III')
            items[s['id']] = {'d': round(len(x) / sr, 3), 'w': words}
            report.append(f"{s['id']}  {s['text']}\n          {ph}")
        # Drop recordings of sentences that no longer exist.
        for f in os.listdir(outdir):
            if f.endswith('.mp3') and f[:-4] not in items: os.remove(os.path.join(outdir, f))
        json.dump({'voice': VOICES[lang][1], 'items': items}, open(idx_path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(f'[{lang}] {len(items)} sentences, {len(report)} generated')
        for r in report: print('  ' + r)


if __name__ == '__main__':
    main()
