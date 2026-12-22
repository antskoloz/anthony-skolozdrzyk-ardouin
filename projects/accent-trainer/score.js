// Accent Trainer scoring (ADR-015, specs/free-tools.md "Side project — Accent Trainer").
// Pure functions: compare the sentence with what the browser's speech recogniser heard.
// A word is green when the recogniser wrote it; the score is the share of words recognised,
// focus words (those carrying the sentence's accent feature) counting double.
(function (root) {
  'use strict';

  // Digits the recogniser may write instead of number words.
  var NUM = {
    fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'],
    de: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'],
    en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'],
    es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte']
  };
  // Words that sound the same and differ only by a written accent: the recogniser may pick either.
  var SAME = {
    fr: { 'à': 'a', 'où': 'ou', 'là': 'la' },
    es: { 'sí': 'si', 'él': 'el', 'tú': 'tu', 'más': 'mas', 'sé': 'se', 'dé': 'de', 'mí': 'mi', 'té': 'te', 'aún': 'aun', 'sólo': 'solo' },
    de: {},
    en: { 'okay': 'ok' }
  };
  var GERMAN_ONE = { de: 'ein' }; // "1 Hund" is read "ein Hund"; also accept "eins"

  // One spoken token, as compared: lower case, NFC, German ß → ss, accent-only homophones folded.
  function key(token, lang) {
    var k = String(token).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (lang === 'de') k = k.replace(/ß/g, 'ss');
    var same = SAME[lang] || {};
    if (Object.prototype.hasOwnProperty.call(same, k)) k = same[k];
    if (lang === 'de' && k === GERMAN_ONE.de) k = 'eins';
    return k;
  }

  // Split a written word into the tokens a recogniser may produce: apostrophes and hyphens separate.
  function wordTokens(word, lang) {
    var out = [];
    String(word).normalize('NFC').replace(/[’‘ʼ`´]/g, "'").split(/['\-–]/).forEach(function (part) {
      var k = key(part, lang);
      if (!k) return;
      if (/^\d+$/.test(k) && NUM[lang] && NUM[lang][+k]) {
        NUM[lang][+k].split('-').forEach(function (p) { out.push(key(p, lang)); });
      } else out.push(k);
    });
    return out;
  }

  function keyTokens(text, lang) {
    var out = [];
    String(text || '').split(/\s+/).forEach(function (w) { out.push.apply(out, wordTokens(w, lang)); });
    return out;
  }

  // Word-level edit distance; returns, for each target token, the heard token aligned to it
  // ({ ok: true } for an exact match, { ok: false, heard: 'x' } for a substitution, { ok: false, heard: '' } if missing).
  // Extra heard words cost nothing, so hesitations ("euh", repeats) are not penalised.
  function align(target, heard) {
    var n = target.length, m = heard.length, i, j;
    var d = [];
    for (i = 0; i <= n; i++) { d.push(new Array(m + 1)); d[i][0] = i; }
    for (j = 0; j <= m; j++) d[0][j] = 0;
    for (i = 1; i <= n; i++) {
      for (j = 1; j <= m; j++) {
        var sub = d[i - 1][j - 1] + (target[i - 1] === heard[j - 1] ? 0 : 1);
        d[i][j] = Math.min(sub, d[i - 1][j] + 1, d[i][j - 1]);
      }
    }
    var res = new Array(n);
    i = n; j = m;
    while (i > 0) {
      if (j > 0 && target[i - 1] === heard[j - 1] && d[i][j] === d[i - 1][j - 1]) { res[i - 1] = { ok: true, heard: heard[j - 1] }; i--; j--; }
      else if (j > 0 && d[i][j] === d[i - 1][j - 1] + 1) { res[i - 1] = { ok: false, heard: heard[j - 1] }; i--; j--; }
      else if (j > 0 && d[i][j] === d[i][j - 1]) { j--; }
      else { res[i - 1] = { ok: false, heard: '' }; i--; }
    }
    return res;
  }

  // True when the written word carries the focus word: same tokens, or the focus is one part of it (l'université).
  function isFocus(word, focusWord, lang) {
    var w = wordTokens(word, lang).join(' '), f = wordTokens(focusWord, lang).join(' ');
    return !!f && (' ' + w + ' ').indexOf(' ' + f + ' ') >= 0;
  }

  // Score one reading. alternatives: the recogniser's transcripts, best first.
  // Returns { words: [{ text, ok, heard, focus, idx }], score: 0–100, alt: index of the alternative used }.
  function assess(sentence, alternatives, lang, focusWords) {
    var display = String(sentence).split(/\s+/).filter(Boolean).map(function (w) {
      var toks = wordTokens(w, lang);
      return { text: w, toks: toks, focus: (focusWords || []).some(function (f) { return isFocus(w, f, lang); }) };
    }).filter(function (w) { return w.toks.length; });
    var flat = [];
    display.forEach(function (w) { flat.push.apply(flat, w.toks); });

    var alts = (alternatives && alternatives.length ? alternatives : ['']);
    var bestRes = null, bestOk = -1, bestAlt = 0;
    alts.forEach(function (alt, ai) {
      var al = align(flat, keyTokens(alt, lang));
      var p = 0, okCount = 0;
      var words = display.map(function (w, wi) {
        var parts = al.slice(p, p + w.toks.length);
        p += w.toks.length;
        var ok = parts.every(function (x) { return x.ok; });
        if (ok) okCount++;
        var heard = ok ? '' : parts.filter(function (x) { return !x.ok && x.heard; }).map(function (x) { return x.heard; }).join(' ');
        return { text: w.text, ok: ok, heard: heard, focus: w.focus, idx: wi };
      });
      if (okCount > bestOk) { bestOk = okCount; bestRes = words; bestAlt = ai; }
    });

    var total = 0, got = 0;
    bestRes.forEach(function (w) { var wt = w.focus ? 2 : 1; total += wt; if (w.ok) got += wt; });
    return { words: bestRes, score: total ? Math.round((100 * got) / total) : 0, alt: bestAlt };
  }

  var BANDS = [
    { min: 90, id: 'great', label: 'Clear and native-like to the recogniser' },
    { min: 70, id: 'good', label: 'Mostly clear' },
    { min: 40, id: 'some', label: 'Several words weren’t understood' },
    { min: 0, id: 'low', label: 'Try listening first, then read it slowly' }
  ];
  function band(score) {
    for (var i = 0; i < BANDS.length; i++) if (score >= BANDS[i].min) return BANDS[i];
    return BANDS[BANDS.length - 1];
  }

  root.AccentScore = { key: key, wordTokens: wordTokens, keyTokens: keyTokens, align: align, isFocus: isFocus, assess: assess, band: band };
})(typeof window !== 'undefined' ? window : globalThis);
