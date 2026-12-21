// Accent Trainer sentence bank (ADR-015). Written by hand, not taken from a corpus.
// Each sentence: [text, focus, focus, ...]. A focus is "word|/IPA/|feature|optional note":
// the word that carries the accent feature the sentence drills, counted double in the score.
// Its tip is the note when given, otherwise the feature's tip. A sentence's features are those of its focus words.
// Rules (checked by score.test.mjs): 5–15 words, no digits (recognisers write numbers, times and prices as digits),
// every focus word is a word of the sentence, every feature has at least 4 sentences.
// Reference accents: fr-FR (Paris), de-DE (Hochdeutsch), en-US (General American), es-ES (Castilian).
(function (root) {
  'use strict';
  var D = {
    fr: {
      name: 'Français', label: 'French', locale: 'fr-FR', accent: 'standard Parisian French',
      features: {
        r: { name: 'French R', tip: 'Make the R at the back of the throat [ʁ], like a soft gargle, with the tongue tip resting behind the lower teeth. Do not roll it and do not use the English R.' },
        nasal: { name: 'Nasal vowels', tip: 'Let the air go through the nose and do not pronounce the n or m. Keep the three apart: [ɑ̃] in "vent", [ɔ̃] in "bon", [ɛ̃] in "vin".' },
        u_ou: { name: 'u vs ou', tip: '"u" [y]: say "i" and round your lips tightly. "ou" [u]: tongue back, lips rounded, as in English "food". Mixing them changes the word (rue / roue).' },
        e_e: { name: 'é vs è', tip: '"é" [e] is closed and tense, smiling lips, no glide. "è", "ê", "ai" [ɛ] are more open, jaw a little lower.' },
        liaison: { name: 'Liaison & linking', tip: 'Link the final consonant to the next word when it starts with a vowel: "les‿amis" [le.z‿a.mi]. The s or x sounds [z], the d sounds [t]. Say the two words as one.' },
        mute: { name: 'Mute e & silent letters', tip: 'Drop the unstressed "e" in everyday speech (samedi [sam.di]) and keep final consonants silent unless they are linked. Do not add an "uh" at the end of words.' },
        rhythm: { name: 'Final stress & even rhythm', tip: 'French gives every syllable the same length and puts a light stress only on the last syllable of a word group. Do not stress the first syllable as in English.' },
        o_eu: { name: 'o and eu', tip: 'Closed [o] (beau) and [ø] (peu) at the end of a syllable; open [ɔ] (porte) and [œ] (peur) before a sounded consonant. Round the lips well for all four.' }
      },
      list: [
        ['Le rat rentre très tard dans sa grande maison.', 'rentre|/ʁɑ̃tʁ/|r', 'tard|/taʁ/|r', 'grande|/ɡʁɑ̃d/|nasal'],
        ['Mon frère a perdu la route de Rouen.', 'frère|/fʁɛʁ/|r', 'route|/ʁut/|u_ou', 'Rouen|/ʁwɑ̃/|r'],
        ['Il faut prendre le train pour Strasbourg ce soir.', 'prendre|/pʁɑ̃dʁ/|r', 'train|/tʁɛ̃/|nasal', 'soir|/swaʁ/|r'],
        ['Je préfère le rouge, mais il préfère le vert.', 'préfère|/pʁe.fɛʁ/|e_e|Closed [e] then open [ɛ]: pré-FÈRE. The two e sounds are different.', 'rouge|/ʁuʒ/|u_ou', 'vert|/vɛʁ/|r'],
        ['Ce grand garçon arrive toujours en retard.', 'garçon|/ɡaʁ.sɔ̃/|nasal', 'toujours|/tu.ʒuʁ/|u_ou', 'retard|/ʁə.taʁ/|r'],
        ['Le vent emporte un bon vin blanc.', 'vent|/vɑ̃/|nasal|"vent" [ɑ̃] (open, mouth wide) is not "vin" [ɛ̃] (lips spread) nor "vont" [ɔ̃] (lips round).', 'vin|/vɛ̃/|nasal', 'bon|/bɔ̃/|nasal'],
        ['Mon oncle mange du pain chaque matin.', 'oncle|/ɔ̃kl/|nasal', 'pain|/pɛ̃/|nasal', 'matin|/ma.tɛ̃/|nasal'],
        ['Nous sommes contents de partir en vacances demain.', 'contents|/kɔ̃.tɑ̃/|nasal|Two different nasals: [ɔ̃] then [ɑ̃]. No n sound at all.', 'vacances|/va.kɑ̃s/|nasal'],
        ['Un enfant chante une chanson longue et lente.', 'chanson|/ʃɑ̃.sɔ̃/|nasal', 'longue|/lɔ̃ɡ/|nasal', 'lente|/lɑ̃t/|nasal'],
        ['Tu as vu la roue de la voiture?', 'vu|/vy/|u_ou', 'roue|/ʁu/|u_ou|"roue" [ʁu] (wheel) vs "rue" [ʁy] (street): only the lips and tongue change.', 'voiture|/vwa.tyʁ/|u_ou'],
        ['Le livre est dessus, pas dessous.', 'dessus|/də.sy/|u_ou|"dessus" [y] (on top) vs "dessous" [u] (underneath): a classic trap.', 'dessous|/də.su/|u_ou'],
        ['Il a voulu tout lire avant la fin du mois.', 'voulu|/vu.ly/|u_ou|First syllable [u], second [y]: vou-LU.', 'tout|/tu/|u_ou', 'fin|/fɛ̃/|nasal'],
        ['Toute la rue écoute la musique du bus.', 'rue|/ʁy/|u_ou', 'écoute|/e.kut/|u_ou', 'musique|/my.zik/|u_ou'],
        ["J'ai été très étonné par cette fête.", 'été|/e.te/|e_e', 'étonné|/e.tɔ.ne/|e_e', 'fête|/fɛt/|e_e'],
        ['Mon père préfère le café au lait.', 'père|/pɛʁ/|e_e', 'café|/ka.fe/|e_e', 'lait|/lɛ/|e_e'],
        ['Elle achète des pêches et des poires.', 'achète|/a.ʃɛt/|e_e', 'pêches|/pɛʃ/|e_e', 'poires|/pwaʁ/|r'],
        ['Le bébé est né en été, près de la mer.', 'bébé|/be.be/|e_e', 'près|/pʁɛ/|e_e', 'mer|/mɛʁ/|e_e'],
        ['Cette année, la neige est arrivée en décembre.', 'neige|/nɛʒ/|e_e', 'arrivée|/a.ʁi.ve/|e_e', 'décembre|/de.sɑ̃bʁ/|nasal'],
        ['Les enfants ont un ami anglais.', 'enfants|/le.z‿ɑ̃.fɑ̃/|liaison|Link "les‿enfants" with a [z]: le-zan-fan.', 'ami|/œ̃.n‿a.mi/|liaison|Link "un‿ami" with an [n]: un-na-mi.'],
        ['Nous avons trois petits amis italiens.', 'avons|/nu.z‿a.vɔ̃/|liaison', 'amis|/pə.ti.z‿a.mi/|liaison'],
        ["C'est un grand homme, très aimable.", 'homme|/ɡʁɑ̃.t‿ɔm/|liaison|In liaison the d of "grand" sounds [t]: gran-t‿homme.', 'aimable|/tʁɛ.z‿ɛ.mabl/|liaison'],
        ['Ils arrivent dans un petit hôtel.', 'arrivent|/il.z‿a.ʁiv/|liaison|"-ent" of the verb is silent: [a.ʁiv].', 'hôtel|/pə.ti.t‿o.tɛl/|liaison'],
        ['Elle habite avec une amie à Avignon.', 'habite|/ɛ.l‿a.bit/|liaison|Enchaînement: the l of "elle" starts the next syllable, e-la-bite.', 'amie|/y.n‿a.mi/|liaison'],
        ['Je ne sais pas ce que tu veux.', 'ne|/n(ə)/|mute|In everyday speech the e of "je" falls: [ʒən sɛ pa].', 'veux|/vø/|o_eu'],
        ['Samedi, nous allons acheter des petits gâteaux.', 'Samedi|/sam.di/|mute|Two syllables only: sam-di.', 'acheter|/aʃ.te/|mute', 'gâteaux|/ɡa.to/|o_eu'],
        ['Le temps est froid et le chat dort.', 'temps|/tɑ̃/|mute|The p and s are silent: [tɑ̃].', 'froid|/fʁwa/|mute', 'dort|/dɔʁ/|mute'],
        ['Il y a beaucoup de bruit dans ce petit restaurant.', 'beaucoup|/bo.ku/|mute', 'bruit|/bʁɥi/|mute', 'petit|/pə.ti/|mute'],
        ['Elle prend toujours le même chemin.', 'chemin|/ʃmɛ̃/|mute|The e of "che-" usually falls: [ʃmɛ̃].', 'même|/mɛm/|mute'],
        ['Excusez-moi, où se trouve la bibliothèque municipale?', 'bibliothèque|/bi.bli.jɔ.tɛk/|rhythm|Even syllables, light stress on the last: bi-bli-o-THÈQUE.', 'municipale|/my.ni.si.pal/|rhythm'],
        ["L'université organise une conférence internationale.", 'université|/y.ni.vɛʁ.si.te/|rhythm', 'internationale|/ɛ̃.tɛʁ.na.sjɔ.nal/|rhythm|Five equal syllables, stress the last: in-ter-na-tio-NALE.'],
        ['Le restaurant est fermé pendant les vacances.', 'restaurant|/ʁɛs.to.ʁɑ̃/|rhythm|Not RES-taurant as in English: res-tau-RANT.', 'fermé|/fɛʁ.me/|e_e'],
        ['Mon appartement est au troisième étage.', 'appartement|/a.paʁ.tə.mɑ̃/|rhythm', 'troisième|/tʁwa.zjɛm/|rhythm'],
        ['La photographie de Caroline est magnifique.', 'photographie|/fɔ.tɔ.ɡʁa.fi/|rhythm', 'magnifique|/ma.ɲi.fik/|rhythm'],
        ['Il fait beau, mais il pleut un peu.', 'beau|/bo/|o_eu', 'pleut|/plø/|o_eu', 'peu|/pø/|o_eu'],
        ["J'ai peur de ce grand bœuf aux yeux bleus.", 'peur|/pœʁ/|o_eu|Open [œ] before the R: peur. Closed [ø] at the end: bleus.', 'bœuf|/bœf/|o_eu', 'bleus|/blø/|o_eu'],
        ['Paul a posé sa belle robe sur la chaise.', 'Paul|/pɔl/|o_eu', 'posé|/po.ze/|o_eu', 'robe|/ʁɔb/|o_eu'],
        ['Ma sœur ouvre la porte à deux amis.', 'sœur|/sœʁ/|o_eu', 'porte|/pɔʁt/|o_eu', 'deux|/dø/|o_eu'],
        ['Ce gros vélo jaune coûte trop cher.', 'gros|/ɡʁo/|o_eu', 'jaune|/ʒon/|o_eu|"au" is a closed, tightly rounded [o]: jaune (yellow). Do not open it to [œ], which gives jeune (young).', 'trop|/tʁo/|o_eu'],
        ["Le poisson n'est pas un poison.", 'poisson|/pwa.sɔ̃/|nasal|Double s = [s]: poisson (fish). One s between vowels = [z]: poison. End both with the nasal [ɔ̃].', 'poison|/pwa.zɔ̃/|nasal'],
        ['Pierre trouve que le russe est une langue difficile.', 'Pierre|/pjɛʁ/|r', 'russe|/ʁys/|u_ou', 'langue|/lɑ̃ɡ/|nasal'],
        ['Il roule doucement vers la tour.', 'roule|/ʁul/|u_ou', 'doucement|/dus.mɑ̃/|mute', 'tour|/tuʁ/|u_ou']
      ]
    },
    de: {
      name: 'Deutsch', label: 'German', locale: 'de-DE', accent: 'standard High German (Hochdeutsch)',
      features: {
        ich_ach: { name: 'ich-Laut & ach-Laut', tip: 'After a, o, u, au: "ch" is [x], rough at the back (Buch). Everywhere else, and in final "-ig": [ç], a whispered "y" with the tongue high at the front (ich). Never [k] or "sh".' },
        umlaut: { name: 'ü and ö', tip: 'ü: say "i" and round your lips. ö: say "e" and round your lips. The tongue stays forward; only the lips move.' },
        length: { name: 'Long vs short vowels', tip: 'A doubled vowel, vowel + h or "ie" is long and tense (Staat, Sohn, Miete). A vowel before a double consonant is short and relaxed (Stadt, Bonn, bitte). Length changes the word.' },
        devoicing: { name: 'Final devoicing', tip: 'At the end of a word or syllable, b, d, g are said p, t, k: Hund [hʊnt], Tag [taːk], gelb [ɡɛlp].' },
        r_voc: { name: 'Vocalised R (-er)', tip: 'Final "-er" is a short open [ɐ], close to "uh": Vater [ˈfaːtɐ]. After a long vowel, r also becomes [ɐ̯]: hier [hiːɐ̯]. No English or rolled R here.' },
        stress: { name: 'Word & compound stress', tip: 'German stresses the first syllable of most words and the first part of compounds (BAHNhof, KRANkenhaus). Prefixes be-, ge-, er-, ver-, zer- are never stressed; loanwords in -ität, -ion stress the end.' },
        glottal: { name: 'Glottal stop', tip: 'A word starting with a vowel begins with a short catch in the throat [ʔ] and is not linked to the previous word: "am Abend" [ʔam ˈʔaːbn̩t], never "a-ma-bend".' },
        cons: { name: 'z, sp/st, w, v', tip: '"z" and "tz" are [ts]. "sp" and "st" at the start of a word or word part are [ʃp], [ʃt]. "w" is [v]. "v" is usually [f]. Initial "s" before a vowel is a voiced [z].' }
      },
      list: [
        ['Ich möchte noch ein Stück Kuchen.', 'Ich|/ɪç/|ich_ach', 'möchte|/ˈmœçtə/|umlaut', 'Kuchen|/ˈkuːxn̩/|ich_ach|After u: the back [x] sound, not [k] and not [ç].'],
        ['Vor der Kirche steht ein Kirschbaum.', 'Kirche|/ˈkɪʁçə/|ich_ach|"Kirche" (church) has [ç]; "Kirsche" (cherry) has [ʃ]. Do not mix them.', 'Kirschbaum|/ˈkɪʁʃbaʊ̯m/|cons'],
        ['Mein Nachbar lacht nicht über diese Geschichte.', 'Nachbar|/ˈnaxbaːɐ̯/|ich_ach', 'lacht|/laxt/|ich_ach', 'nicht|/nɪçt/|ich_ach', 'Geschichte|/ɡəˈʃɪçtə/|ich_ach'],
        ['Das Mädchen sucht ein billiges Buch.', 'Mädchen|/ˈmɛːtçən/|ich_ach', 'sucht|/zuːxt/|ich_ach', 'Buch|/buːx/|ich_ach'],
        ['Wir fahren auch nächste Woche nach München.', 'auch|/aʊ̯x/|ich_ach', 'nächste|/ˈnɛːçstə/|ich_ach', 'München|/ˈmʏnçn̩/|umlaut'],
        ['Es ist schön, dass du schon hier bist.', 'schön|/ʃøːn/|umlaut|"schön" [øː] (beautiful) with rounded lips and the tongue forward; "schon" [oː] (already) with the tongue back.', 'schon|/ʃoːn/|umlaut'],
        ['Die Tür zur Küche ist offen.', 'Tür|/tyːɐ̯/|umlaut', 'Küche|/ˈkʏçə/|umlaut'],
        ['Fünf müde Vögel sitzen auf dem Dach.', 'Fünf|/fʏnf/|umlaut', 'müde|/ˈmyːdə/|umlaut', 'Vögel|/ˈføːɡl̩/|umlaut', 'Dach|/dax/|ich_ach'],
        ['Ich höre gern Musik, wenn ich früh aufstehe.', 'höre|/ˈhøːʁə/|umlaut', 'früh|/fʁyː/|umlaut', 'aufstehe|/ˈaʊ̯fˌʃteːə/|cons'],
        ['Die Brüder öffnen jetzt die Tür.', 'Brüder|/ˈbʁyːdɐ/|umlaut', 'öffnen|/ˈʔœfnən/|glottal|Start "öffnen" fresh with a catch in the throat, then a short rounded [œ].'],
        ['Der Staat baut eine neue Stadt am Meer.', 'Staat|/ʃtaːt/|length|Long [aː] in "Staat" (state), short [a] in "Stadt" (town).', 'Stadt|/ʃtat/|length', 'Meer|/meːɐ̯/|length'],
        ['Mein Sohn wohnt jetzt in Bonn.', 'Sohn|/zoːn/|length', 'wohnt|/voːnt/|length', 'Bonn|/bɔn/|length|Short, open [ɔ] before the double n.'],
        ['Bitte bieten Sie mir einen Platz im Bus an.', 'Bitte|/ˈbɪtə/|length|Short [ɪ] in "bitte", long [iː] in "bieten".', 'bieten|/ˈbiːtn̩/|length'],
        ['Die Miete für die Wohnung ist sehr hoch.', 'Miete|/ˈmiːtə/|length', 'sehr|/zeːɐ̯/|length', 'hoch|/hoːx/|ich_ach'],
        ['Ein Kamm und ein Kahn liegen am Fluss.', 'Kamm|/kam/|length', 'Kahn|/kaːn/|length', 'Fluss|/flʊs/|length'],
        ['Der Hund läuft jeden Tag durch den Wald.', 'Hund|/hʊnt/|devoicing', 'Tag|/taːk/|devoicing', 'Wald|/valt/|devoicing'],
        ['Das Kleid ist gelb und der Hut ist rund.', 'Kleid|/klaɪ̯t/|devoicing', 'gelb|/ɡɛlp/|devoicing', 'rund|/ʁʊnt/|devoicing'],
        ['Er sagt, sein Rad liegt im Zug.', 'sagt|/zaːkt/|devoicing', 'Rad|/ʁaːt/|devoicing', 'Zug|/tsuːk/|cons'],
        ['Im Herbst wird das Laub bunt.', 'Herbst|/hɛʁpst/|devoicing', 'Laub|/laʊ̯p/|devoicing', 'wird|/vɪʁt/|devoicing'],
        ['Unser Kind ist sehr klug.', 'Kind|/kɪnt/|devoicing', 'klug|/kluːk/|devoicing', 'Unser|/ˈʔʊnzɐ/|r_voc'],
        ['Mein Bruder wohnt hier in der Nähe.', 'Bruder|/ˈbʁuːdɐ/|r_voc', 'hier|/hiːɐ̯/|r_voc', 'Nähe|/ˈnɛːə/|length'],
        ['Meine Mutter und mein Vater arbeiten immer zusammen.', 'Mutter|/ˈmʊtɐ/|r_voc', 'Vater|/ˈfaːtɐ/|r_voc|The V is [f] and the ending is [ɐ]: FAA-tuh.', 'immer|/ˈɪmɐ/|r_voc', 'zusammen|/tsuˈzamən/|cons'],
        ['Der Lehrer liest ein Buch über Tiere.', 'Lehrer|/ˈleːʁɐ/|r_voc', 'über|/ˈyːbɐ/|umlaut'],
        ['Im Winter wird es früher dunkel.', 'Winter|/ˈvɪntɐ/|r_voc', 'früher|/ˈfʁyːɐ/|r_voc'],
        ['Wer war gestern Abend hier?', 'Wer|/veːɐ̯/|r_voc', 'gestern|/ˈɡɛstɐn/|r_voc', 'Abend|/ˈʔaːbn̩t/|glottal'],
        ['Der Bahnhof liegt neben dem Krankenhaus.', 'Bahnhof|/ˈbaːnhoːf/|stress', 'Krankenhaus|/ˈkʁaŋkn̩haʊ̯s/|stress'],
        ['Die Universität bietet viele Fremdsprachenkurse an.', 'Universität|/univɛʁziˈtɛːt/|stress|Words in -ität stress the last syllable: u-ni-ver-si-TÄT.', 'Fremdsprachenkurse|/ˈfʁɛmtʃpʁaːxn̩ˌkʊʁzə/|stress'],
        ['Wir haben das Fenster schon aufgemacht.', 'aufgemacht|/ˈaʊ̯fɡəmaxt/|stress|A separable prefix takes the stress: AUF-ge-macht.', 'Fenster|/ˈfɛnstɐ/|stress'],
        ['Der Kühlschrank in der Küche ist kaputt.', 'Kühlschrank|/ˈkyːlʃʁaŋk/|stress', 'kaputt|/kaˈpʊt/|stress'],
        ['Er hat die Telefonnummer schon wieder vergessen.', 'Telefonnummer|/teleˈfoːnˌnʊmɐ/|stress', 'vergessen|/fɛɐ̯ˈɡɛsn̩/|stress|"ver-" is never stressed: ver-GES-sen.'],
        ['Am Abend essen alle in einem alten Haus.', 'Abend|/ˈʔaːbn̩t/|glottal', 'essen|/ˈʔɛsn̩/|glottal', 'alten|/ˈʔaltn̩/|glottal'],
        ['Er ist oft in Italien unterwegs.', 'oft|/ʔɔft/|glottal', 'Italien|/ʔiˈtaːli̯ən/|glottal', 'unterwegs|/ʔʊntɐˈveːks/|glottal'],
        ['Die Oper beginnt am Abend in Ulm.', 'Oper|/ˈʔoːpɐ/|glottal', 'Ulm|/ʔʊlm/|glottal'],
        ['Wir erinnern uns gern an unseren Urlaub.', 'erinnern|/ʔɛɐ̯ˈʔɪnɐn/|glottal', 'Urlaub|/ˈʔuːɐ̯laʊ̯p/|glottal'],
        ['Die Zeit im Zug ist zu kurz.', 'Zeit|/tsaɪ̯t/|cons', 'Zug|/tsuːk/|cons', 'zu|/tsuː/|cons'],
        ['Wir spielen am Sonntag im Stadion Fußball.', 'spielen|/ˈʃpiːlən/|cons', 'Stadion|/ˈʃtaːdi̯ɔn/|cons', 'Sonntag|/ˈzɔntaːk/|cons|Initial s before a vowel is voiced [z]: ZONN-taak.'],
        ['Warum wartet Werner so lange im Wagen?', 'Warum|/vaˈʁʊm/|cons', 'Werner|/ˈvɛʁnɐ/|cons', 'Wagen|/ˈvaːɡn̩/|cons'],
        ['Der Spaziergang durch die Straße war schön.', 'Spaziergang|/ʃpaˈtsiːɐ̯ɡaŋ/|cons', 'Straße|/ˈʃtʁaːsə/|cons'],
        ['Viele Vögel fliegen im Winter nach Süden.', 'Viele|/ˈfiːlə/|cons', 'Vögel|/ˈføːɡl̩/|umlaut', 'Süden|/ˈzyːdn̩/|umlaut'],
        ['Die Katze sitzt jetzt auf dem Platz.', 'Katze|/ˈkatsə/|cons', 'sitzt|/zɪtst/|cons', 'Platz|/plats/|cons']
      ]
    },
    en: {
      name: 'English (US)', label: 'English', locale: 'en-US', accent: 'General American',
      features: {
        th: { name: 'th sounds', tip: 'Tongue tip lightly between the teeth, then blow: [θ] unvoiced (think), [ð] voiced (this). Not s, z, t, d or f.' },
        schwa: { name: 'Schwa & weak forms', tip: 'Unstressed syllables and small words (to, for, of, a, can) shrink to a quick, relaxed [ə]. Saying them in full sounds foreign and breaks the rhythm.' },
        stress: { name: 'Word stress', tip: 'Every long word has one strong syllable: louder, longer, higher. Stress moves inside word families (PHOtograph, phoTOgrapher) and between noun and verb (REcord / reCORD).' },
        rhythm: { name: 'Sentence stress & rhythm', tip: 'Stress the content words (nouns, main verbs, adjectives) and squeeze the small words between them. English rhythm is a beat on the stresses, not on every syllable.' },
        flap: { name: 'Flapped T', tip: 'Between vowels, when the next syllable is unstressed, American t becomes a quick tap [ɾ] like a light d: water [ˈwɑɾɚ], city [ˈsɪɾi].' },
        r: { name: 'American R', tip: 'Curl the tongue tip back without touching the roof of the mouth, lips a little rounded. Pronounce every r, also at the end of words and before consonants (car, turned).' },
        vowels: { name: 'Long vs short vowels', tip: 'Keep the pairs apart: [iː] sheep / [ɪ] ship, [uː] boot / [ʊ] foot, [æ] man (mouth wide) / [ɛ] men. Length and tension change the word.' },
        endings: { name: '-ed, -s & final consonants', tip: '-ed is [t] after voiceless sounds (walked), [d] after voiced (cleaned), [ɪd] after t/d (wanted). -s is [s], [z] or [ɪz]. Never drop the last consonant or add a vowel after it.' },
        vw: { name: 'v vs w', tip: '[v]: upper teeth on the lower lip, voiced (very, vest). [w]: rounded lips, no teeth (west, wine). Mixing them changes the word.' }
      },
      list: [
        ['I think these three things are worth it.', 'think|/θɪŋk/|th', 'these|/ðiːz/|th|Voiced [ð]: the tongue between the teeth and the voice on.', 'three|/θɹiː/|th', 'worth|/wɝθ/|th'],
        ['My mother and father both enjoy the weather.', 'mother|/ˈmʌðɚ/|th', 'both|/boʊθ/|th', 'weather|/ˈwɛðɚ/|th'],
        ['They thanked their teacher on Thursday.', 'thanked|/θæŋkt/|th', 'Thursday|/ˈθɝzdeɪ/|th', 'their|/ðɛɹ/|th'],
        ['Is this the path to the theater?', 'path|/pæθ/|th', 'theater|/ˈθiːəɾɚ/|th', 'this|/ðɪs/|th'],
        ['I want to go to the bank for a couple of minutes.', 'to|/tə/|schwa|Weak form: "to" is [tə] before a consonant, not "too".', 'for|/fɚ/|schwa', 'of|/əv/|schwa'],
        ['Can you give me a banana and a lemon?', 'banana|/bəˈnænə/|schwa|Only the middle syllable is full: buh-NAN-uh.', 'lemon|/ˈlɛmən/|schwa', 'Can|/kən/|schwa'],
        ['The President made an important decision today.', 'President|/ˈpɹɛzɪdənt/|schwa', 'decision|/dɪˈsɪʒən/|schwa', 'today|/təˈdeɪ/|schwa'],
        ['What was the name of the station?', 'was|/wəz/|schwa', 'station|/ˈsteɪʃən/|schwa'],
        ['Please record the meeting, and keep the record safe.', 'record|/ɹɪˈkɔɹd/ ~ /ˈɹɛkɚd/|stress|Verb: reCORD [ɹɪˈkɔɹd]. Noun: REcord [ˈɹɛkɚd]. The stress shows which one you mean.'],
        ['They will present a photograph at the conference.', 'present|/pɹɪˈzɛnt/|stress|Verb: preSENT. The noun is PREsent.', 'photograph|/ˈfoʊɾəˌɡɹæf/|stress', 'conference|/ˈkɑnfɚəns/|stress'],
        ['A photographer took a photograph of the hotel.', 'photographer|/fəˈtɑɡɹəfɚ/|stress|The stress moves: PHOtograph but phoTOgrapher.', 'hotel|/hoʊˈtɛl/|stress'],
        ['Economics is a difficult subject at university.', 'Economics|/ˌɛkəˈnɑmɪks/|stress', 'difficult|/ˈdɪfɪkəlt/|stress', 'university|/ˌjunəˈvɝsəɾi/|stress'],
        ['The comfortable hotel is near the museum.', 'comfortable|/ˈkʌmftɚbəl/|stress|Three syllables, stress on the first: KUMF-ter-bul.', 'museum|/mjuˈziəm/|stress'],
        ["I didn't say she stole my money.", 'stole|/stoʊl/|rhythm', 'money|/ˈmʌni/|rhythm', 'say|/seɪ/|rhythm'],
        ['Can you tell me where I can buy a ticket?', 'tell|/tɛl/|rhythm', 'buy|/baɪ/|rhythm', 'ticket|/ˈtɪkɪt/|rhythm'],
        ["It's the best coffee in the whole city.", 'best|/bɛst/|rhythm', 'whole|/hoʊl/|rhythm', 'city|/ˈsɪɾi/|flap'],
        ["I'd like a cup of tea and a piece of cake.", 'cup|/kʌp/|rhythm', 'piece|/piːs/|vowels', 'cake|/keɪk/|rhythm'],
        ['Put a little water in the bottle, please.', 'little|/ˈlɪɾəl/|flap', 'water|/ˈwɑɾɚ/|flap', 'bottle|/ˈbɑɾəl/|flap'],
        ['My sister bought a better computer on Saturday.', 'better|/ˈbɛɾɚ/|flap', 'computer|/kəmˈpjuɾɚ/|flap', 'Saturday|/ˈsæɾɚdeɪ/|flap'],
        ['Get it out of the city by eight.', 'Get|/ɡɛɾ/|flap|Before a vowel, "get it" links with a tap: GEH-dit.', 'city|/ˈsɪɾi/|flap', 'out|/aʊɾ/|flap'],
        ['We ate pizza and potatoes at a party.', 'potatoes|/pəˈteɪɾoʊz/|flap', 'party|/ˈpɑɹɾi/|flap'],
        ['The car turned right at the corner.', 'car|/kɑɹ/|r', 'turned|/tɝnd/|r', 'corner|/ˈkɔɹnɚ/|r'],
        ['Her brother works for a large firm in Rochester.', 'brother|/ˈbɹʌðɚ/|r', 'works|/wɝks/|r', 'large|/lɑɹdʒ/|r', 'firm|/fɝm/|r'],
        ['Robert really prefers the river in the morning.', 'really|/ˈɹiəli/|r', 'river|/ˈɹɪvɚ/|r', 'morning|/ˈmɔɹnɪŋ/|r'],
        ['Are you sure the store is far from here?', 'sure|/ʃʊɹ/|r', 'store|/stɔɹ/|r', 'far|/fɑɹ/|r', 'here|/hɪɹ/|r'],
        ["Don't sit in that seat, it's wet.", 'sit|/sɪt/|vowels|Short, relaxed [ɪ] in "sit"; long, tense [iː] in "seat".', 'seat|/siːt/|vowels', 'wet|/wɛt/|vowels'],
        ['He left the ship to look at the sheep.', 'ship|/ʃɪp/|vowels', 'sheep|/ʃiːp/|vowels', 'look|/lʊk/|vowels'],
        ['Luke pulled the boot off his foot.', 'pulled|/pʊld/|vowels', 'boot|/buːt/|vowels|Long [uː] in "boot", short [ʊ] in "foot".', 'foot|/fʊt/|vowels'],
        ['That man sat on the bed in the back.', 'man|/mæn/|vowels|[æ]: open the mouth wide, between "a" and "e". "men" is [ɛ].', 'bed|/bɛd/|vowels', 'back|/bæk/|vowels'],
        ['We will leave, but we live here in winter.', 'leave|/liːv/|vowels', 'live|/lɪv/|vowels'],
        ['She walked and talked and laughed all day.', 'walked|/wɔkt/|endings|"-ed" after k is a plain [t]: walkt, not walk-ed.', 'talked|/tɔkt/|endings', 'laughed|/læft/|endings'],
        ["He wanted to visit his friends' houses.", 'wanted|/ˈwɑntɪd/|endings', 'friends|/fɹɛndz/|endings', 'houses|/ˈhaʊzɪz/|endings'],
        ['My dog barks when the cats play in the yard.', 'barks|/bɑɹks/|endings', 'cats|/kæts/|endings', 'dog|/dɔɡ/|endings'],
        ['They opened the boxes and cleaned the glasses.', 'opened|/ˈoʊpənd/|endings', 'boxes|/ˈbɑksɪz/|endings', 'cleaned|/kliːnd/|endings'],
        ['We visited a very windy village in Virginia.', 'visited|/ˈvɪzɪɾɪd/|vw', 'very|/ˈvɛɹi/|vw', 'windy|/ˈwɪndi/|vw', 'village|/ˈvɪlɪdʒ/|vw'],
        ['William wears a warm vest in winter.', 'William|/ˈwɪljəm/|vw', 'warm|/wɔɹm/|vw', 'vest|/vɛst/|vw|"vest" with teeth on the lip; "west" with rounded lips only.'],
        ['Which wine would you love with dinner?', 'Which|/wɪtʃ/|vw', 'wine|/waɪn/|vw|"wine" [w] vs "vine" [v].', 'love|/lʌv/|vw'],
        ['The van went west over the valley.', 'van|/væn/|vw', 'went|/wɛnt/|vw', 'west|/wɛst/|vw', 'valley|/ˈvæli/|vw'],
        ['Thank you, the weather was wonderful.', 'Thank|/θæŋk/|th', 'weather|/ˈwɛðɚ/|th', 'wonderful|/ˈwʌndɚfəl/|schwa'],
        ['The birds were sitting on the old water tower.', 'birds|/bɝdz/|r', 'water|/ˈwɑɾɚ/|flap', 'tower|/ˈtaʊɚ/|r']
      ]
    },
    es: {
      name: 'Español (España)', label: 'Spanish', locale: 'es-ES', accent: 'Castilian Spanish (Spain)',
      features: {
        rr: { name: 'Tapped vs trilled R', tip: 'Single r between vowels is one quick tap [ɾ] (pero). "rr", and r at the start of a word or after l, n, s, is a trill [r] with several taps (perro, Roberto, Enrique).' },
        theta: { name: 'Castilian θ (z, ce, ci)', tip: 'In Spain "z" and "c" before e or i are [θ], the English "th" in "think": tongue tip between the teeth. Using [s] sounds Latin American.' },
        jota: { name: 'Jota', tip: '"j", and "g" before e or i, is [x]: a strong rough sound at the back of the mouth, like German "Bach". Not an English h.' },
        soft: { name: 'Soft b, d, g', tip: 'Between vowels (and after most consonants), b/v, d and g are soft: the lips or tongue almost touch and let the air through. Lado [ˈlaðo] sounds close to English "this".' },
        vowels: { name: 'Pure vowels', tip: 'Spanish has five short, pure vowels: a e i o u. Do not glide (no "ay" for e, no "ow" for o) and do not reduce unstressed vowels to "uh".' },
        palatal: { name: 'ñ, ll and y', tip: '"ñ" is [ɲ], like "ny" in "canyon" as one sound. "ll" and "y" are [ʝ], like a slightly stronger y in "yes" (most of Spain).' },
        stress: { name: 'Stress & written accents', tip: 'A written accent marks the stressed syllable (teLÉfono). Without one, words ending in a vowel, n or s stress the next-to-last syllable; others stress the last. Stress can change the meaning (hablo / habló).' },
        rhythm: { name: 'Syllable rhythm & linking', tip: 'Every syllable gets about the same length (pa-ta-tas). Link vowels across words into one syllable (sinalefa): "mi‿amigo", "te‿espero".' }
      },
      list: [
        ['El perro de Roberto corre por la carretera.', 'perro|/ˈpero/|rr|Trill the double r: "perro" (dog). A single tap gives "pero" (but).', 'Roberto|/roˈβeɾto/|rr', 'corre|/ˈkore/|rr', 'carretera|/kareˈteɾa/|rr'],
        ['Pero ese carro rojo es muy caro.', 'Pero|/ˈpeɾo/|rr', 'carro|/ˈkaro/|rr|"carro" (car) is trilled, "caro" (expensive) is tapped.', 'caro|/ˈkaɾo/|rr', 'rojo|/ˈroxo/|jota'],
        ['Ramón quiere una guitarra para su cumpleaños.', 'Ramón|/raˈmon/|rr', 'guitarra|/ɡiˈtara/|rr', 'cumpleaños|/kumpleˈaɲos/|palatal'],
        ['Enrique compró arroz en el mercado.', 'Enrique|/enˈrike/|rr|After n the r is trilled: en-RRI-que.', 'arroz|/aˈroθ/|theta', 'mercado|/meɾˈkaðo/|soft'],
        ['Ahora tengo hambre y quiero cenar temprano.', 'Ahora|/aˈoɾa/|rr', 'quiero|/ˈkjeɾo/|rr', 'temprano|/temˈpɾano/|rr'],
        ['Necesito cinco cervezas para la cena.', 'Necesito|/neθeˈsito/|theta|Castilian: ne-THE-si-to; only the c is [θ], the s stays [s].', 'cinco|/ˈθiŋko/|theta', 'cervezas|/θeɾˈβeθas/|theta', 'cena|/ˈθena/|theta'],
        ['La plaza está cerca del centro de la ciudad.', 'plaza|/ˈplaθa/|theta', 'cerca|/ˈθeɾka/|theta', 'ciudad|/θjuˈðað/|soft'],
        ['El zapato azul es demasiado grande para Cecilia.', 'zapato|/θaˈpato/|theta', 'azul|/aˈθul/|theta', 'Cecilia|/θeˈθilja/|theta'],
        ['Hace mucho frío en el cine en diciembre.', 'Hace|/ˈaθe/|theta', 'cine|/ˈθine/|theta', 'diciembre|/diˈθjembɾe/|theta'],
        ['Gracias por la cerveza, estaba deliciosa.', 'Gracias|/ˈɡɾaθjas/|theta', 'cerveza|/θeɾˈβeθa/|theta', 'deliciosa|/deliˈθjosa/|theta'],
        ['Mi hijo juega con el gato en el jardín.', 'hijo|/ˈixo/|jota', 'juega|/ˈxweɣa/|jota', 'jardín|/xaɾˈðin/|stress'],
        ['La gente joven viaja mucho en julio.', 'gente|/ˈxente/|jota', 'joven|/ˈxoβen/|jota', 'viaja|/ˈbjaxa/|jota', 'julio|/ˈxuljo/|jota'],
        ['El general trabaja muy lejos de su familia.', 'general|/xeneˈɾal/|jota', 'trabaja|/tɾaˈβaxa/|jota', 'lejos|/ˈlexos/|jota'],
        ['Me gusta el jamón con ajo y aceite.', 'jamón|/xaˈmon/|jota', 'ajo|/ˈaxo/|jota', 'aceite|/aˈθejte/|theta'],
        ['Jorge dibuja un paisaje del extranjero.', 'Jorge|/ˈxoɾxe/|jota', 'paisaje|/pajˈsaxe/|jota', 'extranjero|/ekstɾanˈxeɾo/|jota'],
        ['Todos los sábados vamos al mercado de Madrid.', 'Todos|/ˈtoðos/|soft', 'sábados|/ˈsaβaðos/|soft', 'Madrid|/maˈðɾið/|soft'],
        ['Mi abuelo bebe agua fría de la nevera.', 'abuelo|/aˈβwelo/|soft', 'bebe|/ˈbeβe/|soft|First b after a pause is hard [b], the second between vowels is soft [β].', 'agua|/ˈaɣwa/|soft', 'nevera|/neˈβeɾa/|soft'],
        ['El lago es grande y está al lado de la ciudad.', 'lago|/ˈlaɣo/|soft', 'lado|/ˈlaðo/|soft'],
        ['¿Has cerrado ya la puerta del baño?', 'cerrado|/θeˈraðo/|rr', 'baño|/ˈbaɲo/|palatal'],
        ['La verdad es que la comida estaba buenísima.', 'verdad|/beɾˈðað/|soft', 'comida|/koˈmiða/|soft', 'buenísima|/bweˈnisima/|stress'],
        ['No sé dónde está el hotel.', 'No|/no/|vowels|A short, pure [o]: no glide towards u as in English "no".', 'hotel|/oˈtel/|vowels', 'dónde|/ˈdonde/|stress'],
        ['Mi amigo Pablo come pasta todos los días.', 'Pablo|/ˈpaβlo/|vowels', 'pasta|/ˈpasta/|vowels|Both a are the same open [a]; do not reduce the second to "uh".', 'come|/ˈkome/|vowels'],
        ['Me encanta ese café que está en la esquina.', 'Me|/me/|vowels|Pure [e], not "may".', 'ese|/ˈese/|vowels', 'esquina|/esˈkina/|vowels'],
        ['Uno, dos, tres: ya podemos empezar la reunión.', 'Uno|/ˈuno/|vowels', 'reunión|/re.uˈnjon/|vowels', 'empezar|/empeˈθaɾ/|theta'],
        ['Lola y Paco toman un taxi a casa.', 'Lola|/ˈlola/|vowels', 'Paco|/ˈpako/|vowels', 'toman|/ˈtoman/|vowels'],
        ['Mañana llueve en la montaña.', 'Mañana|/maˈɲana/|palatal', 'llueve|/ˈʝweβe/|palatal', 'montaña|/monˈtaɲa/|palatal'],
        ['Yo llamo a la señora que vive en la calle Mayor.', 'llamo|/ˈʝamo/|palatal', 'señora|/seˈɲoɾa/|palatal', 'calle|/ˈkaʝe/|palatal'],
        ['El niño lleva una toalla amarilla.', 'niño|/ˈniɲo/|palatal', 'lleva|/ˈʝeβa/|palatal', 'toalla|/toˈaʝa/|palatal', 'amarilla|/amaˈɾiʝa/|palatal'],
        ['Ayer compré una paella en la playa.', 'Ayer|/aˈʝeɾ/|palatal', 'paella|/paˈeʝa/|palatal', 'playa|/ˈplaʝa/|palatal'],
        ['El médico habló con el público después de la película.', 'médico|/ˈmeðiko/|stress', 'público|/ˈpuβliko/|stress', 'película|/peˈlikula/|stress'],
        ['Yo hablo español, pero ayer él habló francés.', 'hablo|/ˈaβlo/|stress|HA-blo (I speak) vs ha-BLÓ (he spoke): only the stress changes.', 'habló|/aˈβlo/|stress', 'francés|/fɾanˈθes/|theta'],
        ['Ese árbol es más fácil de dibujar.', 'árbol|/ˈaɾβol/|stress', 'fácil|/ˈfaθil/|stress', 'dibujar|/diβuˈxaɾ/|jota'],
        ['La canción del autobús es fantástica.', 'canción|/kanˈθjon/|stress', 'autobús|/awtoˈβus/|stress', 'fantástica|/fanˈtastika/|stress'],
        ['El teléfono está en la mesa de la habitación.', 'teléfono|/teˈlefono/|stress', 'habitación|/aβitaˈθjon/|stress', 'mesa|/ˈmesa/|stress'],
        ['Mi hermano y yo vamos a Andalucía en agosto.', 'Andalucía|/andaluˈθi.a/|rhythm|Link the vowels: "vamos‿a‿Andalucía" flows as one line, with stress on CÍ.', 'agosto|/aˈɣosto/|rhythm', 'hermano|/eɾˈmano/|rhythm'],
        ['Te espero en la entrada de este hotel.', 'espero|/tesˈpeɾo/|rhythm|Sinalefa: "te‿espero" is said as three syllables, tes-pe-ro.', 'entrada|/enˈtɾaða/|rhythm'],
        ['Para hacer una tortilla hay que usar huevos y patatas.', 'tortilla|/toɾˈtiʝa/|palatal', 'huevos|/ˈweβos/|rhythm', 'patatas|/paˈtatas/|rhythm|Three equal syllables: pa-ta-tas.'],
        ['La universidad organiza una excursión a Toledo.', 'universidad|/uniβeɾsiˈðað/|rhythm', 'organiza|/oɾɣaˈniθa/|theta', 'Toledo|/toˈleðo/|soft'],
        ['Mi amigo Antonio habla inglés y alemán.', 'amigo|/mjaˈmiɣo/|rhythm|"mi‿amigo" links into mia-MI-go.', 'inglés|/inˈɡles/|stress', 'alemán|/aleˈman/|stress'],
        ['Todo el mundo quiere aprender a bailar flamenco.', 'aprender|/apɾenˈdeɾ/|rhythm', 'bailar|/bajˈlaɾ/|vowels', 'flamenco|/flaˈmeŋko/|rhythm']
      ]
    }
  };

  // Stable id from the text, so saved best scores survive edits elsewhere in the list.
  D.idOf = function (lang, text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return lang + '-' + h.toString(36);
  };

  var cache = {};
  D.sentences = function (lang) {
    if (cache[lang]) return cache[lang];
    var L = D[lang];
    cache[lang] = L.list.map(function (row) {
      var focus = row.slice(1).map(function (f) {
        var p = f.split('|');
        return { word: p[0], ipa: p[1], feat: p[2], note: p[3] || '' };
      });
      var features = [];
      focus.forEach(function (f) { if (features.indexOf(f.feat) < 0) features.push(f.feat); });
      return { id: D.idOf(lang, row[0]), text: row[0], focus: focus, features: features };
    });
    return cache[lang];
  };

  root.AccentData = D;
})(typeof window !== 'undefined' ? window : globalThis);
