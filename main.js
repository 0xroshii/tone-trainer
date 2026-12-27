{
const $app = document.getElementById('app'), KEY = 'tone-trainer.v1', ROUND = 10;
const NAME = ['light', 'high', 'rising', 'low', 'falling'];
const MODES = {
  pairs: ['Mix-ups', 'Two words that get confused. Which did you hear?'],
  one: ['One syllable', 'Pick the tone you hear.'],
  two: ['Two syllables', 'Pick a tone for each syllable.'],
  tonepairs: ['Tone pairs', 'All 20 two-syllable tone pairs. Weak pairs come up more.'],
  sandhi: ['Sandhi gauntlet', 'Tones that change when spoken: 3+3, 一 and 不.']
};
// Pairs start heavier when they are active trouble spots.
const POOL = {
  pairs: PAIRS.map(p => ({ id: `${p.a.hz}/${p.b.hz}`, start: p.hot ? 4 : 2, pair: p })),
  one: ONE.map(w => ({ id: w.hz, start: 2, word: w })), two: TWO.map(w => ({ id: w.hz, start: 2, word: w })),
  tonepairs: Object.values(TONE_PAIRS).flat().map(w => ({ id: 'tp:' + w.hz, start: w.cell === '3-3' ? 3 : 2, word: w })),
  sandhi: SANDHI.map(w => ({ id: 's:' + w.hz, start: w.rule === 3 ? 2 : 3, word: w }))
};
const flat = w => w.py.replace(/\./g, '');
const sylls = py => py.split(/[.\s]+/);
const same = (a, b) => !!a && a.length === b.length && a.every((x, i) => x === b[i]);
const tn = n => n ? String(n) : 'light', plus = t => t.map(tn).join('+');
const bare = s => s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');

/* ---------- saved progress (never includes recordings) ---------- */
let S = { weight: {}, modes: {}, tones: {}, mix: {}, cells: {}, sandhi: {}, rounds: 0, voice: 'mix' }, canSave = true;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k of Object.keys(S)) if (o[k] && typeof o[k] === typeof S[k]) S[k] = o[k]; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); canSave = true; } catch (e) { canSave = false; } }
function tally(box, key, ok) { const v = box[key] || (box[key] = [0, 0]); v[1]++; if (ok) v[0]++; }

/* ---------- Chinese voice ---------- */
let voice = null, voicesKnown = false, talk = 0, player = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) { voicesKnown = true; return; }
  const vs = speechSynthesis.getVoices(); if (vs.length) voicesKnown = true;
  voice = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang) && !/HK|TW/i.test(v.lang)) || null;
}
pickVoice();
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { pickVoice(); if (!R && !$app.querySelector('.grid,[data-act=again]')) home(); };
setTimeout(() => { if (!voicesKnown) { voicesKnown = true; if (!R && !$app.querySelector('.grid,[data-act=again]')) home(); } }, 2500);
function hush() { talk++; listening(false); Clips.stop(); try { speechSynthesis.cancel(); } catch (e) {} if (player) { player.onended = player.onerror = null; player.pause(); player = null; } }
function speak(text, rate) {
  if (!('speechSynthesis' in window)) return; if (!voice) pickVoice();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; if (voice) u.voice = voice; u.rate = rate;
  const mine = talk;
  u.onstart = u.onresume = () => { if (mine === talk) listening(true); };
  u.onend = u.onerror = u.onpause = () => { if (mine === talk) listening(false); };
  speechSynthesis.speak(u);
}
// Recorded neural voices first (female and male take turns by question), then the device voice.
const VOICES = { mix: 'female and male', f: 'female', m: 'male' };
const who = () => S.voice === 'f' ? 0 : S.voice === 'm' ? 1 : (R ? R.n % 2 : 0);
function say(text, rate = .8) { hush(); if (!Clips.play(text, [text], rate < .6, who(), () => speak(text, rate))) speak(text, rate); }

/* ---------- recording: kept in memory for one word only ---------- */
let rec = null, stream = null, url = null, timer = 0, attempt = 0;
const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
function dropTake() { if (url) URL.revokeObjectURL(url); url = null; if (R) { R.line = null; R.read = ''; R.msg = ''; } }
function freeMic() { clearTimeout(timer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; }
function cancelRec() { attempt++; if (rec) { rec.onstop = rec.ondataavailable = null; try { if (rec.state !== 'inactive') rec.stop(); } catch (e) {} rec = null; } freeMic(); if (R) R.mic = ''; }
async function startRec() {
  hush(); cancelRec(); dropTake(); const mine = attempt; R.mic = 'asking'; draw();
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (mine !== attempt) { st.getTracks().forEach(t => t.stop()); return; }
    stream = st; const parts = []; rec = new MediaRecorder(st);
    rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = async () => {
      const type = (rec && rec.mimeType) || (parts[0] && parts[0].type) || ''; rec = null; freeMic();
      const blob = new Blob(parts, { type }); let line = null, failed = !parts.length;
      if (parts.length) try {
        const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, buf = await blob.arrayBuffer();
        const a = await new Promise((ok, no) => { const p = new C(1, 1, 44100).decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); });
        line = contour(pitchTrack(a.getChannelData(0), a.sampleRate), R ? R.word.t.length : 1);
      } catch (e) { failed = true; }
      if (mine !== attempt || !R) return;
      R.mic = ''; if (parts.length) url = URL.createObjectURL(blob);
      R.line = line; R.msg = line ? '' : failed ? 'This browser could not read the recording, so there is no line this time.' : 'Not enough voice to draw a line. Hold the word a little longer and stay close to the microphone.';
      R.read = line ? verdict(R.word, line) : ''; draw(); document.getElementById('live').textContent = R.read || R.msg;
    };
    rec.start(); R.mic = 'on'; draw(); timer = setTimeout(stopRec, 4000);
  } catch (e) {
    if (mine !== attempt || !R) return; cancelRec();
    R.msg = e && e.name === 'NotAllowedError' ? 'The microphone is blocked for this page. You can still train your ear.' : 'No microphone available. You can still train your ear.'; draw();
  }
}
function stopRec() { clearTimeout(timer); if (rec && rec.state !== 'inactive') rec.stop(); }
function playMine(then) {
  hush(); if (!url) return; const mine = talk, w = R.word;
  const bad = () => { if (mine === talk && R) { R.msg = 'Your recording could not be played back.'; draw(); } };
  player = new Audio(url); player.onended = () => { if (mine === talk && then) say(w.hz); }; player.onerror = bad; player.play().catch(bad);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); if (R && R.mic) { cancelRec(); draw(); } } });
addEventListener('pagehide', () => { hush(); cancelRec(); });

/* ---------- tone shapes on the usual 1 (low) to 5 (high) scale ---------- */
function target(t) {
  const one = (n, last, prev) => n === 1 ? [[0, 5], [1, 5]] : n === 2 ? [[0, 3], [1, 5]] : n === 4 ? [[0, 5], [1, last ? 1 : 2]] : n === 3 ? (last ? [[0, 2], [.35, 1], [.65, 1], [1, 3]] : [[0, 2], [.5, 1], [1, 1]]) : (l => [[0, l], [.55, l]])([0, 2, 3, 4, 1][prev]);
  if (t.length === 1) return [one(t[0], true)];
  const gap = .06, wd = (1 - gap * (t.length - 1)) / t.length;
  return t.map((n, i) => one(n, i === t.length - 1, t[i - 1]).map(([x, y]) => [i * (wd + gap) + x * wd, y]));
}
const X = x => 32 + x * 274, Y = l => 136 - (l - 1) * 29;
const path = p => p.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
function yourLine(word, line) {
  const segs = target(word.t), end = segs[segs.length - 1].slice(-1)[0][0];
  const at = x => { for (const s of segs) for (let i = 1; i < s.length; i++) if (x >= s[i - 1][0] && x <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (x - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return null; };
  // Match average height, because every voice sits at its own pitch. Only the shape is compared.
  const both = line.map(p => [p.st / 2.6, at(p.x * end)]).filter(p => p[1] !== null), shift = both.reduce((s, p) => s + p[1] - p[0], 0) / (both.length || 1);
  return line.map(p => [p.x * end, Math.max(.75, Math.min(5.25, p.st / 2.6 + shift))]);
}
function chart(word, line) {
  let you = '';
  if (line) {
    const pts = yourLine(word, line);
    const gap = 3.5 * pts.slice(1).map((q, i) => q[0] - pts[i][0]).sort((a, b) => a - b)[(pts.length - 1) >> 1];
    let seg = [pts[0]];
    const segs = [seg];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] - pts[i - 1][0] > gap) segs.push(seg = []);
      seg.push(pts[i]);
    }
    const d = segs.map(path).join('');
    you = `<path d="${d}" stroke="#fffdf7" stroke-width="7"/><path class="trace" d="${d}" stroke="#c4204f" stroke-width="4"/>`;
  }
  const levels = [5, 4, 3, 2, 1].map(l => `<g transform="translate(0 ${Y(l)})">
    <text x="7" y="4" text-anchor="middle" fill="#676555" font-size="11">${l}</text>
    <path d="M16 0h6" stroke="#95876e"/><path d="M22 0H316" stroke="#dfd5bd"/></g>`).join('');
  return `<div><svg class="chart" viewBox="0 0 320 152" role="img" aria-label="Target: ${word.t.map(n => NAME[n]).join(', then ')}${line ? '. Your line is drawn on top.' : ''}">
    <defs><pattern id="paper" width="14" height="14.5" y="5.5" patternUnits="userSpaceOnUse"><path d="M0 14.5V0H14" fill="none" stroke="#eee6d2" stroke-width="1.5"/></pattern></defs>
    <rect x="22" y="5.5" width="294" height="145" rx="6" fill="url(#paper)" stroke="#d4c9ad"/>
    ${levels}
    ${word.t.length === 2 ? `<path d="M${X(.5)} 8V148" stroke="#887d67" stroke-dasharray="3 4"/>` : ''}
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${target(word.t).map(s => `<path d="${path(s)}" stroke="var(--sky)" stroke-width="15"/>`).join('')}${you}
    </g></svg>
    <div class="legend"><span>Target</span>${line ? '<span class="learner">Your voice</span>' : ''}</div></div>`;
}
const icon = n => `<svg viewBox="0 0 44 32" aria-hidden="true"><path d="${['M20 18h4', 'M6 7h32', 'M7 24L37 7', 'M6 16L15 26H26L38 15', 'M8 6L36 27'][n]}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DID = { level: 'stayed level', rise: 'went up', fall: 'went down', scoop: 'dipped, then went up' };
const WANT = ['', 'stay level', 'go up', 'stay low, or dip and come back up', 'drop quickly'];
function verdict(word, line) {
  if (word.t.length > 1) return 'Red is you, blue is the target. Compare where each syllable goes up or down.';
  const t = word.t[0], sh = shape(line), f = fits(t, sh);
  if (f === 'maybe') return 'Yours stayed level. That suits this tone only if it was low in your voice.';
  if (t === 3 && sh === 'fall') return 'Yours went down. That suits a short low tone. Start low, so it doesn’t sound like tone 4.';
  return f === 'yes' ? `Yours ${DID[sh]}. That is the right shape.` : `Yours ${DID[sh]}. This one should ${WANT[t]}.`;
}

/* ---------- instrument artwork ---------- */
const drawing = (size, content) => `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
const modeArt = {
  pairs: '<g transform="rotate(-12 18 23)"><rect x="6" y="8" width="23" height="29" rx="4"/><path d="M12 21v4m4-8v12m4-10v8"/></g><g transform="rotate(10 30 26)"><rect x="19" y="12" width="23" height="29" rx="4" fill="var(--face)"/><path d="M25 25v4m5-10v15m5-12v9"/></g>',
  one: '<rect x="4" y="11" width="40" height="26" rx="13"/><path d="M12 23v2m6-5v8m6-12v16m6-13v10m6-7v4"/>',
  two: '<rect x="3" y="10" width="17" height="28" rx="8.5"/><rect x="28" y="10" width="17" height="28" rx="8.5"/><path d="M20 24h8M9 21v6m5-9v12m20-9v6m5-9v12"/>',
  tonepairs: '<rect x="3" y="10" width="19" height="28" rx="4"/><rect x="26" y="10" width="19" height="28" rx="4"/><path d="M8 28l9-8m14-1 9 10" stroke-width="3"/>',
  sandhi: '<path d="M4 12l5 10h6l6-12m5 28 16-12" stroke-width="3"/><path d="M29 12h10v7m-5-5 5 5 5-5M18 36H8v-7"/>',
  map: Array.from({length:20}, (_, i) => `<rect x="${6+i%5*8}" y="${10+Math.floor(i/5)*8}" width="4" height="4" rx="1" stroke-width="1.7"/>`).join('')
};
const dial = `<div class="dial" aria-hidden="true">${drawing(240, `
  <g transform="translate(120 120)" stroke-width="1">
    <circle r="115" stroke="#d2b370"/>
    <circle r="110" stroke="#ac8949" stroke-width="4" stroke-dasharray="1 4.76" stroke-linecap="butt"/>
    <path d="M-120 0h15m210 0h15M0-120v15M0 105v15" stroke-width="2"/>
  </g>
  <g class="rings" stroke-width="1.4">
    <circle cx="120" cy="120" r="101" stroke="#d2b370"/>
    <circle cx="120" cy="120" r="92" stroke="#b2b7c3"/>
    <circle cx="120" cy="120" r="83" stroke="#d7d9de"/>
  </g>`)}</div>`;
const seal = `<div class="seal">${drawing(80, `
  <circle cx="40" cy="40" r="38" fill="var(--face)"/>
  <circle cx="40" cy="40" r="33" stroke-width="3" stroke-dasharray="1 4.18"/>
  <path d="M18 45v-7a22 22 0 0 1 44 0v7M23 30q17-22 34 0" stroke-width="3"/>
  <rect x="16" y="39" width="10" height="18" rx="4" fill="var(--sun)"/>
  <rect x="54" y="39" width="10" height="18" rx="4" fill="var(--sun)"/>
  <path d="M32 46l6 7 11-16" stroke-width="5"/>`)}</div>`;
const replay = `<div class="row replay">
  <button data-act="hear">${drawing(24, '<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>')}Hear it again</button>
  <button data-act="slow">${drawing(24, '<path d="M3 18a10 10 0 1 1 18 0M12 6v2M5 10l2 1m12-1-2 1m-5 5-4-3"/><circle cx="12" cy="16" r="1"/>')}Slowly</button>
</div>`;

/* ---------- screens ---------- */
let R = null;
function on(a, fn) { $app.querySelectorAll(`[data-act="${a}"]`).forEach(b => b.onclick = () => fn(b)); }
const pct = v => v && v[1] ? `${v[0]} of ${v[1]} right` : 'New';
// A tone pair cell is weak after 3 tries below 70% right.
const rate_ = v => v && v[1] ? v[0] / v[1] : null;
const weakCells = () => CELLS.filter(c => S.cells[c] && S.cells[c][1] >= 3 && rate_(S.cells[c]) < .7).sort((a, b) => rate_(S.cells[a]) - rate_(S.cells[b]));
const worstMix = () => Object.entries(S.mix).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => { const [a, b] = k.split('>'); return [`${NAME[a]} heard as ${NAME[b]}`, n]; });
const heavy = () => POOL.pairs.filter(p => (S.weight[p.id] || 0) > p.start).sort((a, b) => S.weight[b.id] - S.weight[a.id]).slice(0, 3);
function home() {
  R = null; const mix = worstMix(), hv = heavy(), played = Object.keys(S.modes).length, wc = weakCells();
  const rules = Object.keys(RULES).filter(k => S.sandhi[k]);
  $app.innerHTML = `<header class="intro"><div><h1>Tone Trainer</h1><p>Hear it, pick the tone, then say it and see the shape of your voice.</p></div></header>
  ${voicesKnown && !voice && !Clips.any ? '<p class="note">No Mandarin voice found, so words may be silent or sound wrong. On iPhone or Mac, add a Chinese (China mainland) voice under Settings, Accessibility, Spoken Content.</p>' : ''}${canSave ? '' : '<p class="note">This browser is not saving progress. Private browsing can cause that.</p>'}
  ${Object.entries(MODES).map(([m, [n, d]]) => `<button class="mode menu" data-act="go" data-mode="${m}">${drawing(48, modeArt[m])}<span>${n}</span><span class="status">${pct(S.modes[m])}</span><small>${d}</small></button>`).join('')}
  <button class="mode menu" data-act="map">${drawing(48, modeArt.map)}<span>Tone pair map</span><span class="status">${wc.length ? `${wc.length} weak` : 'Open'}</span><small>See which of the 20 pairs are weak, hear them, drill one.</small></button>
  <section class="card"><div class="mini key">${[1, 2, 3, 4].map(n => `<span>${icon(n)}<b>${n}</b> ${NAME[n]}</span>`).join('')}</div></section>
  ${played ? `<details class="card"><summary>My tones</summary><ul>${[1, 2, 3, 4, 0].filter(n => S.tones[n]).map(n => `<li><span>${n ? `Tone ${n}, ` : ''}${NAME[n]}</span><span>${pct(S.tones[n])}</span></li>`).join('')}${wc.slice(0, 4).map(c => `<li><span>Tone pair ${c.replace('-', '+').replace('0', 'light')}</span><span>${pct(S.cells[c])}</span></li>`).join('')}${rules.map(k => `<li><span>${RULES[k][0]}</span><span>${pct(S.sandhi[k])}</span></li>`).join('')}${hv.map(p => `<li><span>${flat(p.pair.a)} and ${flat(p.pair.b)}</span><span>needs work</span></li>`).join('')}${mix.map(([t, n]) => `<li><span>${t}</span><span>${n}×</span></li>`).join('')}</ul></details><button data-act="copy">Copy my progress</button><div id="copied"></div>` : '<p class="privacy">Recordings are never saved or sent anywhere.</p>'}
  ${Clips.any ? `<button data-act="voice">Voice: ${VOICES[S.voice] || VOICES.mix}</button>` : ''}`;
  on('go', b => begin(b.dataset.mode)); on('copy', copy); on('map', () => map());
  on('voice', () => { S.voice = { mix: 'f', f: 'm', m: 'mix' }[S.voice] || 'mix'; save(); home(); say('你好'); });
}
/* ---------- the tone pair map: 4 first tones by 5 second tones ---------- */
function map(sel) {
  hush(); R = null; const cls = c => { const v = S.cells[c], r = rate_(v); return !v || v[1] < 3 ? '' : r < .7 ? 'weak' : r < .9 ? 'fair' : 'strong'; };
  const lab = c => c.replace('-', '+').replace('0', '·');
  $app.innerHTML = `<div class="top"><button data-act="home">Back</button><span>Tone pair map</span></div>
  <p>Rows are the first tone, columns the second. · is the light tone. Red pairs are weak, green are strong.</p>
  <div class="grid" role="group" aria-label="Tone pairs"><span></span>${[1, 2, 3, 4, 0].map(n => `<b>${n || '·'}</b>`).join('')}
  ${[1, 2, 3, 4].map(a => `<b>${a}</b>${[1, 2, 3, 4, 0].map(b => { const c = `${a}-${b}`, v = S.cells[c]; return `<button data-act="cell" data-c="${c}" class="${cls(c)}" aria-pressed="${sel === c}" aria-label="Tone pair ${c}, ${pct(v)}">${lab(c)}<small>${v ? Math.round(100 * v[0] / v[1]) + '%' : '–'}</small></button>`; }).join('')}`).join('')}</div>
  ${sel ? `<section class="card"><h2>Tone pair ${lab(sel)}${sel === '3-3' ? ', said as 2+3' : ''}</h2><p class="soft">${pct(S.cells[sel])}</p>
  ${TONE_PAIRS[sel].map((w, i) => `<div class="row"><button class="mode" data-act="hw" data-i="${i}"><span>${flat(w)} ${w.hz}<small>${w.en}</small></span></button><button style="flex:none" data-act="hs" data-i="${i}">Slowly</button></div>`).join('')}
  ${chart(TONE_PAIRS[sel][0], null)}
  <button class="main" data-act="drill">Drill ${lab(sel)} against its row</button></section>` : '<p class="note">Tap a pair to hear its words and drill it.</p>'}`;
  on('home', () => { hush(); home(); }); on('cell', b => map(b.dataset.c));
  if (sel) { on('hw', b => say(TONE_PAIRS[sel][+b.dataset.i].hz)); on('hs', b => say(TONE_PAIRS[sel][+b.dataset.i].hz, .45)); on('drill', () => begin('tonepairs', sel)); }
  scrollTo(0, 0);
}
// focus: drill one tone pair cell against the other cells that start with the same tone.
function begin(mode, focus) {
  const pool = focus ? POOL[mode].filter(p => p.word.cell[0] === focus[0]) : POOL[mode];
  const left = pool.slice(), queue = [], more = Shared.boost('tone-trainer'), wc = weakCells();
  const extra = p => p.word && p.word.cell ? (focus ? (p.word.cell === focus ? 8 : 0) : wc.includes(p.word.cell) ? 2 : 0) : 0;
  while (queue.length < ROUND) {
    if (!left.length) left.push(...pool.filter(p => p !== queue[queue.length - 1]));
    const wt = p => (S.weight[p.id] || p.start) + extra(p) + Math.max(...(p.pair ? [p.pair.a, p.pair.b] : [p.word]).map(w => more(w.hz))); let x = Math.random() * left.reduce((s, p) => s + wt(p), 0), i = 0;
    while (i < left.length - 1 && (x -= wt(left[i])) > 0) i++;
    queue.push(left.splice(i, 1)[0]);
  }
  R = { mode, focus, queue, n: 0, right: 0, missed: [], mic: '' }; ask();
}
function ask() {
  cancelRec(); dropTake(); const q = R.queue[R.n];
  Object.assign(R, { q, word: q.pair ? (Math.random() < .5 ? q.pair.a : q.pair.b) : q.word, picks: [], done: false }); draw(); scrollTo(0, 0); say(R.word.hz);
}
function answer(ok, picked) {
  const w = R.word; R.done = true; R.ok = ok; if (ok) R.right++; else R.missed.push(w);
  S.weight[R.q.id] = Math.max(1, Math.min(8, (S.weight[R.q.id] || R.q.start) + (ok ? -1 : 2))); tally(S.modes, R.mode, ok);
  if (R.mode === 'sandhi') tally(S.sandhi, w.rule, ok);
  else if (picked) w.t.forEach((t, i) => { const good = ok || t === picked[i]; tally(S.tones, t, good); if (!good) { const k = `${t}>${picked[i]}`; S.mix[k] = (S.mix[k] || 0) + 1; } });
  if (w.cell) tally(S.cells, w.cell, ok);
  Shared.note('tone-trainer', { hz: w.hz, py: flat(w), en: w.en }, ok);
  save(); draw(); scrollTo(0, 0); document.getElementById('live').textContent = `${ok ? 'Right' : 'Not quite'}. ${flat(w)}, ${w.en}`;
}
function next() { hush(); R.n++; if (R.n < ROUND) ask(); else finish(); }
function leave() { hush(); cancelRec(); dropTake(); R = null; home(); }
// Which syllables are asked: one in the sandhi gauntlet, all of them otherwise.
const asked = w => R.mode === 'sandhi' ? [w.k] : w.t.map((_, i) => i);
function draw() {
  if (!R) return; const w = R.word, p = R.q.pair, sh = R.mode === 'sandhi';
  const top = `<div class="top"><button data-act="leave">Stop</button><div class="bar" role="progressbar" aria-label="Words finished" aria-valuemin="0" aria-valuemax="${ROUND}" aria-valuenow="${R.n}"><i style="width:${100 * R.n / ROUND}%"></i></div><span>${R.n + 1}/${ROUND}</span></div>`;
  if (!R.done) {
    const syl = sylls(w.py).map(bare);
    const head = p ? '<h2>Which word did you hear?</h2>'
      : sh ? `<div class="word">${w.hz}</div><div class="bare">${syl.map((s, i) => i === w.k ? `<u>${s}</u>` : s).join(' ')}</div><h2>Which tone does “${syl[w.k]}” have here?</h2>`
      : `<div class="bare">${syl.join('')}</div><h2>${w.t.length > 1 ? 'Which tones did you hear?' : 'Which tone did you hear?'}</h2>`;
    const pick = p ? `<div class="row pair">${['a', 'b'].map(k => `<button data-act="pair" data-k="${k}">${flat(p[k])}<small>${p[k].en}</small></button>`).join('')}</div>`
      : w.t.length === 1 || sh ? `<div class="tones">${[1, 2, 3, 4].map(n => `<button data-act="tone" data-i="${sh ? w.k : 0}" data-n="${n}">${icon(n)}<span>${n} ${NAME[n]}</span></button>`).join('')}</div>`
      : `<section class="card">${syl.map((s, i) => `<b>${s}</b><div class="mini" role="group" aria-label="Tone for ${s}"${i ? '' : ' style="grid-template-columns:repeat(4,1fr)"'}>${[1, 2, 3, 4, ...(i ? [0] : [])].map(n => `<button data-act="tone" data-i="${i}" data-n="${n}" aria-pressed="${R.picks[i] === n}">${icon(n)}${NAME[n]}</button>`).join('')}</div>`).join('')}</section>`;
    $app.innerHTML = `${top}<section class="card stage">${dial}${head}${replay}</section>${pick}`;
  } else {
    const tones = w.t.map(n => n ? `${n} ${NAME[n]}` : 'light').join(', then ');
    const got = R.ok || p ? '' : sh ? ` You picked ${NAME[R.picks[w.k]]}.` : ` You picked ${R.picks.map(n => NAME[n]).join(', then ')}.`;
    const changed = w.b && !same(w.b, w.t);
    const written = sh ? `<p class="verdict"><b>Written</b> ${w.pb} (${plus(w.b)})<br><b>Said</b> ${w.py} (${plus(w.t)})<br>${RULES[w.rule][1]}</p>`
      : changed ? `<p class="verdict"><b>Written</b> ${plus(w.b)}, <b>said</b> ${plus(w.t)}. A third tone before a third tone rises.</p>` : '';
    const cell = w.cell ? ` Tone pair ${w.cell.replace('-', '+').replace('0', 'light')}.` : '';
    $app.innerHTML = `${top}<section class="card"><div><b class="${R.ok ? 'good' : 'bad'}">${R.ok ? 'Right' : 'Not quite'}</b><div class="word">${flat(w)} <span class="soft">${w.hz}</span></div><span class="soft">${w.en}. Tone ${tones}.${cell}${got}</span></div>
    ${written}${chart(w, R.line)}
    ${R.read ? `<p class="verdict">${R.read}</p>` : p ? `<p class="verdict">${p.tip}</p>` : ''}
    ${R.mic ? '' : `<div class="row">${p ? `<button data-act="ha">Hear ${flat(p.a)}</button><button data-act="hb">Hear ${flat(p.b)}</button>` : '<button data-act="hear">Hear it</button><button data-act="slow">Slowly</button>'}</div>`}
    ${url ? '<div class="row"><button data-act="mine">Play mine</button><button data-act="both">Mine, then it</button></div>' : ''}
    ${!canRecord ? '' : R.mic === 'on' ? '<button class="say rec" data-act="stop">Recording. Tap when done</button>' : R.mic ? '<button class="say" disabled>Waiting for the microphone</button>' : `<button class="say" data-act="rec">${url ? 'Say it again' : 'Now say it'}</button>`}</section>
    ${R.msg ? `<p class="note">${R.msg}</p>` : ''}<button class="main" data-act="next">${R.n + 1 < ROUND ? 'Next' : 'See results'}</button>`;
  }
  on('leave', leave); on('hear', () => say(w.hz)); on('slow', () => say(w.hz, .45)); on('next', next); on('rec', startRec); on('stop', stopRec);
  on('mine', () => playMine(false)); on('both', () => playMine(true));
  if (p) { on('ha', () => say(p.a.hz)); on('hb', () => say(p.b.hz)); }
  // Tone mix-ups are only counted when both words are one syllable.
  on('pair', b => { if (!R.done) { const c = p[b.dataset.k]; answer(c === w, w.t.length === 1 && c.t.length === 1 && (w.t[0] !== c.t[0] || c === w) ? c.t : null); } });
  on('tone', b => {
    if (R.done) return; R.picks[+b.dataset.i] = +b.dataset.n; const idx = asked(w);
    if (!idx.every(i => R.picks[i] !== undefined)) return draw();
    if (sh) answer(R.picks[w.k] === w.t[w.k], null);
    else answer(same(R.picks, w.t) || (!!w.b && same(R.picks, w.b)), R.picks.slice());
  });
}
function finish() {
  const { right, missed, mode, focus } = R; cancelRec(); dropTake(); R = null; S.rounds++; save(); Shared.done('tone-trainer');
  $app.innerHTML = `<header class="result">${seal}<h1>${right} of ${ROUND}</h1></header><p>${missed.length ? 'Tap a word to hear it again. These come up more often next time.' : 'You heard every one.'}</p>
  ${missed.length ? `<section class="card">${[...new Set(missed)].map((w, i) => `<button class="mode" data-act="w" data-i="${i}"><span>${flat(w)}<small>${w.en}</small></span><span>${w.t.map(n => NAME[n]).join(', ')}</span></button>`).join('')}</section>` : ''}
  <button class="main" data-act="again">Another round</button>${mode === 'tonepairs' ? '<button data-act="map">Tone pair map</button>' : ''}<button data-act="home">Finish</button>`;
  const list = [...new Set(missed)]; on('w', b => say(list[+b.dataset.i].hz)); on('again', () => begin(mode, focus)); on('home', () => { hush(); home(); }); on('map', () => map(focus)); scrollTo(0, 0);
}
function report() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const cells = CELLS.filter(c => S.cells[c]).sort((a, b) => rate_(S.cells[a]) - rate_(S.cells[b])).slice(0, 5);
  return `### ${iso}: Tone Trainer\n- Rounds: ${S.rounds}\n${Object.entries(MODES).map(([m, [n]]) => `- ${n}: ${pct(S.modes[m])}`).join('\n')}\n- By tone: ${[1, 2, 3, 4, 0].filter(n => S.tones[n]).map(n => `${NAME[n]} ${pct(S.tones[n])}`).join('; ') || 'none yet'}\n- Weakest tone pairs: ${cells.map(c => `${c.replace('-', '+')} ${pct(S.cells[c])}`).join('; ') || 'none yet'}\n- Sandhi: ${Object.keys(RULES).filter(k => S.sandhi[k]).map(k => `${RULES[k][0]} ${pct(S.sandhi[k])}`).join('; ') || 'none yet'}\n- Mixed up most: ${[...heavy().map(p => `${flat(p.pair.a)}/${flat(p.pair.b)}`), ...worstMix().map(([t, n]) => `${t} x${n}`)].join('; ') || 'none'}\n- Listening scores only. Speaking is not scored.`;
}
async function copy() {
  const box = document.getElementById('copied'), text = report();
  try { await navigator.clipboard.writeText(text); box.innerHTML = '<p class="note" role="status">Copied. Paste it into your study notes.</p>'; }
  catch (e) { box.innerHTML = '<p class="note">Copying was blocked. Select the text below instead.</p><textarea rows="7" readonly></textarea>'; const a = box.querySelector('textarea'); a.value = text; a.focus(); a.select(); }
}
home();
}
