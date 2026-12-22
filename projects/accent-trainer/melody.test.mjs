// Tests for melody.js (ADR-017): pitch tracking, semitones, MFCC, DTW and re-timing.
// Run: node projects/accent-trainer/melody.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(join(import.meta.dirname, 'melody.js'), 'utf8'), ctx, { filename: 'melody.js' });
const M = ctx.window.AccentMelody;

let n = 0;
const t = (name, fn) => { fn(); n++; };
const SR = 22050;
// A voice-like tone: fundamental gliding from f0 to f1, with harmonics (the 2nd stronger than the 1st, a classic octave trap).
function voiceLike(f0, f1, secs, sr = SR, gain = 0.3) {
  const len = Math.round(secs * sr), x = new Float32Array(len);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const f = f0 + (f1 - f0) * (i / len);
    ph += 2 * Math.PI * f / sr;
    x[i] = gain * (0.6 * Math.sin(ph) + 0.8 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph));
  }
  return x;
}
const voiced = (a) => [...a].filter((v) => !Number.isNaN(v));

t('pitch of a gliding voice-like tone is tracked within 3 %, no octave errors', () => {
  const p = M.pitch(voiceLike(120, 150, 1), SR);
  const v = voiced(p);
  assert.ok(v.length >= 0.85 * p.length, `voiced ${v.length}/${p.length}`);
  p.forEach((f, i) => {
    if (Number.isNaN(f)) return;
    const truth = 120 + 30 * ((i * 0.01 + 0.02) / 1);
    assert.ok(Math.abs(f - truth) / truth < 0.03, `frame ${i}: ${f} vs ${truth}`);
  });
});
t('pitch works at 44.1 and 48 kHz (phone microphones)', () => {
  for (const sr of [44100, 48000]) {
    const v = voiced(M.pitch(voiceLike(200, 200, 0.5, sr), sr));
    assert.ok(v.length > 30);
    v.forEach((f) => assert.ok(Math.abs(f - 200) < 6, `${sr}: ${f}`));
  }
});
t('silence and low noise are unvoiced', () => {
  const x = new Float32Array(SR);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() - 0.5) * 1e-4;
  const x2 = new Float32Array(SR * 2); x2.set(voiceLike(150, 150, 1), 0); x2.set(x, SR);
  const p = M.pitch(x2, SR);
  const tail = p.slice(Math.ceil(p.length / 2) + 5);
  assert.ok(tail.every((f) => Number.isNaN(f)), 'second half silent');
});
t('semitones: relative to the median, an octave is 12', () => {
  const s = M.semitones(Float32Array.from([100, 200, NaN, 100, 50]));
  assert.equal(Math.round(s[0]), 0);
  assert.equal(Math.round(s[1]), 12);
  assert.ok(Number.isNaN(s[2]));
  assert.equal(Math.round(s[4]), -12);
});
t('clean drops spikes and tiny voiced fragments, keeps the smooth line', () => {
  const c = new Float32Array(60).fill(NaN);
  for (let i = 0; i < 30; i++) c[i] = i * 0.1;
  c[15] = 7;                       // spike
  c[40] = 1; c[41] = 1; c[42] = 1; // 3-frame fragment
  const o = M.clean(c);
  assert.ok(Number.isNaN(o[15]), 'spike removed');
  assert.ok([40, 41, 42].every((i) => Number.isNaN(o[i])), 'fragment removed');
  assert.equal(o.slice(0, 30).filter((v) => !Number.isNaN(v)).length, 29);
});
t('MFCC frames are 10 ms apart and ignore the recording level', () => {
  const x = voiceLike(150, 180, 0.5), y = x.map((v) => v * 0.2);
  const a = M.mfcc(x, SR), b = M.mfcc(y, SR);
  assert.ok(Math.abs(a.length - 50) <= 3, `${a.length} frames`);
  assert.equal(a[0].length, 13);
  let d = 0; a.forEach((f, i) => f.forEach((v, k) => { d = Math.max(d, Math.abs(v - b[i][k])); }));
  assert.ok(d < 0.05, `max difference ${d}`);
});
t('DTW: identical sequences align on the diagonal', () => {
  const A = [[0], [1], [2], [3]].map((r) => Float32Array.from(r));
  const map = M.dtwMap(A, A);
  assert.deepEqual([...map], [0, 1, 2, 3]);
});
t('DTW: a slower second reading maps each frame to its stretched place', () => {
  const A = [0, 1, 2, 3, 4].map((v) => Float32Array.from([v]));
  const B = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4].map((v) => Float32Array.from([v]));
  const map = M.dtwMap(A, B);
  assert.equal(map.length, 5);
  for (let i = 0; i < 5; i++) assert.equal(B[map[i]][0], i);
  for (let i = 1; i < 5; i++) assert.ok(map[i] >= map[i - 1], 'monotonic');
});
t('retime puts the second curve on the first timeline', () => {
  const curve = Float32Array.from([10, 10, 20, 20, 30, 30]);
  const out = M.retime(curve, Int32Array.from([0, 2, 4]));
  assert.deepEqual([...out], [10, 20, 30]);
});
t('align: end to end on two readings of different speed and pitch', () => {
  const a = new Float32Array(SR), b = new Float32Array(Math.round(SR * 1.3));
  a.set(voiceLike(110, 110, 0.4), 0); a.set(voiceLike(160, 160, 0.4), Math.round(SR * 0.5));
  b.set(voiceLike(220, 220, 0.52), 0); b.set(voiceLike(320, 320, 0.52), Math.round(SR * 0.65));
  const r = M.compare(a, SR, b, SR);
  assert.equal(r.native.length, r.you.length);
  // Both readings go up by about the same interval: ~6.5 semitones between the two halves.
  const rise = (c) => { const v1 = voiced(c.slice(5, 35)), v2 = voiced(c.slice(55, 85)); return v2.reduce((s, x) => s + x, 0) / v2.length - v1.reduce((s, x) => s + x, 0) / v1.length; };
  assert.ok(Math.abs(rise(r.native) - rise(r.you)) < 1.5, `native ${rise(r.native)} vs you ${rise(r.you)}`);
});

console.log(`ok - ${n} tests passed`);
