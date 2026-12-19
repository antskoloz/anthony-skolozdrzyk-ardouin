// Real pieces for the "Real pieces" mode (specs/free-tools.md, ADR-014).
// All melodies are public domain: traditional tunes, or composers who died more than 70 years ago.
// Notes are typed in here from the public-domain melodies, not copied from any modern edition.
// Notation: pitch + octave + duration, bars separated by "|".
//   pitch  C4 = middle C; "#" sharp, "b" flat, written as heard (key signatures are applied on display only)
//   duration w h q e s (whole, half, quarter, eighth, sixteenth), t = eighth-note triplet, "." = dotted
//   rest   r + duration (rq, rh., ...); chord: pitches joined with "+" (B3+D4+F#4h)
// ch = chords for the simplified left hand, one group per bar ("C G" splits the bar evenly,
//      "F:1 G:2" gives explicit lengths in beats, "_" = left hand rests). lh = written-out left hand instead.
// sig = key signature (+ sharps / - flats), ts = time signature.
window.CT_PIECES = (function () {
  const bc = (a, b, c, d, e) => `re ${c}s ${d}s ${e}s ${c}s ${d}s ${e}s re ${c}s ${d}s ${e}s ${c}s ${d}s ${e}s`;
  const bl = (a, b) => `${a}s ${b}e. rq ${a}s ${b}e. rq`;
  const BACH = [['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'D4', 'A4', 'D5', 'F5'], ['B3', 'D4', 'G4', 'D5', 'F5'], ['C4', 'E4', 'G4', 'C5', 'E5'],
    ['C4', 'E4', 'A4', 'E5', 'A5'], ['C4', 'D4', 'F#4', 'A4', 'D5'], ['B3', 'D4', 'G4', 'D5', 'G5'], ['B3', 'C4', 'E4', 'G4', 'C5']];
  const tri = (x, y, z) => `${x}t ${y}t ${z}t`;
  const ost = 'Bb4q A4e Bb4e G4q';
  return [
    // ---------- Beginner ----------
    { id: 'hot-cross-buns', t: 'Hot Cross Buns', by: 'Traditional (English)', g: 1, sig: 0, ts: [4, 4],
      rh: 'E4q D4q C4h | E4q D4q C4h | C4e C4e C4e C4e D4e D4e D4e D4e | E4q D4q C4h',
      ch: 'C | C | C G | C' },
    { id: 'mary-had-a-little-lamb', t: 'Mary Had a Little Lamb', by: 'Traditional (American, 1830s)', g: 1, sig: 0, ts: [4, 4],
      rh: 'E4q D4q C4q D4q | E4q E4q E4h | D4q D4q D4h | E4q G4q G4h | E4q D4q C4q D4q | E4q E4q E4q E4q | D4q D4q E4q D4q | C4w',
      ch: 'C | C | G | C | C | C | G | C' },
    { id: 'twinkle-twinkle', t: 'Twinkle, Twinkle, Little Star', by: 'Traditional (French, “Ah ! vous dirai-je, maman”, 1761)', g: 1, sig: 0, ts: [4, 4],
      rh: 'C4q C4q G4q G4q | A4q A4q G4h | F4q F4q E4q E4q | D4q D4q C4h | G4q G4q F4q F4q | E4q E4q D4h | G4q G4q F4q F4q | E4q E4q D4h | C4q C4q G4q G4q | A4q A4q G4h | F4q F4q E4q E4q | D4q D4q C4h',
      ch: 'C | F C | F C | G C | C F | C G | C F | C G | C | F C | F C | G C' },
    { id: 'frere-jacques', t: 'Frère Jacques', by: 'Traditional (French)', g: 1, sig: 0, ts: [4, 4],
      rh: 'C4q D4q E4q C4q | C4q D4q E4q C4q | E4q F4q G4h | E4q F4q G4h | G4e A4e G4e F4e E4q C4q | G4e A4e G4e F4e E4q C4q | C4q G3q C4h | C4q G3q C4h',
      ch: 'C | C | C | C | C | C | C | C' },
    { id: 'au-clair-de-la-lune', t: 'Au clair de la lune', by: 'Traditional (French)', g: 1, sig: 0, ts: [4, 4],
      rh: 'C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w | C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w | D4q D4q D4q D4q | A3h A3h | D4q C4q B3q A3q | G3w | C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w',
      ch: 'C | C G | C G | C | C | C G | C G | C | G | D | G D | G | C | C G | C G | C' },
    { id: 'london-bridge', t: 'London Bridge Is Falling Down', by: 'Traditional (English)', g: 1, sig: 0, ts: [4, 4],
      rh: 'G4q. A4e G4q F4q | E4q F4q G4h | D4q E4q F4h | E4q F4q G4h | G4q. A4e G4q F4q | E4q F4q G4h | D4h G4h | E4q C4h.',
      ch: 'C | C | G | C | C | C | G | C' },
    { id: 'old-macdonald', t: 'Old MacDonald Had a Farm', by: 'Traditional', g: 1, sig: 1, ts: [4, 4],
      rh: 'G4q G4q G4q D4q | E4q E4q D4h | B4q B4q A4q A4q | G4h. D4q | G4q G4q G4q D4q | E4q E4q D4h | B4q B4q A4q A4q | G4w',
      ch: 'G | C G | G D | G | G | C G | G D | G' },
    { id: 'row-your-boat', t: 'Row, Row, Row Your Boat', by: 'Traditional', g: 1, sig: 0, ts: [6, 8],
      rh: 'C4q. C4q. | C4q D4e E4q. | E4q D4e E4q F4e | G4h. | C5e C5e C5e G4e G4e G4e | E4e E4e E4e C4e C4e C4e | G4q F4e E4q D4e | C4h.',
      ch: 'C | C | C | C | C | C | G | C' },
    { id: 'ode-to-joy', t: 'Ode to Joy', by: 'Ludwig van Beethoven, Symphony No. 9 (1824)', g: 1, sig: 0, ts: [4, 4],
      rh: 'E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | E4q. D4e D4h | E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | D4q. C4e C4h | D4q D4q E4q C4q | D4q E4e F4e E4q C4q | D4q E4e F4e E4q D4q | C4q D4q G3h | E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | D4q. C4e C4h',
      ch: 'C | G | C | C G | C | G | C | G C | G C | G C | G C | C G | C | G | C | G C', note: 'transposed to C major' },
    { id: 'jingle-bells', t: 'Jingle Bells (chorus)', by: 'James Lord Pierpont (1857)', g: 1, sig: 0, ts: [4, 4],
      rh: 'E4q E4q E4h | E4q E4q E4h | E4q G4q C4q. D4e | E4w | F4q F4q F4q. F4e | F4q E4q E4q E4e E4e | E4q D4q D4q E4q | D4h G4h | E4q E4q E4h | E4q E4q E4h | E4q G4q C4q. D4e | E4w | F4q F4q F4q F4q | F4q E4q E4q E4e E4e | G4q G4q F4q D4q | C4w',
      ch: 'C | C | C | C | F | C | G | G | C | C | C | C | F | C | G | C' },
    // ---------- Intermediate ----------
    { id: 'happy-birthday', t: 'Happy Birthday', by: 'Mildred and Patty Hill, “Good Morning to All” (1893)', g: 2, sig: 0, ts: [3, 4],
      rh: 'rh G4e. G4s | A4q G4q C5q | B4h G4e. G4s | A4q G4q D5q | C5h G4e. G4s | G5q E5q C5q | B4q A4q F5e. F5s | E5q C5q D5q | C5h.',
      ch: '_ | C | G | G | C | C | F | C:2 G:1 | C' },
    { id: 'deck-the-halls', t: 'Deck the Halls', by: 'Traditional (Welsh)', g: 2, sig: 0, ts: [4, 4],
      rh: 'G4q. F4e E4q D4q | C4q D4q E4q C4q | D4e E4e F4e D4e E4q. D4e | C4q B3q C4h | G4q. F4e E4q D4q | C4q D4q E4q C4q | D4e E4e F4e D4e E4q. D4e | C4q B3q C4h | D4q. E4e F4q D4q | E4q. F4e G4q D4q | E4e F#4e G4q A4e B4e C5q | B4q A4q G4h | G4q. F4e E4q D4q | C4q D4q E4q C4q | A4e A4e A4e A4e G4q. F4e | E4q D4q C4h',
      ch: 'C | C | G C | G C | C | C | G C | G C | G | C G | G D | D G | C | C | F C | G C' },
    { id: 'silent-night', t: 'Silent Night', by: 'Franz Xaver Gruber (1818)', g: 2, sig: 0, ts: [6, 8],
      rh: 'G4q. A4e G4q | E4h. | G4q. A4e G4q | E4h. | D5h D5q | B4h. | C5h C5q | G4h. | A4h A4q | C5q. B4e A4q | G4q. A4e G4q | E4h. | A4h A4q | C5q. B4e A4q | G4q. A4e G4q | E4h. | D5h D5q | F5q. D5e B4q | C5h. | E5h. | C5q. G4e E4q | G4q. F4e D4q | C4h.',
      ch: 'C | C | C | C | G | G | C | C | F | C | C | C | F | C | C | C | G | G | C | C | C | G | C', note: 'transposed to C major' },
    { id: 'greensleeves', t: 'Greensleeves', by: 'Traditional (English, 16th century)', g: 2, sig: 0, ts: [3, 4],
      rh: 'rh A4q | C5h D5q | E5q. F5e E5q | D5h B4q | G4q. A4e B4q | C5h A4q | A4q. G#4e A4q | B4h G#4q | E4h A4q | C5h D5q | E5q. F5e E5q | D5h B4q | G4q. A4e B4q | C5q. B4e A4q | G#4q. F#4e G#4q | A4h.',
      ch: '_ | Am | C | G | Em | Am | E | E | E:2 Am:1 | Am | C | G | Em | Am | E | Am' },
    { id: 'we-wish-you', t: 'We Wish You a Merry Christmas', by: 'Traditional (English)', g: 2, sig: 0, ts: [3, 4],
      rh: 'rh G4q | C5q C5e D5e C5e B4e | A4q A4q A4q | D5q D5e E5e D5e C5e | B4q G4q G4q | E5q E5e F5e E5e D5e | C5q A4q G4e G4e | A4q D5q B4q | C5h.',
      ch: '_ | C | F | D | G | E | Am | F:1 G:2 | C' },
    { id: 'god-rest-ye', t: 'God Rest You Merry, Gentlemen (opening)', by: 'Traditional (English)', g: 2, sig: 1, ts: [4, 4],
      rh: 'rh. E4q | E4q B4q B4q A4q | G4q F#4q E4q D4q | E4q F#4q G4q A4q | B4h. E4q | E4q B4q B4q A4q | G4q F#4q E4q D4q | E4q F#4q G4q A4q | B4w',
      ch: '_ | Em | Em | C D | Em | Em | Em | C D | Em' },
    { id: 'brahms-lullaby', t: 'Lullaby (Wiegenlied)', by: 'Johannes Brahms, Op. 49 No. 4 (1868)', g: 2, sig: 0, ts: [3, 4],
      rh: 'rh E4e E4e | G4h E4e E4e | G4h E4e G4e | C5q B4q. A4e | A4q G4q D4e E4e | F4q D4q D4e E4e | F4h D4e F4e | B4e A4e G4q B4q | C5h.',
      ch: '_ | C | C | F | F:1 G:2 | G | G | G | C', note: 'transposed to C major' },
    { id: 'going-home', t: 'Largo (“Goin’ Home”)', by: 'Antonín Dvořák, Symphony No. 9 “From the New World” (1893)', g: 2, sig: 0, ts: [4, 4],
      rh: 'E4q. G4e G4h | E4q. D4e C4h | D4q E4q G4q E4q | D4w | E4q. G4e G4h | E4q. D4e C4h | D4q E4q D4q. C4e | C4w',
      ch: 'C | C | G | G | C | C | G | C', note: 'transposed to C major' },
    { id: 'canon-in-d', t: 'Canon in D', by: 'Johann Pachelbel (c. 1680)', g: 2, sig: 2, ts: [4, 4],
      rh: 'F#5h E5h | D5h C#5h | B4h A4h | B4h C#5h | D5h C#5h | B4h A4h | G4h F#4h | G4h E4h',
      lh: 'D3h A2h | B2h F#2h | G2h D2h | G2h A2h | D3h A2h | B2h F#2h | G2h D2h | G2h A2h', note: 'the ground bass is the original' },
    { id: 'carol-of-the-bells', t: 'Carol of the Bells (Shchedryk)', by: 'Mykola Leontovych (1916)', g: 2, sig: -2, ts: [3, 4],
      rh: [ost, ost, ost, ost, ost, ost, ost, ost].join(' | '),
      ch: 'Gm | Gm | Gm | Gm | Gm | F | Eb | D' },
    { id: 'mountain-king', t: 'In the Hall of the Mountain King', by: 'Edvard Grieg, Peer Gynt (1875)', g: 2, sig: 0, ts: [4, 4],
      rh: 'A3e B3e C4e D4e E4e C4e E4q | D#4e B3e D#4q D4e Bb3e D4q | A3e B3e C4e D4e E4e C4e E4e A4e | G4e E4e C4e E4e G4h | A4e B4e C5e D5e E5e C5e E5q | D#5e B4e D#5q D5e Bb4e D5q | A4e B4e C5e D5e E5e C5e E5e A5e | G5e E5e C5e E5e G5h',
      ch: 'Am | Am | Am | Am | Am | Am | Am | Am', note: 'transposed to A minor' },
    // ---------- Classical ----------
    { id: 'minuet-in-g', t: 'Minuet in G', by: 'Christian Petzold, BWV Anh. 114 (1725)', g: 3, sig: 1, ts: [3, 4],
      rh: 'D5q G4e A4e B4e C5e | D5q G4q G4q | E5q C5e D5e E5e F#5e | G5q G4q G4q | C5q D5e C5e B4e A4e | B4q C5e B4e A4e G4e | F#4q G4e A4e B4e G4e | A4h. | D5q G4e A4e B4e C5e | D5q G4q G4q | E5q C5e D5e E5e F#5e | G5q G4q G4q | C5q D5e C5e B4e A4e | B4q C5e B4e A4e G4e | A4q B4e A4e G4e F#4e | G4h.',
      lh: 'G3h A3q | B3h. | C4h. | B3h. | A3h. | G3h. | D4q B3q G3q | D4q D3e C4e B3e A3e | B3h A3q | G3h. | C4h. | B3h. | A3h. | G3h. | D4q D3q F#3q | G3h. ' },
    { id: 'fur-elise', t: 'Für Elise (opening)', by: 'Ludwig van Beethoven, WoO 59 (1810)', g: 3, sig: 0, ts: [3, 8],
      rh: 'rq E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s G#4s B4s | C5e rs E4s E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s C5s B4s | A4q.',
      lh: 'rq. | rq. | A2s E3s A3s rs re | E2s E3s G#3s rs re | A2s E3s A3s rs re | rq. | A2s E3s A3s rs re | E2s E3s G#3s rs re | A2s E3s A3s rs re', note: 'left hand as written' },
    { id: 'eine-kleine', t: 'Eine kleine Nachtmusik (opening)', by: 'Wolfgang Amadeus Mozart, K. 525 (1787)', g: 3, sig: 1, ts: [4, 4],
      rh: 'G4q re D4e G4q re D4e | G4e D4e G4e B4e D5h | C5q re A4e C5q re A4e | C5e A4e F#4e A4e D4h | G4q G4q G4e B4e A4e G4e | G4q F#4q F#4e A4e C5e F#4e | A4q G4q G4e B4e A4e G4e | G4q F#4q F#4e A4e C5e F#4e',
      ch: 'G | G | D | D | G | D | G | D' },
    { id: 'rondo-alla-turca', t: 'Rondo alla Turca (opening)', by: 'Wolfgang Amadeus Mozart, Sonata K. 331 (1784)', g: 3, sig: 0, ts: [2, 4],
      rh: 'rq B4s A4s G#4s A4s | C5e re D5s C5s B4s C5s | E5e re F5s E5s D#5s E5s | B5s A5s G#5s A5s B5s A5s G#5s A5s | C6q rq',
      ch: '_ | Am | Am | Am | Am' },
    { id: 'mozart-40', t: 'Symphony No. 40 (opening)', by: 'Wolfgang Amadeus Mozart, K. 550 (1788)', g: 3, sig: -2, ts: [4, 4],
      rh: 'rh. Eb5e D5e | D5q Eb5e D5e D5q Eb5e D5e | D5q Bb5q rq Bb5e A5e | G5q G5e F5e Eb5q Eb5e D5e | C5q C5q rq D5e C5e | C5q D5e C5e C5q D5e C5e | C5q A5q rq A5e G5e | F#5q F#5e Eb5e D5q D5e C5e | Bb4q Bb4q rh',
      ch: '_ | Gm | Gm | Cm Gm | Cm | D | D | D | Gm' },
    { id: 'gymnopedie', t: 'Gymnopédie No. 1 (opening)', by: 'Erik Satie (1888)', g: 3, sig: 2, ts: [3, 4],
      rh: 'rh. | rh. | rq F#5q A5q | G5q F#5q C#5q | B4q C#5q D5q | A4h. | F#4h.',
      lh: 'G2q B3+D4+F#4h | D2q A3+C#4+F#4h | G2q B3+D4+F#4h | D2q A3+C#4+F#4h | G2q B3+D4+F#4h | D2q A3+C#4+F#4h | G2q B3+D4+F#4h', note: 'left hand as written' },
    { id: 'prelude-in-c', t: 'Prelude in C (opening)', by: 'Johann Sebastian Bach, BWV 846 (1722)', g: 3, sig: 0, ts: [4, 4],
      rh: BACH.map(n => bc(...n)).join(' | '),
      lh: BACH.map(n => bl(n[0], n[1])).join(' | '), note: 'left hand shortened: the held notes are written as short notes' },
    { id: 'moonlight', t: 'Moonlight Sonata (opening)', by: 'Ludwig van Beethoven, Op. 27 No. 2 (1801)', g: 3, sig: 4, ts: [2, 2],
      rh: [
        [1, 2, 3, 4].map(() => tri('G#3', 'C#4', 'E4')).join(' '),
        [1, 2, 3, 4].map(() => tri('G#3', 'C#4', 'E4')).join(' '),
        [tri('A3', 'C#4', 'E4'), tri('A3', 'C#4', 'E4'), tri('A3', 'D4', 'F#4'), tri('A3', 'D4', 'F#4')].join(' '),
        [tri('G#3', 'B#3', 'F#4'), tri('G#3', 'C#4', 'E4'), tri('G#3', 'C#4', 'D#4'), tri('F#3', 'B#3', 'D#4')].join(' ')
      ].join(' | '),
      lh: 'C#2+C#3w | B1+B2w | A1+A2h F#1+F#2h | G#1+G#2w', note: 'left hand as written' }
  ];
})();
