// Thai 5-Tone Trainer data pack (th-TH).
// Tones: 1 = mid (33), 2 = low (21), 3 = falling (41), 4 = high (35), 5 = rising (214).
// "." joins the syllables of one word; spaces separate words.
const PACK_TH = (() => {
  const w = (hz, py, t, en) => ({ id: hz, hz, py, t: String(t).split('').map(Number), en });

  const NAME = ['', 'mid', 'low', 'falling', 'high', 'rising'];
  const SHORT = ['', 'mid', 'low', 'fall', 'high', 'rise'];
  const MODES = {
    pairs: ['Mix-ups', 'Two Thai words that differ by tone. Which did you hear?'],
    one: ['One syllable', 'Pick which of the 5 Thai tones you heard.'],
    two: ['Two syllables', 'Pick a tone for each syllable.'],
    tonepairs: ['Tone pairs', 'All 25 two-syllable Thai tone pairs. Weak pairs come up more.'],
    sandhi: ['Thai Tone Rules', 'Consonant class, silent ห นำ, and dead syllables.']
  };

  // 18 classic Thai minimal tone pairs
  const PAIRS = [
    { hot: 1, a: w('มา', 'maa', 1, 'come'), b: w('ม้า', 'máa', 4, 'horse'), tip: 'Come stays mid and level. Horse rises high at the end.' },
    { hot: 1, a: w('ม้า', 'máa', 4, 'horse'), b: w('หมา', 'mǎa', 5, 'dog'), tip: 'Horse climbs high. Dog dips low first, then scoops up.' },
    { hot: 1, a: w('ใกล้', 'klâi', 3, 'near'), b: w('ไกล', 'klai', 1, 'far'), tip: 'Near peaks high and drops sharply. Far stays flat in the middle.' },
    { hot: 1, a: w('ข้าว', 'khâao', 3, 'rice'), b: w('ขาว', 'khǎao', 5, 'white'), tip: 'Rice falls sharply from high. White dips low and scoops up.' },
    { a: w('ขาว', 'khǎao', 5, 'white'), b: w('ข่าว', 'khàao', 2, 'news'), tip: 'White scoops up from low. News stays low and sinks gently.' },
    { hot: 1, a: w('สวย', 'sǔay', 5, 'pretty'), b: w('ซวย', 'suay', 1, 'unlucky'), tip: 'Pretty dips low then rises. Unlucky stays flat mid.' },
    { hot: 1, a: w('เสือ', 'sǔea', 5, 'tiger'), b: w('เสื้อ', 'sûea', 3, 'shirt'), tip: 'Tiger dips low and rises. Shirt peaks high and falls.' },
    { hot: 1, a: w('ไม่', 'mâi', 3, 'not'), b: w('ใหม่', 'mài', 2, 'new'), tip: 'Not peaks and falls sharply. New starts low and stays low.' },
    { a: w('ไม่', 'mâi', 3, 'not'), b: w('ไหม', 'mǎi', 5, 'question / silk'), tip: 'Not falls sharply. The question word dips low and rises.' },
    { a: w('เก่า', 'kào', 2, 'old (things)'), b: w('เก้า', 'kâo', 3, 'nine'), tip: 'Old sits low. Nine peaks high and drops.' },
    { a: w('ป้า', 'pâa', 3, 'aunt'), b: w('ป่า', 'pàa', 2, 'forest'), tip: 'Aunt falls from high. Forest stays low.' },
    { a: w('คา', 'khaa', 1, 'stuck'), b: w('ข่า', 'khàa', 2, 'galangal'), tip: 'Stuck stays flat mid. Galangal drops low.' },
    { a: w('ค่า', 'khâa', 3, 'price / value'), b: w('ค้า', 'kháa', 4, 'trade'), tip: 'Price falls sharply. Trade climbs high.' },
    { a: w('ขาย', 'khǎai', 5, 'sell'), b: w('ค่าย', 'khâai', 3, 'camp'), tip: 'Sell dips low and rises. Camp peaks and falls.' },
    { a: w('ปี', 'pii', 1, 'year'), b: w('ปี่', 'pìi', 2, 'flute'), tip: 'Year stays flat mid. Flute stays low.' },
    { a: w('ช้าง', 'cháang', 4, 'elephant'), b: w('ช่าง', 'châang', 3, 'craftsman'), tip: 'Elephant climbs high. Craftsman falls sharply.' },
    { a: w('น้ำ', 'nám', 4, 'water'), b: w('นำ', 'nam', 1, 'lead'), tip: 'Water climbs high and crisp. Lead stays mid and level.' },
    { a: w('ไข่', 'khài', 2, 'egg'), b: w('ไข้', 'khâi', 3, 'fever'), tip: 'Egg sits low. Fever peaks high and falls.' }
  ];

  // 30 single-syllable Thai words (6 per tone across all 5 tones)
  const ONE = [
    w('มา', 'maa', 1, 'come'), w('ไป', 'pai', 1, 'go'), w('กิน', 'kin', 1, 'eat'), w('ดี', 'dii', 1, 'good'), w('แมว', 'maeo', 1, 'cat'), w('คน', 'khon', 1, 'person'),
    w('สี่', 'sìi', 2, 'four'), w('เจ็ด', 'jèt', 2, 'seven'), w('แปด', 'pàet', 2, 'eight'), w('ใหม่', 'mài', 2, 'new'), w('ไข่', 'khài', 2, 'egg'), w('เก่า', 'kào', 2, 'old'),
    w('ห้า', 'hâa', 3, 'five'), w('เก้า', 'kâo', 3, 'nine'), w('บ้าน', 'bâan', 3, 'house'), w('ข้าว', 'khâao', 3, 'rice'), w('ไม่', 'mâi', 3, 'not'), w('ใช่', 'châi', 3, 'yes, correct'),
    w('น้ำ', 'nám', 4, 'water'), w('ร้อน', 'rón', 4, 'hot'), w('ซื้อ', 'súe', 4, 'buy'), w('ม้า', 'máa', 4, 'horse'), w('ช้าง', 'cháang', 4, 'elephant'), w('ช้า', 'cháa', 4, 'slow'),
    w('หมา', 'mǎa', 5, 'dog'), w('สาม', 'sǎam', 5, 'three'), w('สวย', 'sǔay', 5, 'pretty'), w('ขาว', 'khǎao', 5, 'white'), w('เสือ', 'sǔea', 5, 'tiger'), w('หนาว', 'nǎao', 5, 'cold')
  ];

  // All 25 two-syllable Thai tone pairs (5x5), 2 words per cell
  const CELLS = [];
  const TONE_PAIRS = {
    '1-1': [w('กาแฟ', 'kaa.fae', 11, 'coffee'), w('โรงแรม', 'roong.raem', 11, 'hotel')],
    '1-2': [w('วันหยุด', 'wan.yùt', 12, 'holiday'), w('กินไข่', 'kin khài', 12, 'eat egg')],
    '1-3': [w('กินข้าว', 'kin khâao', 13, 'eat a meal'), w('ไปบ้าน', 'pai bâan', 13, 'go home')],
    '1-4': [w('วันนี้', 'wan.níi', 14, 'today'), w('ตอนเช้า', 'toon.cháo', 14, 'morning')],
    '1-5': [w('วันเสาร์', 'wan sǎo', 15, 'Saturday'), w('ทางขวา', 'thaang khwǎa', 15, 'right side')],
    '2-1': [w('กี่โมง', 'kìi moong', 21, 'what time'), w('แต่งงาน', 'tàeng.ngaan', 21, 'get married')],
    '2-2': [w('อร่อย', 'à.ròi', 22, 'delicious'), w('เจ็ดสิบ', 'jèt.sìp', 22, 'seventy')],
    '2-3': [w('อยากได้', 'yàak dâai', 23, 'want to get'), w('สี่ทุ่ม', 'sìi thûm', 23, '10 PM')],
    '2-4': [w('ตื่นเช้า', 'tùen cháo', 24, 'wake up early'), w('ดื่มน้ำ', 'dùem nám', 24, 'drink water')],
    '2-5': [w('ไข่ขาว', 'khài khǎao', 25, 'egg white'), w('ตื่นสาย', 'tùen sǎai', 25, 'wake up late')],
    '3-1': [w('ห้องนอน', 'hông.noon', 31, 'bedroom'), w('ไม่แพง', 'mâi phaeng', 31, 'not expensive')],
    '3-2': [w('ข้าวผัด', 'khâao.phàt', 32, 'fried rice'), w('ญี่ปุ่น', 'yîi.pùn', 32, 'Japan')],
    '3-3': [w('เก้าอี้', 'kâo.îi', 33, 'chair'), w('ข้างหน้า', 'khâang.nâa', 33, 'in front')],
    '3-4': [w('ห้องน้ำ', 'hông.nám', 34, 'restroom'), w('ไม่ร้อน', 'mâi rón', 34, 'not hot')],
    '3-5': [w('ไม่สวย', 'mâi sǔay', 35, 'not pretty'), w('ข้างหลัง', 'khâang.lǎng', 35, 'behind')],
    '4-1': [w('น้ำตาล', 'nám.taan', 41, 'sugar'), w('นักเรียน', 'nák.rian', 41, 'student')],
    '4-2': [w('รถติด', 'rót.tìt', 42, 'traffic jam'), w('รักเด็ก', 'rák dèk', 42, 'love kids')],
    '4-3': [w('ช้อนส้อม', 'chón.sôm', 43, 'spoon and fork'), w('ซื้อข้าว', 'súe khâao', 43, 'buy food')],
    '4-4': [w('น้ำร้อน', 'nám rón', 44, 'hot water'), w('ซื้อน้ำ', 'súe nám', 44, 'buy water')],
    '4-5': [w('น้ำแข็ง', 'nám.khǎeng', 45, 'ice'), w('ซื้อของ', 'súe khǒong', 45, 'go shopping')],
    '5-1': [w('สีแดง', 'sǐi daeng', 51, 'red'), w('สองคน', 'sǒong khon', 51, 'two people')],
    '5-2': [w('ของใหม่', 'khǒong mài', 52, 'new thing'), w('หมอเก่ง', 'mǒo kèng', 52, 'good doctor')],
    '5-3': [w('หิวข้าว', 'hǐu khâao', 53, 'hungry'), w('สีส้ม', 'sǐi sôm', 53, 'orange')],
    '5-4': [w('สีฟ้า', 'sǐi fáa', 54, 'sky blue'), w('หิวน้ำ', 'hǐu nám', 54, 'thirsty')],
    '5-5': [w('หนังสือ', 'nǎng.sǔe', 55, 'book'), w('สีขาว', 'sǐi khǎao', 55, 'white')]
  };
  for (const [cell, list] of Object.entries(TONE_PAIRS)) {
    CELLS.push(cell);
    list.forEach(x => x.cell = cell);
  }

  // Two-syllable drill uses one flagship everyday word from each of the 25 cells
  const TWO = CELLS.map(c => TONE_PAIRS[c][0]);

  // Thai Tone Rules gauntlet (consonant classes, silent ห นำ, dead syllables)
  const RULES = {
    low_mark: ['Low-class tone marks', 'On a low-class consonant (ค น ม พ ร ล ซ ช ท ฟ), ไม้เอก (่) gives Falling and ไม้โท (้) gives High — one step higher than mid-class.'],
    high_live: ['High-class live syllable', 'A high-class consonant (ข ฉ ถ ผ ฝ ศ ษ ส ห) with a live ending and no tone mark is always Rising, never Mid.'],
    ho_nam: ['Silent ห นำ', 'A silent ห before น ม ย ร ล ว ง turns a low-class consonant into high-class: unmarked becomes Rising, ่ becomes Low, ้ becomes Falling.'],
    dead: ['Dead syllables (k/p/t)', 'Syllables ending in a short vowel or k/p/t stop take Low on mid/high class, High on low-class short, and Falling on low-class long.']
  };
  const tr = (rule, hz, py, t, en, clue) => ({ ...w(hz, py, t, en), k: 0, rule, clue });
  const SANDHI = [
    tr('low_mark', 'ไม่', 'mâi', 3, 'not', 'Low-class ม + ไม้เอก (่) → Falling'),
    tr('low_mark', 'ค่า', 'khâa', 3, 'price', 'Low-class ค + ไม้เอก (่) → Falling'),
    tr('low_mark', 'ใช่', 'châi', 3, 'yes, correct', 'Low-class ช + ไม้เอก (่) → Falling'),
    tr('low_mark', 'ม้า', 'máa', 4, 'horse', 'Low-class ม + ไม้โท (้) → High'),
    tr('low_mark', 'น้ำ', 'nám', 4, 'water', 'Low-class น + ไม้โท (้) → High'),
    tr('low_mark', 'ช้าง', 'cháang', 4, 'elephant', 'Low-class ช + ไม้โท (้) → High'),
    tr('high_live', 'ขาว', 'khǎao', 5, 'white', 'High-class ข + live ending, no mark → Rising'),
    tr('high_live', 'สวย', 'sǔay', 5, 'pretty', 'High-class ส + live ending, no mark → Rising'),
    tr('high_live', 'สาม', 'sǎam', 5, 'three', 'High-class ส + live ending, no mark → Rising'),
    tr('high_live', 'เสือ', 'sǔea', 5, 'tiger', 'High-class ส + live vowel, no mark → Rising'),
    tr('high_live', 'ขาย', 'khǎai', 5, 'sell', 'High-class ข + live ending, no mark → Rising'),
    tr('ho_nam', 'หมา', 'mǎa', 5, 'dog', 'Silent ห + ม acts as high-class live → Rising'),
    tr('ho_nam', 'ใหม่', 'mài', 2, 'new', 'Silent ห + ม + ไม้เอก (่) → Low'),
    tr('ho_nam', 'หนาว', 'nǎao', 5, 'cold', 'Silent ห + น acts as high-class live → Rising'),
    tr('ho_nam', 'หลัง', 'lǎng', 5, 'back / behind', 'Silent ห + ล acts as high-class live → Rising'),
    tr('ho_nam', 'หน้า', 'nâa', 3, 'front / face', 'Silent ห + น + ไม้โท (้) → Falling'),
    tr('dead', 'เจ็ด', 'jèt', 2, 'seven', 'Mid-class จ + dead stop → Low'),
    tr('dead', 'แปด', 'pàet', 2, 'eight', 'Mid-class ป + dead stop → Low'),
    tr('dead', 'รัก', 'rák', 4, 'love', 'Low-class ร + short dead stop → High'),
    tr('dead', 'มาก', 'mâak', 3, 'very / much', 'Low-class ม + long dead stop → Falling'),
    tr('dead', 'รถ', 'rót', 4, 'car', 'Low-class ร + short dead stop → High')
  ];

  // 5 Thai target contours on the 1..5 calibrated pitch scale
  function target(t) {
    const one = n =>
      n === 1 ? [[0, 3.1], [1, 3.0]] :
      n === 2 ? [[0, 2.2], [.55, 1.4], [1, 1.2]] :
      n === 3 ? [[0, 4.0], [.28, 4.6], [1, 1.3]] :
      n === 4 ? [[0, 3.3], [.65, 4.4], [1, 4.8]] :
      [[0, 2.3], [.38, 1.2], [1, 4.5]];
    if (t.length === 1) return [one(t[0])];
    const gap = .06, wd = (1 - gap * (t.length - 1)) / t.length;
    return t.map((n, i) => one(n).map(([x, y]) => [i * (wd + gap) + x * wd, y]));
  }

  const ICON_PATH = [
    '',
    'M6 16h32',                  // 1 mid (33)
    'M6 20L22 25L38 26',         // 2 low (21)
    'M6 12Q16 5 22 10L38 27',    // 3 falling (41)
    'M6 19Q22 15 38 6',          // 4 high (35)
    'M6 20L16 27L38 7'           // 5 rising (214)
  ];

  const WANT = [
    '',
    'stay flat in the middle',
    'start low and dip gently',
    'peak high, then drop sharply',
    'climb up toward the top',
    'dip low first, then scoop up'
  ];

  function fits5(tone, sh) {
    if (tone === 2 && sh === 'level') return 'maybe';
    if (tone === 4 && sh === 'level') return 'maybe';
    return ({
      1: ['level'],
      2: ['fall'],
      3: ['fall'],
      4: ['rise'],
      5: ['scoop', 'rise']
    }[tone] || []).includes(sh) ? 'yes' : 'no';
  }

  const PREVIEW = 'สวัสดี';
  const SPOKEN = [...new Set([
    PREVIEW,
    ...PAIRS.flatMap(p => [p.a.hz, p.b.hz]),
    ...ONE.map(x => x.hz),
    ...TWO.map(x => x.hz),
    ...Object.values(TONE_PAIRS).flat().map(x => x.hz),
    ...SANDHI.map(x => x.hz)
  ])];

  return {
    lang: 'th-TH',
    kind: 'tone5',
    badge: 'ไทย · 5 Tones',
    title: 'Tone Trainer',
    subtitle: 'Hear a Thai word, pick which of the 5 tones you heard, then say it and see your pitch curve.',
    noVoiceNote: 'No Thai voice found, so words may be silent or sound wrong. On iPhone or Mac, add a Thai voice under Settings, Accessibility, Spoken Content.',
    mapTitle: 'Tone pair map',
    mapSub: 'See which of the 25 Thai pairs are weak, hear them, drill one.',
    mapHint: 'Rows are the first tone, columns the second. Red pairs are weak, green are strong.',
    summaryTitle: 'My Thai tones',
    reportHeading: 'Tone Trainer (Thai)',
    sandhiLabel: 'Thai tone rules',
    preview: PREVIEW,
    tones: [1, 2, 3, 4, 5],
    NAME, SHORT, MODES, PAIRS, ONE, TWO, TONE_PAIRS, CELLS, SANDHI, RULES, SPOKEN,
    target, ICON_PATH, WANT, fits5
  };
})();
if (typeof PACKS !== 'undefined') PACKS['th-TH'] = PACK_TH;
if (typeof module !== 'undefined') module.exports = PACK_TH;
