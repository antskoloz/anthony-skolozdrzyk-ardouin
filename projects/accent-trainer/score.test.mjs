// Tests for the Accent Trainer (ADR-015): scoring, spelling-rule tips and the sentence bank.
// Run: node projects/accent-trainer/score.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = import.meta.dirname;
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['score.js', 'rules.js', 'sentences.js']) vm.runInContext(readFileSync(join(dir, f), 'utf8'), ctx, { filename: f });
const { AccentScore: S, AccentRules: R, AccentData: D } = ctx.window;

let n = 0;
const t = (name, fn) => { fn(); n++; };
const greens = (r) => r.words.map((w) => (w.ok ? 1 : 0)).join('');

// --- normalisation ---
t('lower case, punctuation and Spanish ¿¡ stripped', () => {
  assert.deepEqual([...S.keyTokens('¿Dónde está, Pedro?', 'es')], ['dónde', 'está', 'pedro']);
});
t('French apostrophes split into tokens, curly or straight', () => {
  assert.deepEqual([...S.keyTokens("L’homme n'a pas", 'fr')], ['l', 'homme', 'n', 'a', 'pas']);
});
t('German ß folds to ss, umlauts kept', () => {
  assert.deepEqual([...S.keyTokens('Die Straße über', 'de')], ['die', 'strasse', 'über']);
});
t('hyphens split words', () => {
  assert.deepEqual([...S.keyTokens('Est-ce que', 'fr')], ['est', 'ce', 'que']);
});
t('digits the recogniser writes become number words', () => {
  assert.deepEqual([...S.keyTokens('3 chats', 'fr')], ['trois', 'chats']);
  assert.deepEqual([...S.keyTokens('2 Hunde', 'de')], ['zwei', 'hunde']);
  assert.deepEqual([...S.keyTokens('7 days', 'en')], ['seven', 'days']);
  assert.deepEqual([...S.keyTokens('1 perro', 'es')], ['uno', 'perro']);
});
t('accent-only homophones count as the same word', () => {
  assert.equal(S.key('à', 'fr'), S.key('a', 'fr'));
  assert.equal(S.key('sí', 'es'), S.key('si', 'es'));
  assert.notEqual(S.key('schön', 'de'), S.key('schon', 'de')); // a real accent trap, never folded
  assert.notEqual(S.key('perro', 'es'), S.key('pero', 'es'));
});

// --- alignment and score ---
const fr = 'Le poisson est très frais.';
t('perfect reading scores 100', () => {
  const r = S.assess(fr, ['le poisson est très frais'], 'fr', []);
  assert.equal(r.score, 100);
  assert.equal(greens(r), '11111');
});
t('substituted word is red and shows what was heard', () => {
  const r = S.assess(fr, ['le poison est très frais'], 'fr', []);
  assert.equal(greens(r), '10111');
  assert.equal(r.words[1].heard, 'poison');
  assert.equal(r.score, 80);
});
t('missing word is red with nothing heard', () => {
  const r = S.assess(fr, ['le poisson est frais'], 'fr', []);
  assert.equal(greens(r), '11101');
  assert.equal(r.words[3].heard, '');
});
t('extra words do not cost points', () => {
  const r = S.assess(fr, ['euh le poisson est très très frais'], 'fr', []);
  assert.equal(r.score, 100);
});
t('focus words weigh double', () => {
  const r = S.assess(fr, ['le poison est très frais'], 'fr', ['poisson']);
  assert.equal(r.words[1].focus, true);
  assert.equal(r.score, Math.round((100 * 4) / 6)); // 67
});
t('the alternative with most matched words wins, ties keep the earlier', () => {
  const r = S.assess(fr, ['le poison est très frais', 'le poisson est très frais'], 'fr', []);
  assert.equal(r.alt, 1);
  assert.equal(r.score, 100);
  const tie = S.assess(fr, ['le poison est très frais', 'le poisson est trait frais'], 'fr', []);
  assert.equal(tie.alt, 0);
});
t('a word split by the recogniser still matches (l homme)', () => {
  const r = S.assess("L'homme arrive.", ['l homme arrive'], 'fr', []);
  assert.equal(r.score, 100);
});
t('a focus word inside an apostrophe word is found and weighted', () => {
  const r = S.assess("L'université ouvre.", ["l'université ouvre"], 'fr', ['université']);
  assert.equal(r.words[0].focus, true);
});
t('a word is green only when all its parts matched', () => {
  const r = S.assess("L'homme arrive.", ['le homme arrive'], 'fr', []);
  assert.equal(greens(r), '01');
});
t('nothing heard scores 0, empty or missing alternatives', () => {
  assert.equal(S.assess(fr, [], 'fr', []).score, 0);
  assert.equal(S.assess(fr, [''], 'fr', []).score, 0);
});
t('bands', () => {
  assert.equal(S.band(100).id, 'great');
  assert.equal(S.band(90).id, 'great');
  assert.equal(S.band(89).id, 'good');
  assert.equal(S.band(70).id, 'good');
  assert.equal(S.band(69).id, 'some');
  assert.equal(S.band(40).id, 'some');
  assert.equal(S.band(39).id, 'low');
  assert.equal(S.band(0).id, 'low');
});

// --- spelling rules ---
for (const lang of ['fr', 'de', 'en', 'es']) {
  t(`${lang}: every spelling rule is reached by its own example word`, () => {
    assert.ok(R[lang].length >= 6, `${lang} has at least 6 rules`);
    for (const rule of R[lang]) {
      const hit = R.match(rule.ex, lang);
      assert.ok(hit, `${lang} rule ${rule.id}: example "${rule.ex}" matches nothing`);
      assert.equal(hit.id, rule.id, `${lang} rule ${rule.id}: example "${rule.ex}" is caught first by ${hit.id}`);
    }
  });
}
t('rule matching is case and punctuation insensitive; unknown words fall through', () => {
  assert.equal(R.match('Ich,', 'de').id, R.match('ich', 'de').id);
  assert.equal(R.match('mama', 'es'), null);
});

// --- sentence bank ---
for (const lang of ['fr', 'de', 'en', 'es']) {
  t(`${lang}: sentence bank is well formed`, () => {
    const L = D[lang];
    const list = D.sentences(lang);
    assert.ok(list.length >= 40, `${lang} has ${list.length} sentences`);
    const ids = new Set();
    const perFeature = {};
    for (const s of list) {
      assert.ok(!ids.has(s.id), `${lang}: duplicate id ${s.id} (${s.text})`);
      ids.add(s.id);
      assert.ok(!/\d/.test(s.text), `${lang}: digits in "${s.text}"`);
      const words = s.text.split(/\s+/).length;
      assert.ok(words >= 5 && words <= 15, `${lang}: ${words} words in "${s.text}"`);
      assert.ok(s.focus.length >= 1, `${lang}: no focus word in "${s.text}"`);
      assert.ok(s.features.length >= 1);
      const textWords = s.text.split(/\s+/);
      for (const f of s.focus) {
        assert.ok(textWords.some((w) => S.isFocus(w, f.word, lang)), `${lang}: focus "${f.word}" not a word of "${s.text}"`);
        assert.ok(L.features[f.feat], `${lang}: unknown feature ${f.feat}`);
        assert.ok(f.ipa && f.ipa.startsWith('/') && f.ipa.endsWith('/'), `${lang}: IPA of "${f.word}" must be /…/`);
      }
      for (const f of s.features) perFeature[f] = (perFeature[f] || 0) + 1;
    }
    for (const f of Object.keys(L.features)) assert.ok((perFeature[f] || 0) >= 4, `${lang}: feature ${f} has ${perFeature[f] || 0} sentences`);
  });
}
t('sentence ids are stable (derived from the text)', () => {
  const a = D.sentences('fr')[0];
  assert.equal(a.id, D.idOf('fr', a.text));
});

console.log(`ok - ${n} tests passed`);
