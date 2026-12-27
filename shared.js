// One list of missed words per language, shared by the Daily games served from the same site.
// Every game carries an identical copy of this file. The original is in the daily-mandarin repo.
// Mandarin (zh-CN) keeps its exact original keys ('mandarin-shared.v1') so existing progress is untouched.
const Shared = (() => {
  const SUPPORTED = ['zh-CN', 'th-TH', 'el-GR'];
  const LANG = (() => {
    try {
      const p = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang') : '';
      if (SUPPORTED.includes(p)) return p;
    } catch (e) {}
    return 'zh-CN';
  })();
  const key = (base, lang = LANG) => lang && lang !== 'zh-CN' ? `${base}:${lang}` : base;
  const KEY = key('mandarin-shared.v1', LANG);
  const NAMES = { 'say-it-first': 'Say It First', 'tone-trainer': 'Tone Trainer', 'delivery-run': 'Delivery Run', 'text-back': 'Text Back', 'mandarin-stories': 'Graded Stories' };
  const day = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  function read(lang = LANG) {
    const out = { words: Object.create(null), days: {} };
    try {
      const o = JSON.parse(localStorage.getItem(key('mandarin-shared.v1', lang))) || {};
      for (const [hz, w] of Object.entries(o.words || {})) if (w && w.n > 0 && typeof w.py === 'string' && typeof w.en === 'string' && NAMES[w.from]) out.words[hz] = { n: Math.min(9, w.n), py: w.py, en: w.en, from: w.from, at: +w.at || 0, seen: w.seen && typeof w.seen === 'object' ? w.seen : {} };
      for (const [d, list] of Object.entries(o.days || {})) if (Array.isArray(list)) out.days[d] = list.filter(g => NAMES[g]);
    } catch (e) {}
    return out;
  }
  function write(o, lang = LANG) { try { localStorage.setItem(key('mandarin-shared.v1', lang), JSON.stringify(o)); return true; } catch (e) { return false; } }
  // ok: true = right, false = missed, null = seen but not judged. Right answers in any game clear a word.
  function note(game, word, ok) {
    const o = read(), now = Date.now(); let w = o.words[word.hz];
    if (!w) { if (ok !== false) return; w = o.words[word.hz] = { n: 0, seen: {} }; }
    if (ok === false) Object.assign(w, { n: Math.min(9, w.n + 2), py: word.py, en: word.en, from: game, at: now });
    else if (ok) w.n--;
    w.seen[game] = now;
    if (w.n < 1) delete o.words[word.hz];
    write(o);
  }
  // Extra weight for words last missed in a different game. Takes one snapshot, so call it once per round.
  function boost(game) { const { words } = read(); return hz => { const w = words[hz]; return w && w.from !== game ? Math.min(6, w.n) : 0; }; }
  // Words missed in another game since this one last asked them, at most once a day. Returns that game's name.
  function wanted(game) {
    const { words } = read(), today = day();
    return hz => { const w = words[hz], seen = w && +w.seen[game] || 0; return w && w.from !== game && w.at > seen && (!seen || day(new Date(seen)) < today) ? NAMES[w.from] : ''; };
  }
  function done(game) {
    const o = read(), list = o.days[day()] || (o.days[day()] = []); if (!list.includes(game)) list.push(game); write(o);
    try { if (parent !== window) parent.postMessage({ mandarinDone: game, lang: LANG }, '*'); } catch (e) {}
  }
  return { KEY, LANG, SUPPORTED, NAMES, key, day, read, write, note, boost, wanted, done };
})();
if (typeof module !== 'undefined') module.exports = Shared;
