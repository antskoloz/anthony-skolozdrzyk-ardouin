// Accent Trainer melody maths (ADR-017): pitch curve of a reading, MFCC features, and dynamic
// time warping to put the visitor's curve on the native recording's timeline, word for word.
// Pure functions on Float32Array samples; every curve has one value per 10 ms frame (NaN = no voice).
(function (root) {
  'use strict';
  var HOP = 0.01;

  function frameCount(len, sr) { return Math.max(0, Math.floor(len / (sr * HOP))); }

  // Low-pass at 1 kHz (windowed sinc) then keep every k-th sample (~5.5 kHz), which is plenty for 65–400 Hz voices.
  function lowDecimate(x, sr) {
    var k = Math.max(1, Math.floor(sr / 5500)), taps = 101, fc = 1000 / sr, h = new Float32Array(taps), sum = 0, i, j;
    for (i = 0; i < taps; i++) {
      var m = i - (taps - 1) / 2, s = m === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * m) / (Math.PI * m);
      h[i] = s * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (taps - 1))); sum += h[i];
    }
    var out = new Float32Array(Math.floor(x.length / k)), half = (taps - 1) / 2;
    for (i = 0; i < out.length; i++) {
      var c = i * k, acc = 0;
      for (j = 0; j < taps; j++) { var p = c + j - half; if (p >= 0 && p < x.length) acc += x[p] * h[j]; }
      out[i] = acc / sum;
    }
    return { y: out, sr: sr / k };
  }

  function rmsFrames(x, sr, win) {
    var n = frameCount(x.length, sr), hop = sr * HOP, w = Math.round(win * sr), out = new Float32Array(n);
    for (var f = 0; f < n; f++) {
      var s = Math.round(f * hop), e = Math.min(x.length, s + w), acc = 0;
      for (var i = s; i < e; i++) acc += x[i] * x[i];
      out[f] = Math.sqrt(acc / Math.max(1, e - s));
    }
    return out;
  }

  function percentile(arr, p) {
    var v = Array.prototype.filter.call(arr, function (a) { return !Number.isNaN(a); }).sort(function (a, b) { return a - b; });
    if (!v.length) return NaN;
    return v[Math.min(v.length - 1, Math.floor(p / 100 * v.length))];
  }

  // YIN pitch (Hz) per 10 ms frame, 65–400 Hz; octave jumps folded towards the median; 5-frame median smoothing.
  function pitch(x, sr) {
    var n = frameCount(x.length, sr), out = new Float32Array(n).fill(NaN);
    if (!n) return out;
    var d = lowDecimate(x, sr), y = d.y, r = d.sr;
    var W = Math.round(0.04 * r), tmin = Math.floor(r / 400), tmax = Math.ceil(r / 65);
    var rms = rmsFrames(x, sr, 0.04), gate = Math.max(1e-3, 0.08 * percentile(rms, 95));
    var diff = new Float32Array(tmax + 2), cm = new Float32Array(tmax + 2);
    for (var f = 0; f < n; f++) {
      if (!(rms[f] >= gate)) continue;
      var s0 = Math.round(f * HOP * r);
      if (s0 + W + tmax + 1 >= y.length) break;
      var t, i, run = 0;
      for (t = 1; t <= tmax + 1; t++) {
        var acc = 0;
        for (i = 0; i < W; i++) { var q = y[s0 + i] - y[s0 + i + t]; acc += q * q; }
        diff[t] = acc; run += acc;
        cm[t] = run > 0 ? acc * t / run : 1;
      }
      var best = -1;
      for (t = tmin; t <= tmax; t++) if (cm[t] < 0.3) { while (t + 1 <= tmax && cm[t + 1] < cm[t]) t++; best = t; break; }
      if (best < 0) { var mi = tmin; for (t = tmin; t <= tmax; t++) if (cm[t] < cm[mi]) mi = t; if (cm[mi] <= 0.5) best = mi; }
      if (best < 0 || best <= tmin || best >= tmax) continue;
      var a = cm[best - 1], b = cm[best], c = cm[best + 1], den = a - 2 * b + c;
      var lag = best + (den ? 0.5 * (a - c) / den : 0);
      out[f] = r / lag;
    }
    var med = percentile(out, 50);
    if (Number.isNaN(med)) return out;
    for (var k = 0; k < n; k++) {
      if (Number.isNaN(out[k])) continue;
      while (out[k] > med * 1.8) out[k] /= 2;
      while (out[k] < med / 1.8) out[k] *= 2;
    }
    var sm = new Float32Array(n).fill(NaN);
    for (k = 0; k < n; k++) {
      if (Number.isNaN(out[k])) continue;
      var w = [];
      for (var j2 = Math.max(0, k - 2); j2 <= Math.min(n - 1, k + 2); j2++) if (!Number.isNaN(out[j2])) w.push(out[j2]);
      if (w.length >= 3) { w.sort(function (p, q) { return p - q; }); sm[k] = w[w.length >> 1]; }
    }
    return sm;
  }

  // Hz → semitones around the curve's own median, so a low and a high voice can be compared.
  function semitones(f0) {
    var med = percentile(f0, 50), out = new Float32Array(f0.length);
    for (var i = 0; i < f0.length; i++) out[i] = Number.isNaN(f0[i]) || Number.isNaN(med) ? NaN : 12 * Math.log2(f0[i] / med);
    return out;
  }

  // Remove pitch-tracker glitches from a semitone curve: points far from their neighbourhood's median
  // (spikes at consonants and voicing edges), then voiced runs too short to be a syllable.
  function clean(st) {
    var n = st.length, out = Float32Array.from(st), i, j;
    for (i = 0; i < n; i++) {
      if (Number.isNaN(st[i])) continue;
      var w = [];
      for (j = Math.max(0, i - 7); j <= Math.min(n - 1, i + 7); j++) if (!Number.isNaN(st[j])) w.push(st[j]);
      w.sort(function (p, q) { return p - q; });
      if (w.length < 5 || Math.abs(st[i] - w[w.length >> 1]) > 2.5) out[i] = NaN;
    }
    for (i = 0; i < n;) {
      if (Number.isNaN(out[i])) { i++; continue; }
      for (j = i; j < n && !Number.isNaN(out[j]); j++);
      if (j - i < 6) for (var k = i; k < j; k++) out[k] = NaN;
      i = j;
    }
    return out;
  }

  function fft(re, im) {
    var n = re.length, i, j = 0, k;
    for (i = 1; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { var tr = re[i]; re[i] = re[j]; re[j] = tr; var ti = im[i]; im[i] = im[j]; im[j] = ti; }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < len / 2; k++) {
          var ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
          re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
          var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }

  // 13 MFCCs per 10 ms frame (25 ms Hamming window, 26 mel bands 80–4000 Hz), each coefficient
  // normalised over the utterance (removes microphone, level and speaker colour).
  function mfcc(x, sr) {
    var n = frameCount(x.length, sr), W = Math.round(0.025 * sr), N = 1;
    while (N < W) N <<= 1;
    var nmel = 26, ncep = 13, mel = function (f) { return 2595 * Math.log10(1 + f / 700); }, imel = function (m) { return 700 * (Math.pow(10, m / 2595) - 1); };
    var lo = mel(80), hi = mel(Math.min(4000, sr / 2)), pts = [];
    for (var i = 0; i < nmel + 2; i++) pts.push(Math.floor((N + 1) * imel(lo + (hi - lo) * i / (nmel + 1)) / sr));
    var ham = new Float32Array(W);
    for (i = 0; i < W; i++) ham[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (W - 1));
    var re = new Float64Array(N), im = new Float64Array(N), feats = [];
    for (var f = 0; f < n; f++) {
      var s0 = Math.round(f * HOP * sr);
      re.fill(0); im.fill(0);
      for (i = 0; i < W && s0 + i < x.length; i++) re[i] = x[s0 + i] * ham[i];
      fft(re, im);
      var E = new Float64Array(nmel);
      for (var b = 0; b < nmel; b++) {
        var acc = 0, a0 = pts[b], a1 = pts[b + 1], a2 = pts[b + 2];
        for (var k = a0; k < a2; k++) {
          var wgt = k < a1 ? (k - a0) / Math.max(1, a1 - a0) : (a2 - k) / Math.max(1, a2 - a1);
          acc += wgt * (re[k] * re[k] + im[k] * im[k]);
        }
        E[b] = Math.log(acc + 1e-10);
      }
      var c = new Float32Array(ncep);
      for (var q = 0; q < ncep; q++) { var sum = 0; for (b = 0; b < nmel; b++) sum += E[b] * Math.cos(Math.PI / nmel * (b + 0.5) * q); c[q] = sum; }
      feats.push(c);
    }
    for (var q2 = 0; q2 < ncep; q2++) {
      var mean = 0, sd = 0;
      feats.forEach(function (fr) { mean += fr[q2]; }); mean /= Math.max(1, feats.length);
      feats.forEach(function (fr) { sd += (fr[q2] - mean) * (fr[q2] - mean); }); sd = Math.sqrt(sd / Math.max(1, feats.length)) || 1;
      feats.forEach(function (fr) { fr[q2] = (fr[q2] - mean) / sd; });
    }
    return feats;
  }

  // Dynamic time warping on Euclidean frame distance; for each frame of A, the first frame of B on the best path.
  function dtwMap(A, B) {
    var n = A.length, m = B.length, i, j, W = m + 1;
    var acc = new Float64Array((n + 1) * W).fill(Infinity);
    acc[0] = 0;
    for (i = 1; i <= n; i++) {
      var a = A[i - 1];
      for (j = 1; j <= m; j++) {
        var b = B[j - 1], d = 0;
        for (var k = 0; k < a.length; k++) { var q = a[k] - b[k]; d += q * q; }
        d = Math.sqrt(d);
        var best = acc[(i - 1) * W + j - 1], up = acc[(i - 1) * W + j], left = acc[i * W + j - 1];
        acc[i * W + j] = d + Math.min(best, up, left);
      }
    }
    var map = new Int32Array(n).fill(-1);
    i = n; j = m;
    while (i > 0 && j > 0) {
      map[i - 1] = j - 1; // walking back, the last write per row is the first frame of B on the path
      var dg = acc[(i - 1) * W + j - 1], u = acc[(i - 1) * W + j], l = acc[i * W + j - 1];
      if (dg <= u && dg <= l) { i--; j--; } else if (u <= l) i--; else j--;
    }
    for (i = 0; i < n; i++) if (map[i] < 0) map[i] = i ? map[i - 1] : 0;
    return map;
  }

  function retime(curve, map) {
    var out = new Float32Array(map.length);
    for (var i = 0; i < map.length; i++) out[i] = map[i] >= 0 && map[i] < curve.length ? curve[map[i]] : NaN;
    return out;
  }

  // Cut the silence before and after the speech (a phone recording starts before you speak).
  function trim(x, sr) {
    var rms = rmsFrames(x, sr, 0.025), gate = 0.1 * percentile(rms, 95), a = 0, b = rms.length - 1, hop = sr * HOP;
    while (a < b && !(rms[a] >= gate)) a++;
    while (b > a && !(rms[b] >= gate)) b--;
    var s = Math.max(0, Math.round((a - 5) * hop)), e = Math.min(x.length, Math.round((b + 6) * hop));
    return x.subarray(s, e);
  }

  // Both melodies on the native timeline: { native, you } in semitones per 10 ms native frame.
  function compare(nat, natSr, you, youSr, natCache) {
    var c = natCache || nativeAnalysis(nat, natSr);
    var y = trim(you, youSr);
    var map = dtwMap(c.mfcc, mfcc(y, youSr));
    return { native: c.semis, you: clean(retime(semitones(pitch(y, youSr)), map)) };
  }
  function nativeAnalysis(nat, natSr) { return { semis: clean(semitones(pitch(nat, natSr))), mfcc: mfcc(nat, natSr) }; }

  root.AccentMelody = { HOP: HOP, pitch: pitch, semitones: semitones, clean: clean, mfcc: mfcc, dtwMap: dtwMap, retime: retime, trim: trim, compare: compare, nativeAnalysis: nativeAnalysis };
})(typeof window !== 'undefined' ? window : globalThis);
