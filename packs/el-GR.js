// Greek Stress & Script Trainer data pack (el-GR).
// Greek is non-tonal: this pack trains lexical stress (´), minimal stress pairs, and Greek digraphs/letters.
const PACK_EL = (() => {
  const w = (hz, py, syl, stress, en, extras = {}) => ({
    id: hz, hz, py, syl, stress, en, ...extras
  });

  const MODES = {
    pairs: ['Stress Mix-ups', 'Two Greek words that differ by stress or a tricky sound. Which did you hear?'],
    stress: ['Find the Stress (´)', 'Hear a 2- or 3-syllable word and tap the stressed syllable.'],
    digraphs: ['Greek Digraphs & Letters', 'Hear a Greek word and pick the right digraph or letter spelling.']
  };

  // 18 authentic Greek minimal pairs differing by stress or tricky vowels/consonants
  const PAIRS = [
    { hot: 1, a: w('πότε', 'pó-te', ['πό', 'τε'], 0, 'when'), b: w('ποτέ', 'po-té', ['πο', 'τέ'], 1, 'never'), tip: 'Stress on the first syllable means when (πότε). Stress on the last means never (ποτέ).' },
    { hot: 1, a: w('μόνο', 'mó-no', ['μό', 'νο'], 0, 'only'), b: w('μονό', 'mo-nó', ['μο', 'νό'], 1, 'single / odd'), tip: 'Mó-no (stress first) means only. Mo-nó (stress last) means single or odd.' },
    { hot: 1, a: w('γέρος', 'yé-ros', ['γέ', 'ρος'], 0, 'old man'), b: w('γερός', 'ye-rós', ['γε', 'ρός'], 1, 'strong / healthy'), tip: 'First-syllable stress is an old man (γέρος). Last-syllable stress means strong (γερός).' },
    { hot: 1, a: w('νόμος', 'nó-mos', ['νό', 'μος'], 0, 'law'), b: w('νομός', 'no-mós', ['νο', 'μός'], 1, 'prefecture / region'), tip: 'Nó-mos is law. No-mós is a region of Greece.' },
    { hot: 1, a: w('κύριος', 'ký-ri-os', ['κύ', 'ρι', 'ος'], 0, 'sir / Mr.'), b: w('κυρίως', 'ky-rí-os', ['κυ', 'ρί', 'ως'], 1, 'mainly'), tip: 'Ký-ri-os stresses the 1st syllable (sir). Ky-rí-os shifts stress to the 2nd (mainly).' },
    { hot: 1, a: w('πίνω', 'pí-no', ['πί', 'νω'], 0, 'I drink'), b: w('πεινώ', 'pi-nó', ['πει', 'νώ'], 1, 'I am hungry'), tip: 'Both start with pi-! Drink stresses the 1st syllable (πίνω); hungry stresses the 2nd (πεινώ).' },
    { a: w('παρά', 'pa-rá', ['πα', 'ρά'], 1, 'minus / to'), b: w('πάρα', 'pá-ra', ['πά', 'ρα'], 0, 'very / too'), tip: 'Pa-rá (stress last) is used for time (ten to five). Pá-ra (stress first) means very.' },
    { hot: 1, a: w('χώρος', 'khó-ros', ['χώ', 'ρος'], 0, 'space / room'), b: w('χορός', 'kho-rós', ['χο', 'ρός'], 1, 'dance'), tip: 'Khó-ros stresses the 1st syllable (space). Kho-rós stresses the 2nd (dance).' },
    { a: w('θέμα', 'thé-ma', ['θέ', 'μα'], 0, 'topic / issue'), b: w('θέαμα', 'thé-a-ma', ['θέ', 'α', 'μα'], 0, 'sight / spectacle'), tip: 'Θέμα has two syllables (topic). Θέαμα adds a middle a-syllable (spectacle).' },
    { a: w('ώρα', 'ó-ra', ['ώ', 'ρα'], 0, 'hour / time'), b: w('όρια', 'ó-ri-a', ['ό', 'ρι', 'α'], 0, 'limits / borders'), tip: 'Ώρα has two syllables (hour). Όρια has an extra i sound in the middle (limits).' },
    { a: w('φίλος', 'fí-los', ['φί', 'λος'], 0, 'friend'), b: w('φύλλο', 'fí-lo', ['φύλ', 'λο'], 0, 'leaf / pastry sheet'), tip: 'Friend ends in -os (φίλος). Leaf ends in -o (φύλλο) and uses υ + λλ.' },
    { a: w('κάλπες', 'kál-pes', ['κάλ', 'πες'], 0, 'ballot boxes'), b: w('καλές', 'ka-lés', ['κα', 'λές'], 1, 'good (fem. pl.)'), tip: 'Κάλπες stresses the 1st syllable with -lp-. Καλές stresses the last syllable.' },
    { hot: 1, a: w('πολύ', 'po-lí', ['πο', 'λύ'], 1, 'very / much'), b: w('πόλη', 'pó-li', ['πό', 'λη'], 0, 'city'), tip: 'Po-lí (stress last) means very. Pó-li (stress first) means city.' },
    { hot: 1, a: w('μήλο', 'mí-lo', ['μή', 'λο'], 0, 'apple'), b: w('μιλώ', 'mi-ló', ['μι', 'λώ'], 1, 'I speak'), tip: 'Mí-lo (stress first) is apple. Mi-ló (stress last) means I speak.' },
    { a: w('κάνω', 'ká-no', ['κά', 'νω'], 0, 'I do / make'), b: w('κανό', 'ka-nó', ['κα', 'νό'], 1, 'canoe'), tip: 'Ká-no stresses the 1st syllable (I do). Ka-nó stresses the last (canoe).' },
    { a: w('γέφυρα', 'yé-fi-ra', ['γέ', 'φυ', 'ρα'], 0, 'bridge'), b: w('γεφύρι', 'ye-fí-ri', ['γε', 'φύ', 'ρι'], 1, 'small bridge'), tip: 'Γέφυρα stresses the 1st syllable. Γεφύρι shifts stress to the 2nd.' },
    { a: w('μάτια', 'má-tia', ['μά', 'τια'], 0, 'eyes'), b: w('ματιά', 'ma-tiá', ['μα', 'τιά'], 1, 'glance'), tip: 'Má-tia (stress first) means eyes. Ma-tiá (stress last) means a quick glance.' },
    { a: w('ζέστη', 'zé-sti', ['ζέ', 'στη'], 0, 'heat'), b: w('ζεστή', 'ze-stí', ['ζε', 'στή'], 1, 'warm / hot (fem.)'), tip: 'Zé-sti (stress first) is the noun heat. Ze-stí (stress last) is the adjective warm.' }
  ];

  // Find the Stress (´): 27 everyday 2- and 3-syllable Greek words across all 5 stress slots
  const STRESS_BUCKETS = {
    '2-1': { label: '1st of 2', desc: 'Two-syllable words stressed on the 1st syllable (paroxytone).' },
    '2-2': { label: '2nd of 2', desc: 'Two-syllable words stressed on the last syllable (oxytone).' },
    '3-1': { label: '1st of 3', desc: 'Three-syllable words stressed on the 1st syllable (proparoxytone).' },
    '3-2': { label: '2nd of 3', desc: 'Three-syllable words stressed on the middle syllable (paroxytone).' },
    '3-3': { label: '3rd of 3', desc: 'Three-syllable words stressed on the final syllable (oxytone).' }
  };

  const sw = (hz, py, syl, stress, en) => w(hz, py, syl, stress, en, { bucket: `${syl.length}-${stress + 1}` });
  const STRESS = [
    // 2-1
    sw('σπίτι', 'spí-ti', ['σπί', 'τι'], 0, 'house'),
    sw('μήλο', 'mí-lo', ['μή', 'λο'], 0, 'apple'),
    sw('πόλη', 'pó-li', ['πό', 'λη'], 0, 'city'),
    sw('ώρα', 'ó-ra', ['ώ', 'ρα'], 0, 'hour'),
    sw('φίλος', 'fí-los', ['φί', 'λος'], 0, 'friend'),
    sw('χρόνος', 'khró-nos', ['χρό', 'νος'], 0, 'year / time'),
    // 2-2
    sw('καφές', 'ka-fés', ['κα', 'φές'], 1, 'coffee'),
    sw('νερό', 'ne-ró', ['νε', 'ρό'], 1, 'water'),
    sw('ψωμί', 'pso-mí', ['ψω', 'μί'], 1, 'bread'),
    sw('κρασί', 'kra-sí', ['κρα', 'σί'], 1, 'wine'),
    sw('νησί', 'ni-sí', ['νη', 'σί'], 1, 'island'),
    sw('παιδί', 'pe-dhí', ['παι', 'δί'], 1, 'child'),
    // 3-1
    sw('θάλασσα', 'thá-la-sa', ['θά', 'λασ', 'σα'], 0, 'sea'),
    sw('άνθρωπος', 'án-thro-pos', ['άν', 'θρω', 'πος'], 0, 'person'),
    sw('όνομα', 'ó-no-ma', ['ό', 'νο', 'μα'], 0, 'name'),
    sw('σήμερα', 'sí-me-ra', ['σή', 'με', 'ρα'], 0, 'today'),
    sw('μάθημα', 'má-thi-ma', ['μά', 'θη', 'μα'], 0, 'lesson'),
    // 3-2
    sw('Ελλάδα', 'e-lá-dha', ['Ελ', 'λά', 'δα'], 1, 'Greece'),
    sw('Αθήνα', 'a-thí-na', ['Α', 'θή', 'να'], 1, 'Athens'),
    sw('πατέρας', 'pa-té-ras', ['πα', 'τέ', 'ρας'], 1, 'father'),
    sw('μητέρα', 'mi-té-ra', ['μη', 'τέ', 'ρα'], 1, 'mother'),
    sw('ταβέρνα', 'ta-vér-na', ['τα', 'βέρ', 'να'], 1, 'taverna'),
    // 3-3
    sw('αδελφός', 'a-dhel-fós', ['α', 'δελ', 'φός'], 2, 'brother'),
    sw('ουρανός', 'u-ra-nós', ['ου', 'ρα', 'νός'], 2, 'sky'),
    sw('μουσική', 'mu-si-kí', ['μου', 'σι', 'κή'], 2, 'music'),
    sw('καθαρός', 'ka-tha-rós', ['κα', 'θα', 'ρός'], 2, 'clean'),
    sw('δυνατός', 'dhi-na-tós', ['δυ', 'να', 'τός'], 2, 'strong')
  ];

  // Greek Digraphs & Letters: 12 core spelling/sound groups, 2 words each (24 items)
  const DIGRAPH_GROUPS = {
    mp: { label: 'μπ', sound: '[b]', rule: 'μπ makes a [b] sound at the start of a word (and [mb] or [b] inside).' },
    nt: { label: 'ντ', sound: '[d]', rule: 'ντ makes a [d] sound at the start of a word (and [nd] or [d] inside).' },
    gk: { label: 'γκ/γγ', sound: '[g]', rule: 'γκ and γγ make a hard [g] sound (since plain γ is a soft gh/y).' },
    ai: { label: 'αι', sound: '[e]', rule: 'αι is pronounced like plain [e] (just like ε), never "eye".' },
    ei: { label: 'ει/οι', sound: '[i]', rule: 'ει and οι are both pronounced [i] ("ee"), just like ι, η, υ.' },
    ou: { label: 'ου', sound: '[u]', rule: 'ου makes the [u] ("oo") sound — Greek has no single letter for "u".' },
    au: { label: 'αυ/ευ', sound: '[av/ef]', rule: 'αυ and ευ sound like av/ev before voiced sounds, and af/ef before voiceless ones (like χ, τ, π, σ).' },
    th: { label: 'θ', sound: '[th]', rule: 'θ (theta) is the voiceless "th" as in "think".' },
    dh: { label: 'δ', sound: '[dh]', rule: 'δ (delta) is the voiced "th" as in "this", never a hard English "d".' },
    kh: { label: 'χ', sound: '[kh]', rule: 'χ (chi) is a breathy "kh" / German "ch" sound (softer before e/i).' },
    ps: { label: 'ψ', sound: '[ps]', rule: 'ψ (psi) is a single letter for the [ps] cluster, even at the start of a word.' },
    ks: { label: 'ξ', sound: '[ks]', rule: 'ξ (xi) is a single letter for the [ks] ("x") sound.' }
  };

  const dg = (group, hz, py, syl, stress, en, target, choices, mask) => ({
    ...w(hz, py, syl, stress, en),
    group, target, choices, mask
  });

  const DIGRAPHS = [
    dg('mp', 'μπύρα', 'bí-ra', ['μπύ', 'ρα'], 0, 'beer', 'μπ', ['μπ', 'β', 'π', 'ντ'], '___ύρα'),
    dg('mp', 'μπαμπάς', 'ba-bás', ['μπα', 'μπάς'], 1, 'dad', 'μπ', ['μπ', 'π', 'β', 'γκ'], '___αμπάς'),
    dg('nt', 'ντομάτα', 'do-má-ta', ['ντο', 'μά', 'τα'], 1, 'tomato', 'ντ', ['ντ', 'δ', 'τ', 'μπ'], '___ομάτα'),
    dg('nt', 'ντουλάπα', 'du-lá-pa', ['ντου', 'λά', 'πα'], 1, 'closet', 'ντ', ['ντ', 'δ', 'τ', 'γκ'], '___ουλάπα'),
    dg('gk', 'γκρίζος', 'grí-zos', ['γκρί', 'ζος'], 0, 'gray', 'γκ', ['γκ', 'γ', 'κ', 'ντ'], '___ρίζος'),
    dg('gk', 'αγγλικά', 'a-gli-ká', ['αγ', 'γλι', 'κά'], 2, 'English', 'γγ', ['γγ', 'γκ', 'γ', 'ντ'], 'α___λικά'),
    dg('ai', 'παιδί', 'pe-dhí', ['παι', 'δί'], 1, 'child', 'αι', ['αι', 'ει', 'οι', 'ου'], 'π___δί'),
    dg('ai', 'καιρός', 'ke-rós', ['και', 'ρός'], 1, 'weather', 'αι', ['αι', 'ει', 'αυ', 'ου'], 'κ___ρός'),
    dg('ei', 'είμαι', 'í-me', ['εί', 'μαι'], 0, 'I am', 'εί', ['εί', 'αί', 'ού', 'αύ'], '___μαι'),
    dg('ei', 'οικογένεια', 'i-ko-yé-ni-a', ['οι', 'κο', 'γέ', 'νει', 'α'], 2, 'family', 'οι', ['οι', 'αι', 'ου', 'αυ'], '___κογένεια'),
    dg('ou', 'ουρανός', 'u-ra-nós', ['ου', 'ρα', 'νός'], 2, 'sky', 'ου', ['ου', 'οι', 'αι', 'ευ'], '___ρανός'),
    dg('ou', 'μουσική', 'mu-si-kí', ['μου', 'σι', 'κή'], 2, 'music', 'ου', ['ου', 'οι', 'ει', 'αυ'], 'μ___σική'),
    dg('au', 'αύριο', 'áv-ri-o', ['αύ', 'ρι', 'ο'], 0, 'tomorrow', 'αύ', ['αύ', 'ού', 'εί', 'αί'], '___ριο'),
    dg('au', 'ευχαριστώ', 'ef-kha-ri-stó', ['ευ', 'χα', 'ρι', 'στώ'], 3, 'thank you', 'ευ', ['ευ', 'ου', 'ει', 'αι'], '___χαριστώ'),
    dg('th', 'θάλασσα', 'thá-la-sa', ['θά', 'λασ', 'σα'], 0, 'sea', 'θ', ['θ', 'δ', 'τ', 'χ'], '___άλασσα'),
    dg('th', 'θέλω', 'thé-lo', ['θέ', 'λω'], 0, 'I want', 'θ', ['θ', 'δ', 'χ', 'φ'], '___έλω'),
    dg('dh', 'δρόμος', 'dhró-mos', ['δρό', 'μος'], 0, 'road / street', 'δ', ['δ', 'θ', 'ντ', 'γ'], '___ρόμος'),
    dg('dh', 'δώρο', 'dhó-ro', ['δώ', 'ρο'], 0, 'gift', 'δ', ['δ', 'θ', 'ντ', 'τ'], '___ώρο'),
    dg('kh', 'χέρι', 'khé-ri', ['χέ', 'ρι'], 0, 'hand', 'χ', ['χ', 'κ', 'γ', 'θ'], '___έρι'),
    dg('kh', 'χρόνος', 'khró-nos', ['χρό', 'νος'], 0, 'year / time', 'χ', ['χ', 'κ', 'γ', 'ξ'], '___ρόνος'),
    dg('ps', 'ψωμί', 'pso-mí', ['ψω', 'μί'], 1, 'bread', 'ψ', ['ψ', 'ξ', 'π', 'φ'], '___ωμί'),
    dg('ps', 'ψάρι', 'psá-ri', ['ψά', 'ρι'], 0, 'fish', 'ψ', ['ψ', 'ξ', 'π', 'σ'], '___άρι'),
    dg('ks', 'ξέρω', 'ksé-ro', ['ξέ', 'ρω'], 0, 'I know', 'ξ', ['ξ', 'ψ', 'χ', 'κ'], '___έρω'),
    dg('ks', 'ξενοδοχείο', 'kse-no-dho-khí-o', ['ξε', 'νο', 'δο', 'χεί', 'ο'], 3, 'hotel', 'ξ', ['ξ', 'ψ', 'χ', 'σ'], '___ενοδοχείο')
  ];

  const PREVIEW = 'καλημέρα';
  const SPOKEN = [...new Set([
    PREVIEW,
    ...PAIRS.flatMap(p => [p.a.hz, p.b.hz]),
    ...STRESS.map(x => x.hz),
    ...DIGRAPHS.map(x => x.hz)
  ])];

  return {
    lang: 'el-GR',
    kind: 'greek',
    badge: 'Ελληνικά',
    title: 'Stress & Script',
    subtitle: 'Hear a Greek word, spot the stress mark and tricky letters, then say it back.',
    noVoiceNote: 'No Greek voice found, so words may be silent or sound wrong. On iPhone or Mac, add a Greek voice under Settings, Accessibility, Spoken Content.',
    mapTitle: 'Weak Spots Map',
    mapSub: 'See which stress positions and Greek digraphs need practice, hear examples, drill one.',
    summaryTitle: 'My Greek',
    reportHeading: 'Stress & Script (Greek)',
    preview: PREVIEW,
    MODES, PAIRS, STRESS, STRESS_BUCKETS, DIGRAPHS, DIGRAPH_GROUPS, SPOKEN
  };
})();
if (typeof PACKS !== 'undefined') PACKS['el-GR'] = PACK_EL;
if (typeof module !== 'undefined') module.exports = PACK_EL;
