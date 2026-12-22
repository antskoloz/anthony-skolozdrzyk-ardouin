// Accent trainer (ADR-015, specs/free-tools.md "Side project — Accent Trainer").
// Shows a sentence, listens through the browser's speech recognition, scores it with score.js,
// explains red words with sentences.js tips and rules.js, and keeps progress on this device only.
(function () {
  'use strict';
  var S = window.AccentScore, R = window.AccentRules, D = window.AccentData;
  var $ = function (id) { return document.getElementById(id); };
  var LANGS = ['fr', 'de', 'en', 'es'];
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var synth = window.speechSynthesis;

  // ---- on-device storage (at-set, at-best, at-feat; never sent anywhere) ----
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory */ } }
  var set = load('at-set', {});
  var best = load('at-best', {});
  var feat = load('at-feat', {});
  if (LANGS.indexOf(set.lang) < 0) set.lang = guessLang();
  if (!set.feat) set.feat = 'all';

  function guessLang() {
    var l = (navigator.language || 'en').slice(0, 2).toLowerCase();
    // Practise a language other than your own by default: French speakers get English, others get French.
    return l === 'fr' ? 'en' : 'fr';
  }

  var cur = null;          // current sentence
  var seen = {};           // ids shown per pool, so a sentence does not repeat until the pool is used up
  var listening = false, rec = null;
  var tried = 0;

  function L() { return D[set.lang]; }
  function track(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params); }

  // ---- voices (built-in text-to-speech for the exact reference locale) ----
  var voice = null;
  function pickVoice() {
    if (!synth) return;
    var want = L().locale.toLowerCase();
    var vs = synth.getVoices().filter(function (v) { return (v.lang || '').replace('_', '-').toLowerCase() === want; });
    // Prefer a local voice; Google/Microsoft "online" voices are fine too.
    vs.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
    voice = vs[0] || null;
    refreshSayUI();
  }

  // ---- native recordings (ADR-017): computer-generated native voice for de, en, es; browser voice otherwise ----
  var M = window.AccentMelody;
  var nat = { idx: {}, audio: null, timer: null, cache: {} };
  function loadNativeIndex(lang) {
    if (nat.idx[lang] !== undefined) return Promise.resolve(nat.idx[lang]);
    nat.idx[lang] = null;
    return fetch('native/' + lang + '.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (j) { nat.idx[lang] = j; return j; });
  }
  // nat is set up after the first pickVoice() call, hence the guard
  function nativeItem() { var j = nat && nat.idx[set.lang]; return j && cur && j.items[cur.id] || null; }
  function nativeUrl() { return 'native/' + set.lang + '/' + cur.id + '.mp3'; }
  function canSay() { return !!nativeItem() || !!voice; }
  function refreshSayUI() {
    var ok = canSay();
    $('listenRow').hidden = !ok;
    $('natBtn').hidden = !ok; $('cmpBtn').hidden = !ok;
    $('tapHint').textContent = ok ? 'Tap a word to hear it. Underlined words carry this sentence\u2019s accent point.' : 'Underlined words carry this sentence\u2019s accent point. (No ' + L().label + ' voice on this device, so Listen is hidden.)';
  }
  function stopNative() { clearTimeout(nat.timer); if (nat.audio) { nat.audio.onended = null; nat.audio.pause(); } }
  function playNative(rate, from, to, onend) {
    if (listening || media.rec) return;
    if (synth) synth.cancel();
    stopPlayback(); stopNative();
    var a = nat.audio && nat.audio.dataset.src === nativeUrl() ? nat.audio : null;
    if (!a) { a = new Audio(nativeUrl()); a.dataset.src = nativeUrl(); a.preload = 'auto'; nat.audio = a; }
    a.playbackRate = rate || 1;
    if ('preservesPitch' in a) a.preservesPitch = true;
    try { a.currentTime = from || 0; } catch (e) { /* not loaded yet: starts at 0 */ }
    var done = function () { clearTimeout(nat.timer); a.onended = null; if (onend) onend(); };
    a.onended = done;
    if (to) nat.timer = setTimeout(function () { a.pause(); done(); }, Math.max(50, (to - (from || 0)) / (rate || 1) * 1000));
    a.play().catch(function () { /* the recording failed: fall back to the browser voice */ var it = nativeItem(); if (it && voice) speak(cur.text, rate, onend); });
  }
  // Whole sentence, or one word (index among the scored words): native recording first, browser voice otherwise.
  function sayAll(rate, onend) { if (nativeItem()) playNative(rate, 0, 0, onend); else speak(cur.text, rate === 1 ? 0.95 : 0.7, onend); }
  function sayWord(i, text) {
    var it = nativeItem();
    if (it && it.w[i]) playNative(0.85, Math.max(0, it.w[i][0] - 0.03), it.w[i][1] + 0.06);
    else speak(text, 0.8);
  }

  // ---- melody graph (ADR-017) ----
  var mel = { id: null, native: null, you: null, ok: null };
  function decode(buf) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.reject(new Error('no audio'));
    var ac = new AC();
    return new Promise(function (res, rej) { var p = ac.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); })
      .then(function (a) { if (ac.close) ac.close(); return { data: a.getChannelData(0), sr: a.sampleRate }; }, function (e) { if (ac.close) ac.close(); throw e; });
  }
  function nativeAnalysis() {
    var id = cur.id, lang = set.lang;
    if (nat.cache[id]) return Promise.resolve(nat.cache[id]);
    return fetch(nativeUrl()).then(function (r) { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then(decode).then(function (a) {
      var c = M.nativeAnalysis(a.data, a.sr); c.lang = lang; nat.cache[id] = c; return c;
    });
  }
  function showMelody() {
    var box = $('melody');
    mel = { id: cur.id, native: null, you: null, ok: null };
    loadNativeIndex(set.lang).then(function () {
      refreshSayUI();
      var it = nativeItem();
      if (!it) {
        box.hidden = set.lang !== 'fr';
        $('melSvg').innerHTML = ''; $('melWords').innerHTML = '';
        $('melNote').textContent = set.lang === 'fr' ? 'No melody graph for French yet: there is no fully free French voice to use as the native model.' : '';
        box.classList.add('empty');
        return;
      }
      box.hidden = false; box.classList.remove('empty');
      $('melNote').textContent = 'Loading the native melody\u2026';
      var id = cur.id;
      nativeAnalysis().then(function (c) {
        if (!cur || cur.id !== id) return;
        mel.native = c.semis;
        $('melNote').textContent = 'Green: the native melody (pitch going up and down). Read the sentence to see yours in red, word by word.';
        drawMelody();
      }).catch(function () { if (cur && cur.id === id) { box.hidden = true; } });
    });
  }
  function drawMelody() {
    var it = nativeItem(), svg = $('melSvg'), row = $('melWords');
    if (!it || !mel.native) return;
    var n = mel.native.length, W = 1000, H = 200, pad = 10;
    var X = function (f) { return (f / Math.max(1, n - 1)) * W; };
    var Y = function (s) { var c = Math.max(-8, Math.min(8, s)); return pad + (H - 2 * pad) * (1 - (c + 8) / 16); };
    var html = '';
    it.w.forEach(function (p, i) {
      var x0 = X(p[0] / M.HOP), x1 = X(p[1] / M.HOP);
      if (i % 2 === 0) html += '<rect class="band" x="' + x0.toFixed(1) + '" y="0" width="' + Math.max(1, x1 - x0).toFixed(1) + '" height="' + H + '"/>';
    });
    html += '<line class="mid" x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>';
    var path = function (c, cls) {
      var d = '', on = false;
      for (var f = 0; f < c.length && f < n; f++) {
        if (Number.isNaN(c[f])) { on = false; continue; }
        d += (on ? 'L' : 'M') + X(f).toFixed(1) + ' ' + Y(c[f]).toFixed(1); on = true;
      }
      return d ? '<path class="' + cls + '" d="' + d + '"/>' : '';
    };
    html += path(mel.native, 'cn');
    if (mel.you) html += path(mel.you, 'cy');
    svg.innerHTML = html;
    var words = cur.text.split(/\s+/).filter(function (w) { return S.wordTokens(w, set.lang).length; });
    row.innerHTML = '';
    it.w.forEach(function (p, i) {
      var sp = document.createElement('span');
      var l = X(p[0] / M.HOP) / W * 100, r = X(p[1] / M.HOP) / W * 100;
      sp.style.left = l + '%'; sp.style.width = Math.max(2, r - l) + '%';
      sp.textContent = speakable(words[i] || '');
      sp.title = sp.textContent;
      if (mel.ok) sp.className = mel.ok[i] ? 'ok' : 'no';
      row.appendChild(sp);
    });
    $('melKeyYou').hidden = !mel.you;
  }
  function melodyFromTake(data, sr) {
    var id = cur.id;
    if (!nativeItem()) return;
    nativeAnalysis().then(function (c) {
      if (!cur || cur.id !== id) return;
      var r = M.compare(null, 0, data, sr, c);
      mel.native = r.native; mel.you = r.you;
      $('melNote').textContent = 'Green: native. Red: you, lined up word by word. Look where the green line rises or peaks: that is the stress. Words are coloured by your score.';
      drawMelody();
    }).catch(function () { /* no native recording: no graph */ });
  }
  if (synth) { pickVoice(); synth.addEventListener ? synth.addEventListener('voiceschanged', pickVoice) : (synth.onvoiceschanged = pickVoice); }

  function speak(text, rate, onend) {
    if (!synth || !voice || listening || media.rec) return;
    synth.cancel();
    stopPlayback(); stopNative();
    var u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = rate || 0.95;
    if (onend) { var done = false; u.onend = u.onerror = function () { if (!done) { done = true; onend(); } }; }
    synth.speak(u);
  }

  // ---- hear yourself (ADR-016): the reading is recorded in page memory only, never saved or sent ----
  var canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  var media = { stream: null, rec: null, chunks: [], url: null, peaks: null, audio: null, timer: null, gen: 0 };

  function startRecording() {
    if (!canRecord || media.rec) return Promise.resolve(false);
    var gen = media.gen;
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      if (gen !== media.gen || media.rec) { stream.getTracks().forEach(function (t) { t.stop(); }); return false; } // moved on meanwhile
      media.stream = stream; media.chunks = [];
      var r = new MediaRecorder(stream);
      r.ondataavailable = function (e) { if (e.data && e.data.size) media.chunks.push(e.data); };
      r.start();
      media.rec = r;
      return true;
    }).catch(function () { return false; });
  }

  function stopRecording() {
    clearTimeout(media.timer);
    var r = media.rec;
    if (!r) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var finish = function () {
        if (media.stream) media.stream.getTracks().forEach(function (t) { t.stop(); });
        media.stream = null; media.rec = null;
        resolve(media.chunks.length ? new Blob(media.chunks, { type: r.mimeType || 'audio/webm' }) : null);
      };
      r.onstop = finish;
      try { if (r.state !== 'inactive') r.stop(); else finish(); } catch (e) { finish(); }
    });
  }

  // Peak level and ~120 bar heights of the take; a peak under 1 % of full scale means the microphone was not really recorded.
  function analyse(blob) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !blob.arrayBuffer) return Promise.resolve({ peak: 1, peaks: null });
    var ac = new AC();
    return blob.arrayBuffer().then(function (buf) {
      return new Promise(function (res, rej) { var p = ac.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
    }).then(function (audio) {
      var data = audio.getChannelData(0), n = 120, step = Math.max(1, Math.floor(data.length / n)), peaks = [], peak = 0;
      for (var i = 0; i < n; i++) {
        var m = 0;
        for (var j = i * step; j < Math.min(data.length, (i + 1) * step); j++) { var v = Math.abs(data[j]); if (v > m) m = v; }
        peaks.push(m); if (m > peak) peak = m;
      }
      return { peak: peak, peaks: peaks, data: audio.getChannelData(0), sr: audio.sampleRate };
    }).catch(function () { return { peak: 1, peaks: null }; }).then(function (r) { if (ac.close) ac.close(); return r; });
  }

  function clearRecording() {
    media.gen++; // takes still being analysed belong to an older sentence or reading and are dropped
    stopPlayback();
    if (media.rec) { media.rec.onstop = null; try { media.rec.stop(); } catch (e) { /* already stopped */ } if (media.stream) media.stream.getTracks().forEach(function (t) { t.stop(); }); media.rec = null; media.stream = null; }
    clearTimeout(media.timer);
    if (media.url) URL.revokeObjectURL(media.url);
    media.url = null; media.peaks = null;
    $('youBtn').disabled = true; $('cmpBtn').disabled = true;
    $('wave').hidden = true;
    $('recBtn').textContent = '\ud83c\udf99 Record myself';
    $('recBtn').setAttribute('aria-pressed', 'false');
  }

  function stopPlayback() { if (media.audio) { media.audio.pause(); media.audio = null; } }
  function playYou() {
    if (!media.url) return;
    stopPlayback(); stopNative();
    if (synth) synth.cancel();
    media.audio = new Audio(media.url);
    media.audio.play().catch(function () { /* playback blocked: the visitor can tap again */ });
  }

  function switchToSeparate() {
    set.rec = 'separate'; save('at-set', set);
    renderCompare();
    note('On this device the microphone can\u2019t record while it recognises speech. Tap \u201cRecord myself\u201d and read the sentence again to hear yourself (this take is not scored).');
  }
  function note(t) { $('recNote').textContent = t || ''; }

  // A finished take: keep it for playback, or detect that this device records silence while recognising.
  function handleTake(blob, scored) {
    var gen = media.gen;
    if (!blob) { if (scored) switchToSeparate(); return; }
    analyse(blob).then(function (a) {
      if (gen !== media.gen) return;
      if (a.peak < 0.01) {
        if (scored) switchToSeparate();
        else note('The recording was silent. Check that the microphone is allowed and not used by another app.');
        return;
      }
      if (media.url) URL.revokeObjectURL(media.url);
      media.url = URL.createObjectURL(blob); media.peaks = a.peaks;
      $('youBtn').disabled = false; $('cmpBtn').disabled = !canSay();
      drawWave();
      if (a.data) melodyFromTake(a.data, a.sr);
      note(canSay() ? 'Press Compare: the native voice, then you. Listen for the red words.' : 'Press You to hear yourself.');
    });
  }

  function drawWave() {
    var c = $('wave'), p = media.peaks;
    if (!p) { c.hidden = true; return; }
    c.hidden = false;
    var dpr = window.devicePixelRatio || 1, w = c.clientWidth || 300, h = 56;
    c.width = w * dpr; c.height = h * dpr;
    var g = c.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, w, h);
    var max = Math.max.apply(null, p) || 1, bw = w / p.length;
    g.fillStyle = getComputedStyle(c).color;
    p.forEach(function (v, i) { var bh = Math.max(2, (v / max) * (h - 4)); g.fillRect(i * bw + bw * 0.15, (h - bh) / 2, bw * 0.7, bh); });
  }

  function renderCompare() {
    var sep = set.rec === 'separate' && canRecord;
    $('recBtn').hidden = !sep;
    $('natBtn').hidden = !canSay();
    $('cmpBtn').hidden = !canSay();
    if (!canRecord) note('This browser can\u2019t record the microphone' + (canSay() ? ', but you can still listen to the native voice.' : '.'));
  }

  function toggleSeparateRecording() {
    var b = $('recBtn');
    if (media.rec) { stopRecording().then(function (blob) { b.textContent = '\ud83c\udf99 Record myself'; b.setAttribute('aria-pressed', 'false'); handleTake(blob, false); }); return; }
    if (synth) synth.cancel();
    stopPlayback();
    startRecording().then(function (ok) {
      if (!ok) { note('The microphone could not be opened for recording.'); return; }
      b.textContent = '\u25a0 Stop recording'; b.setAttribute('aria-pressed', 'true');
      note('Recording\u2026 read the sentence, then tap Stop.');
      media.timer = setTimeout(function () { if (media.rec) toggleSeparateRecording(); }, 15000);
    });
  }

  // ---- controls ----
  function renderControls() {
    document.querySelectorAll('#langs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === set.lang)); });
    var sel = $('featSel');
    sel.innerHTML = '';
    var opt = document.createElement('option'); opt.value = 'all'; opt.textContent = 'All accent points'; sel.appendChild(opt);
    Object.keys(L().features).forEach(function (k) {
      var o = document.createElement('option'); o.value = k; o.textContent = L().features[k].name; sel.appendChild(o);
    });
    if (set.feat !== 'all' && !L().features[set.feat]) set.feat = 'all';
    sel.value = set.feat;
    $('accentName').textContent = L().accent;
    $('menuSum').textContent = L().name + ' \u00b7 ' + (set.feat === 'all' ? 'All accent points' : L().features[set.feat].name);
  }

  function pool() {
    var all = D.sentences(set.lang);
    return set.feat === 'all' ? all : all.filter(function (s) { return s.features.indexOf(set.feat) >= 0; });
  }

  function nextSentence() {
    var p = pool(), key = set.lang + ':' + set.feat;
    var used = seen[key] || (seen[key] = {});
    var fresh = p.filter(function (s) { return !used[s.id] && (!cur || s.id !== cur.id); });
    if (!fresh.length) { seen[key] = used = {}; fresh = p.filter(function (s) { return !cur || s.id !== cur.id; }); if (!fresh.length) fresh = p; }
    cur = fresh[Math.floor(Math.random() * fresh.length)];
    used[cur.id] = true;
    showSentence();
  }

  function showSentence() {
    var Lg = L();
    $('drill').innerHTML = 'Drills: ' + cur.features.map(function (f) { return '<b>' + esc(Lg.features[f].name) + '</b>'; }).join(' \u00b7 ');
    var box = $('sentence');
    box.innerHTML = '';
    box.lang = Lg.locale;
    var wi = 0;
    cur.text.split(/\s+/).forEach(function (w, i) {
      if (i) box.appendChild(document.createTextNode(' '));
      var sp = document.createElement('span');
      sp.className = 'w' + (isFocusWord(w) ? ' f' : '');
      sp.textContent = w;
      sp.tabIndex = 0;
      sp.setAttribute('role', 'button');
      sp.dataset.word = w;
      if (S.wordTokens(w, set.lang).length) sp.dataset.idx = wi++;
      box.appendChild(sp);
    });
    showMelody();
    $('result').hidden = true;
    $('againBtn').hidden = true;
    clearRecording();
    note('');
    $('live').textContent = '';
    $('live').className = '';
    $('best').textContent = best[cur.id] != null ? best[cur.id] : '\u2013';
  }

  function focusOf(word) {
    for (var i = 0; i < cur.focus.length; i++) if (S.isFocus(word, cur.focus[i].word, set.lang)) return cur.focus[i];
    return null;
  }
  function isFocusWord(w) { return !!focusOf(w); }
  function speakable(w) { return w.replace(/^[¿¡"«“(]+|[.,;:!?"»”)]+$/g, ''); }

  // ---- recognition ----
  function setListening(on) {
    listening = on;
    $('micBtn').setAttribute('aria-pressed', String(on));
    $('micTxt').textContent = on ? 'Listening\u2026 tap to stop' : 'Tap, then read the sentence aloud';
  }

  function startListening() {
    if (!Rec || listening) return;
    if (synth) synth.cancel();
    clearRecording();
    var finals = null, interim = '', failed = false;
    // Record the same reading for playback (ADR-016), unless this device can't do both at once.
    var withRec = canRecord && set.rec !== 'separate';
    var recP = withRec ? startRecording() : Promise.resolve(false);
    var gen = media.gen;
    rec = new Rec();
    rec.lang = L().locale;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    rec.onresult = function (e) {
      var text = '', done = true;
      for (var i = 0; i < e.results.length; i++) { text += (i ? ' ' : '') + e.results[i][0].transcript; if (!e.results[i].isFinal) done = false; }
      interim = text;
      $('live').className = '';
      $('live').textContent = text ? 'Heard: \u201c' + text + '\u201d' : '';
      if (done) {
        // One alternative per guess, joining the guesses of each result segment.
        var n = 0, alts = [];
        for (var k = 0; k < e.results.length; k++) n = Math.max(n, e.results[k].length);
        for (var a = 0; a < n; a++) {
          var parts = [];
          for (var j = 0; j < e.results.length; j++) parts.push(e.results[j][Math.min(a, e.results[j].length - 1)].transcript);
          alts.push(parts.join(' '));
        }
        finals = alts;
      }
    };
    rec.onerror = function (e) {
      failed = true;
      var msg = {
        'not-allowed': 'Microphone access was refused. Allow the microphone for this site in your browser settings, then try again.',
        'service-not-allowed': 'Speech recognition is turned off in this browser. On iPhone, turn on Siri / Dictation in Settings.',
        'no-speech': 'No speech heard. Tap the microphone and read the sentence aloud.',
        'audio-capture': 'No microphone found.',
        'network': 'Speech recognition needs an internet connection in this browser.',
        'language-not-supported': 'This browser cannot recognise ' + L().label + '.'
      }[e.error];
      if (e.error === 'aborted') return;
      if (e.error === 'audio-capture' && withRec) {
        // The recording took the microphone away from the recogniser: record separately on this device from now on.
        set.rec = 'separate'; save('at-set', set);
        msg = 'This device can\u2019t record and recognise at the same time. Tap the microphone again; after the score you can record yourself separately.';
      }
      $('live').className = 'err';
      $('live').textContent = msg || ('Speech recognition stopped (' + e.error + '). Try again.');
    };
    rec.onend = function () {
      setListening(false);
      rec = null;
      if (!finals && interim) finals = [interim]; // Safari sometimes ends without a final result
      if (finals) {
        showResult(finals);
        if (withRec) recP.then(function (ok) {
          if (gen !== media.gen) return;
          if (!ok) { switchToSeparate(); return; } // the microphone was busy: record separately on this device
          stopRecording().then(function (blob) { handleTake(blob, true); });
        });
      } else {
        recP.then(function () { clearRecording(); });
        if (!failed) { $('live').className = 'err'; $('live').textContent = 'Nothing was heard. Tap the microphone and read the sentence aloud.'; }
      }
    };
    try { rec.start(); setListening(true); track('at_start', { language: set.lang }); }
    catch (err) { recP.then(function () { clearRecording(); }); setListening(false); $('live').className = 'err'; $('live').textContent = 'Could not start the microphone: ' + (err && err.name || err); }
  }

  function stopListening() { if (rec) rec.stop(); }

  // ---- result ----
  function showResult(alts) {
    var r = S.assess(cur.text, alts, set.lang, cur.focus.map(function (f) { return f.word; }));
    var band = S.band(r.score);
    tried++;
    $('tried').textContent = tried;

    // colour the words
    var spans = $('sentence').querySelectorAll('.w');
    var idx = 0;
    spans.forEach(function (sp) {
      if (!S.wordTokens(sp.dataset.word, set.lang).length) return;
      var w = r.words[idx++];
      sp.classList.remove('ok', 'no');
      if (w) sp.classList.add(w.ok ? 'ok' : 'no');
    });

    mel.ok = r.words.map(function (w) { return w.ok; });
    drawMelody();
    var sc = $('score');
    sc.textContent = r.score;
    sc.className = 'score-big ' + band.id;
    $('bandTxt').textContent = band.label;
    $('live').className = '';
    $('live').textContent = 'Heard: \u201c' + (alts[r.alt] || '') + '\u201d';

    // tips for red words, focus words first
    var red = r.words.filter(function (w) { return !w.ok; });
    red.sort(function (a, b) { return (b.focus ? 1 : 0) - (a.focus ? 1 : 0); });
    var tips = $('tips');
    tips.innerHTML = '';
    var shown = red.slice(0, 6);
    shown.forEach(function (w) { tips.appendChild(tipCard(w)); });
    if (red.length > shown.length) {
      var more = document.createElement('div'); more.className = 'tip more';
      more.textContent = 'And ' + (red.length - shown.length) + ' more red word' + (red.length - shown.length > 1 ? 's' : '') + '. Fix these first, then try again.';
      tips.appendChild(more);
    }
    $('result').hidden = false;
    $('againBtn').hidden = false;
    renderCompare();

    // progress
    if (best[cur.id] == null || r.score > best[cur.id]) { best[cur.id] = r.score; save('at-best', best); }
    $('best').textContent = best[cur.id];
    r.words.forEach(function (w) {
      if (!w.focus) return;
      var f = focusOf(w.text);
      if (!f) return;
      var k = set.lang + ':' + f.feat;
      var st = feat[k] || (feat[k] = { n: 0, ok: 0 });
      st.n++; if (w.ok) st.ok++;
    });
    save('at-feat', feat);
    track('at_score', { language: set.lang, feature: cur.features[0], score_band: band.id, value: r.score });
  }

  function tipCard(w) {
    var f = focusOf(w.text), Lg = L();
    var issue, how, ipa = '';
    if (f) { issue = Lg.features[f.feat].name; how = f.note || Lg.features[f.feat].tip; ipa = f.ipa; }
    else {
      var rule = R.match(w.text, set.lang);
      if (rule) { issue = rule.issue; how = rule.tip; }
      else { issue = 'Say it slowly'; how = 'Listen to the word, repeat it slowly syllable by syllable, then at normal speed inside the sentence.'; }
    }
    var card = document.createElement('div');
    card.className = 'tip';
    var word = speakable(w.text);
    card.innerHTML = '<h3><span lang="' + Lg.locale + '">' + esc(word) + '</span>' + (ipa ? ' <span class="ipa">' + esc(ipa) + '</span>' : '') +
      (canSay() ? ' <button type="button" class="tb lt" data-say="' + esc(word) + '" data-idx="' + w.idx + '" aria-label="Hear ' + esc(word) + '">\u25b6 Hear it</button>' : '') + '</h3>' +
      '<p class="heard">' + (w.heard ? 'We heard: \u201c' + esc(w.heard) + '\u201d' : 'Not heard') + '</p>' +
      '<p class="issue">' + esc(issue) + '</p><p class="how">' + esc(how) + '</p>';
    return card;
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---- progress dialog ----
  function featPct(k) { var st = feat[set.lang + ':' + k]; return st && st.n ? st.ok / st.n : null; }

  function weakest() {
    var list = Object.keys(L().features).filter(function (k) { var st = feat[set.lang + ':' + k]; return st && st.n >= 3; });
    list.sort(function (a, b) { return featPct(a) - featPct(b); });
    return list[0] || null;
  }

  function showProgress() {
    var Lg = L();
    $('progLang').textContent = Lg.label + ' \u2014 reference: ' + Lg.accent;
    var box = $('progList');
    box.innerHTML = '';
    Object.keys(Lg.features).forEach(function (k) {
      var st = feat[set.lang + ':' + k], pct = featPct(k);
      var row = document.createElement('div'); row.className = 'prog';
      row.innerHTML = '<div class="prog-top">' + esc(Lg.features[k].name) + '<span>' + (pct == null ? 'not tried yet' : Math.round(pct * 100) + '% \u00b7 ' + st.n + ' words') + '</span></div>' +
        '<div class="bar"><i style="width:' + (pct == null ? 0 : Math.round(pct * 100)) + '%"></i></div>';
      box.appendChild(row);
    });
    $('progDlg').showModal();
  }

  // ---- events ----
  $('langs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-lang]');
    if (!b || b.dataset.lang === set.lang) return;
    stopListening();
    set.lang = b.dataset.lang; set.feat = 'all'; save('at-set', set);
    renderControls(); pickVoice(); cur = null; nextSentence(); closeMenu();
  });
  $('featSel').addEventListener('change', function () {
    set.feat = this.value; save('at-set', set);
    renderControls(); cur = null; nextSentence(); closeMenu();
  });
  $('weakBtn').addEventListener('click', function () {
    var k = weakest();
    closeMenu();
    if (!k) { $('live').className = 'err'; $('live').textContent = 'Read a few sentences first: your weakest accent point shows after 3 tries.'; return; }
    set.feat = k; save('at-set', set);
    renderControls(); cur = null; nextSentence();
    $('live').className = ''; $('live').textContent = 'Practising your weakest point: ' + L().features[k].name + '.';
  });
  $('progBtn').addEventListener('click', function () { closeMenu(); showProgress(); });
  $('progClose').addEventListener('click', function () { $('progDlg').close(); });
  $('resetBtn').addEventListener('click', function () {
    best = {}; feat = {}; save('at-best', best); save('at-feat', feat);
    delete set.rec; save('at-set', set); // also retry recording during the scored reading
    $('best').textContent = '\u2013'; showProgress();
  });
  $('shareBtn').addEventListener('click', function () { closeMenu(); $('shareDlg').showModal(); });
  $('shClose').addEventListener('click', function () { $('shareDlg').close(); });

  $('micBtn').addEventListener('click', function () { if (listening) stopListening(); else startListening(); });
  $('nextBtn').addEventListener('click', function () { stopListening(); nextSentence(); });
  $('againBtn').addEventListener('click', function () { showSentence(); startListening(); });
  $('listenBtn').addEventListener('click', function () { sayAll(1); });
  $('slowBtn').addEventListener('click', function () { sayAll(0.75); });
  $('sentence').addEventListener('click', function (e) { var w = e.target.closest('.w'); if (w) sayWord(+w.dataset.idx, speakable(w.dataset.word)); });
  $('sentence').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('w')) { e.preventDefault(); sayWord(+e.target.dataset.idx, speakable(e.target.dataset.word)); } });
  $('natBtn').addEventListener('click', function () { sayAll(1); });
  $('youBtn').addEventListener('click', playYou);
  $('cmpBtn').addEventListener('click', function () { sayAll(1, function () { setTimeout(playYou, 350); }); });
  $('recBtn').addEventListener('click', toggleSeparateRecording);
  window.addEventListener('resize', function () { if (media.peaks) drawWave(); });
  $('tips').addEventListener('click', function (e) { var b = e.target.closest('[data-say]'); if (b) sayWord(+b.dataset.idx, b.dataset.say); });

  var head = $('head');
  function closeMenu() { head.classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', 'false'); }
  $('menuBtn').addEventListener('click', function () {
    var open = head.classList.toggle('open');
    this.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopListening(); if (synth) synth.cancel(); stopPlayback(); if (media.rec && !listening) toggleSeparateRecording(); } });

  // ---- start ----
  $('year').textContent = new Date().getFullYear();
  if (!Rec) { $('micBtn').disabled = true; $('unsupported').hidden = false; }
  renderControls();
  pickVoice();
  nextSentence();
})();
