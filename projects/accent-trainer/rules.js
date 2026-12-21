// Accent Trainer spelling-rule tips (ADR-015). Used for a red word that has no tip of its own
// in sentences.js: the first rule whose pattern matches the word (lower case, letters only) wins.
// Every rule carries an example word ("ex") that score.test.mjs checks reaches that rule first.
(function (root) {
  'use strict';
  var R = {
    fr: [
      { id: 'nasal', re: /(ain|ein|aim|an|am|en|em|on|om|in|im|un|um)(?![aeiouyéèêâîôûnm])/, ex: 'pain',
        issue: 'Nasal vowel', tip: 'Let the air go through your nose and do not pronounce the n or m: "pain" is [pɛ̃], not "pane". Keep the vowel steady to the end.' },
      { id: 'eu', re: /eu|œu|œ/, ex: 'deux',
        issue: 'The "eu" vowel', tip: 'Say "é" with your lips rounded as for "o": that gives [ø] (deux, peu). Before a sounded consonant open it a little: [œ] (peur, heure).' },
      { id: 'u_ou', re: /ou|(^|[^aeoqg])u/, ex: 'tu',
        issue: 'u vs ou', tip: '"u" [y]: say "i" and round your lips tightly without moving the tongue. "ou" [u]: tongue pulled back, like English "food". Mixing them changes the word (dessus / dessous).' },
      { id: 'e_accent', re: /[éèêë]|ai|ei/, ex: 'été',
        issue: 'é vs è', tip: '"é" [e] is closed and tense, smiling lips, no glide towards "i". "è", "ê" and "ai" [ɛ] are more open, jaw a little lower.' },
      { id: 'silent_final', re: /[stdxzpg]$/, ex: 'petit',
        issue: 'Silent final consonant', tip: 'Most final consonants are silent: "petit" ends on the [i]. They come back only in liaison, before a word starting with a vowel (petit ami → [pə.ti.t‿a.mi]).' },
      { id: 'r', re: /r/, ex: 'rare',
        issue: 'French R', tip: 'The French R [ʁ] is made at the back of the throat, like a soft gargle, with the tip of the tongue resting behind the lower teeth. Do not roll it and do not use the English R.' },
      { id: 'o_open', re: /[oô]|au/, ex: 'côte',
        issue: 'Open or closed o', tip: '"ô", "au", "eau" and an o at the end of a sound are closed [o] (tightly rounded, no glide). Before a sounded consonant, o is usually open [ɔ] (porte, comme).' },
      { id: 'mute_e', re: /e$/, ex: 'table',
        issue: 'Mute e', tip: 'A final "e" is not pronounced in everyday speech: "table" is one syllable, [tabl]. Do not add an "uh" sound after the consonant.' }
    ],
    de: [
      { id: 'sch_sp_st', re: /sch|^s[pt]/, ex: 'straße',
        issue: 'sch, sp, st', tip: '"sch" is [ʃ] (English "sh"). At the start of a word, "sp" and "st" are also said with [ʃ]: Straße [ˈʃtʁaːsə], Sport [ʃpɔʁt].' },
      { id: 'ach', re: /(a|o|u)ch/, ex: 'buch',
        issue: 'ach-Laut', tip: 'After a, o, u and au, "ch" is [x]: a rough sound at the back of the mouth, like clearing the throat gently (Buch, Nacht). Never a [k].' },
      { id: 'ich', re: /ch|ig$/, ex: 'ich',
        issue: 'ich-Laut', tip: 'After e, i, ä, ö, ü, consonants, and in final "-ig", "ch" is [ç]: whisper a "y" (as in "yes") with the tongue high at the front. Not "sh", not [k].' },
      { id: 'umlaut', re: /[üöy]/, ex: 'tür',
        issue: 'ü / ö', tip: 'ü [yː]: say "i" and round your lips tightly. ö [øː]: say "e" and round your lips. The tongue stays where it is; only the lips move. Otherwise "schön" becomes "schon".' },
      { id: 'z_ts', re: /z/, ex: 'zug',
        issue: 'German z', tip: '"z" and "tz" are always [ts], like the end of English "cats": Zug [tsuːk], Platz [plats]. Never a soft English [z].' },
      { id: 'w_v', re: /w|^v/, ex: 'wein',
        issue: 'w and v', tip: 'German "w" is [v] (Wein sounds like English "vine"). "v" at the start of German words is usually [f] (Vater, viel).' },
      { id: 'devoicing', re: /[bdg]$|[bdg]s$/, ex: 'hund',
        issue: 'Final devoicing', tip: 'At the end of a word or syllable, b, d, g become p, t, k: Hund [hʊnt], Tag [taːk], gelb [gɛlp]. Do not voice them.' },
      { id: 'er', re: /er$|r$/, ex: 'mutter',
        issue: 'Vocalised R', tip: 'A final "-er" is not an R: it is a short open [ɐ], close to "uh" (Vater [ˈfaːtɐ]). After a long vowel, "r" also turns into [ɐ] (Tür [tyːɐ]).' },
      { id: 'vowel_length', re: /aa|ee|oo|ah|eh|ih|oh|uh|ie|ss|ll|mm|nn|tt|ck|pp|ff/, ex: 'sohn',
        issue: 'Long or short vowel', tip: 'A doubled vowel, a vowel + h or "ie" is long and tense (Sohn, Bier, Staat). A vowel before a double consonant is short and relaxed (Bett, Stadt). The length can change the word.' },
      { id: 'glottal', re: /^[aeiouäöü]/, ex: 'insel',
        issue: 'New start before a vowel', tip: 'A word starting with a vowel begins with a small catch in the throat [ʔ], not linked to the word before: "am Abend" is [ʔam ˈʔaːbn̩t], never "a-ma-bend".' }
    ],
    en: [
      { id: 'th', re: /th/, ex: 'think',
        issue: 'th', tip: 'Put the tip of your tongue lightly between your teeth and blow: [θ] unvoiced (think), [ð] voiced (this, the). Not s, z, t, d or f.' },
      { id: 'v_w', re: /^w|^wh|v/, ex: 'very',
        issue: 'v vs w', tip: '[v]: upper teeth on the lower lip, voiced (very, vest). [w]: round the lips, no teeth (west, wine). Keep them apart: "vest" vs "west".' },
      { id: 'schwa_end', re: /(tion|sion|ous|ful|able|ible|ment)$/, ex: 'nation',
        issue: 'Weak ending (schwa)', tip: 'Endings like -tion, -ous, -ful, -able are unstressed and reduced to a quick [ə] (nation [ˈneɪʃən]). Put the stress on the root and swallow the ending.' },
      { id: 'flap', re: /[aeiouy]tt?(er|le|y|ing|ed|i|a|o|e)/, ex: 'better',
        issue: 'Flapped T', tip: 'In American English a t between vowels (the second one unstressed) becomes a quick tap [ɾ], like a light d: better [ˈbɛɾɚ], water [ˈwɑɾɚ].' },
      { id: 'ed_s', re: /(ed|es|s)$/, ex: 'asked',
        issue: 'Ending -ed / -s', tip: 'Pronounce the ending clearly: -ed is [t] after voiceless sounds (asked [æskt]), [d] after voiced ones, [ɪd] after t/d. -s is [s], [z] or [ɪz]. Do not add a vowel otherwise.' },
      { id: 'long_short', re: /ee|ea|oo|i[^aeiou]/, ex: 'sheep',
        issue: 'Long vs short vowel', tip: '"ee/ea" is a long tense [iː] (sheep), "i" in a closed syllable is a short relaxed [ɪ] (ship). Likewise "oo" [uː] (fool) vs [ʊ] (full). Length and tension change the word.' },
      { id: 'r', re: /r/, ex: 'car',
        issue: 'American R', tip: 'Curl the tongue tip back without touching the roof of the mouth, lips slightly rounded [ɹ]. In American English the r is always pronounced, also at the end (car [kɑɹ]).' },
      { id: 'stress', re: /[aeiouy][^aeiouy]+[aeiouy][^aeiouy]+[aeiouy]/, ex: 'banana',
        issue: 'Word stress', tip: 'Long words have one strong syllable: say it louder, longer and higher (ba-NA-na), and reduce the other vowels to [ə]. Wrong stress is a common reason a word is not understood.' }
    ],
    es: [
      { id: 'rr', re: /rr|^r|[lns]r/, ex: 'perro',
        issue: 'Trilled R', tip: '"rr", and "r" at the start of a word or after l, n, s, is a trill [r]: let the tongue tip vibrate several times against the ridge behind the upper teeth. Otherwise "perro" becomes "pero".' },
      { id: 'r_tap', re: /r/, ex: 'pero',
        issue: 'Tapped R', tip: 'A single "r" between vowels or after a consonant is one quick tap [ɾ] of the tongue tip, like the American t in "water". Not the French or English R.' },
      { id: 'theta', re: /z|c[eiéí]/, ex: 'cielo',
        issue: 'Castilian z / ce / ci', tip: 'In Spain, "z" and "c" before e or i are [θ], the English "th" in "think": tongue tip between the teeth (cielo [ˈθjelo], zapato). Not [s].' },
      { id: 'jota', re: /j|g[eiéí]/, ex: 'jamón',
        issue: 'Jota', tip: '"j", and "g" before e or i, is [x]: a strong rough sound at the back of the mouth, like German "Bach" (jamón, gente). Not an English h or j.' },
      { id: 'soft_bdg', re: /[aeiouáéíóúlrs][bvdg][aeiouáéíóúlr]|d$/, ex: 'lado',
        issue: 'Soft b, d, g', tip: 'Between vowels, b/v, d and g are soft: the lips or tongue almost touch but let air through (lado [ˈlaðo], like a soft English "th" in "this"). A final d is very light or silent.' },
      { id: 'n_ll', re: /ñ|ll|y/, ex: 'calle',
        issue: 'ñ, ll, y', tip: '"ñ" is [ɲ], like "ny" in "canyon" said as one sound. "ll" and "y" are [ʝ], close to the y in "yes" but a little stronger.' },
      { id: 'b_v', re: /v/, ex: 'vino',
        issue: 'b and v', tip: 'Spanish "v" sounds exactly like "b": [b] at the start (vino [ˈbino]), soft [β] between vowels. Never the English [v] with teeth on the lip.' },
      { id: 'accent', re: /[áéíóú]/, ex: 'café',
        issue: 'Stress mark', tip: 'The written accent shows the stressed syllable: say it louder and longer (ca-FÉ). Without an accent, words ending in a vowel, n or s are stressed on the next-to-last syllable.' }
    ]
  };

  function norm(word) { return String(word).normalize('NFC').toLowerCase().replace(/[^\p{L}]/gu, ''); }

  R.match = function (word, lang) {
    var k = norm(word), list = R[lang] || [];
    if (!k) return null;
    for (var i = 0; i < list.length; i++) if (list[i].re.test(k)) return list[i];
    return null;
  };

  root.AccentRules = R;
})(typeof window !== 'undefined' ? window : globalThis);
