{
const $app = document.getElementById('app'), KEY = 'tone-trainer.v1', ROUND = 10;
const NAME = ['light', 'high', 'rising', 'low', 'falling'];
const MODES = {
  pairs: ['Mix-ups', 'Two words that get confused. Which did you hear?'],
  one: ['One syllable', 'Pick the tone you hear.'],
  two: ['Two syllables', 'Pick a tone for each syllable.']
};
// Pairs start heavier when they are common trouble spots.
const POOL = {
  pairs: PAIRS.map((p, i) => ({ id: `${p.a.hz}/${p.b.hz}`, start: i < 2 ? 4 : 2, pair: p })),
  one: ONE.map(w => ({ id: w.hz, start: 2, word: w })), two: TWO.map(w => ({ id: w.hz, start: 2, word: w }))
};
const flat = w => w.py.replace(/\./g, '');
const bare = s => s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');

/* ---------- saved progress (never includes recordings) ---------- */
let S = { weight: {}, modes: {}, tones: {}, mix: {}, rounds: 0 }, canSave = true;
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
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { pickVoice(); if (!R) home(); };
setTimeout(() => { if (!voicesKnown) { voicesKnown = true; if (!R) home(); } }, 2500);
function hush() { talk++; try { speechSynthesis.cancel(); } catch (e) {} if (player) { player.onended = player.onerror = null; player.pause(); player = null; } }
function say(text, rate = .8) {
  hush(); if (!('speechSynthesis' in window)) return; if (!voice) pickVoice();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; if (voice) u.voice = voice; u.rate = rate; speechSynthesis.speak(u);
}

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
  return t.map((n, i) => one(n, i === 1, t[0]).map(([x, y]) => [(i ? .53 : 0) + x * .47, y]));
}
const X = x => 14 + x * 292, Y = l => 136 - (l - 1) * 29;
const path = p => p.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
function yourLine(word, line) {
  const segs = target(word.t), end = segs[segs.length - 1].slice(-1)[0][0];
  const at = x => { for (const s of segs) for (let i = 1; i < s.length; i++) if (x >= s[i - 1][0] && x <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (x - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return null; };
  // Match average height, because every voice sits at its own pitch. Only the shape is compared.
  const both = line.map(p => [p.st / 2.6, at(p.x * end)]).filter(p => p[1] !== null), shift = both.reduce((s, p) => s + p[1] - p[0], 0) / (both.length || 1);
  return line.map(p => [p.x * end, Math.max(.75, Math.min(5.25, p.st / 2.6 + shift))]);
}
function chart(word, line) {
  let you = ''; if (line) { const pts = yourLine(word, line); const gap = 3.5 * pts.slice(1).map((q, i) => q[0] - pts[i][0]).sort((a, b) => a - b)[(pts.length - 1) >> 1]; let seg = [pts[0]]; const segs = [seg]; for (let i = 1; i < pts.length; i++) { if (pts[i][0] - pts[i - 1][0] > gap) segs.push(seg = []); seg.push(pts[i]); } you = segs.map(s => `<path d="${path(s)}" fill="none" stroke="#c4204f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join(''); }
  return `<svg class="chart" viewBox="0 0 320 152" role="img" aria-label="Target: ${word.t.map(n => NAME[n]).join(', then ')}${line ? '. Your line is drawn on top.' : ''}">${[1, 2, 3, 4, 5].map(l => `<path d="M8 ${Y(l)}H312" stroke="#e3e7f2"/>`).join('')}
  ${target(word.t).map(s => `<path d="${path(s)}" fill="none" stroke="#a9c8f5" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}${you}</svg>`;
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

/* ---------- screens ---------- */
let R = null;
function on(a, fn) { $app.querySelectorAll(`[data-act="${a}"]`).forEach(b => b.onclick = () => fn(b)); }
const pct = v => v && v[1] ? `${v[0]} of ${v[1]} right` : 'New';
const worstMix = () => Object.entries(S.mix).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => { const [a, b] = k.split('>'); return [`${NAME[a]} heard as ${NAME[b]}`, n]; });
const heavy = () => POOL.pairs.filter(p => (S.weight[p.id] || 0) > p.start).sort((a, b) => S.weight[b.id] - S.weight[a.id]).slice(0, 3);
function home() {
  const mix = worstMix(), hv = heavy(), played = Object.keys(S.modes).length;
  $app.innerHTML = `<h1>Tone Trainer</h1><p>Hear it, pick the tone, then say it and see the shape of your voice.</p>
  ${voicesKnown && !voice ? '<p class="note">No Mandarin voice found, so words may be silent or sound wrong. On iPhone or Mac, add a Chinese (China mainland) voice under Settings, Accessibility, Spoken Content.</p>' : ''}${canSave ? '' : '<p class="note">This browser is not saving progress. Private browsing can cause that.</p>'}
  ${Object.entries(MODES).map(([m, [n, d]]) => `<button class="mode" data-act="go" data-mode="${m}"><span>${n}<small>${d}</small></span><span>${pct(S.modes[m])}</span></button>`).join('')}
  <section class="card"><div class="mini" style="grid-template-columns:repeat(4,1fr);text-align:center">${[1, 2, 3, 4].map(n => `<span>${icon(n)}<br><b>${n}</b> ${NAME[n]}</span>`).join('')}</div></section>
  ${played ? `<details class="card"><summary>My tones</summary><ul>${[1, 2, 3, 4, 0].filter(n => S.tones[n]).map(n => `<li><span>${n ? `Tone ${n}, ` : ''}${NAME[n]}</span><span>${pct(S.tones[n])}</span></li>`).join('')}${hv.map(p => `<li><span>${flat(p.pair.a)} and ${flat(p.pair.b)}</span><span>needs work</span></li>`).join('')}${mix.map(([t, n]) => `<li><span>${t}</span><span>${n}×</span></li>`).join('')}</ul></details><button data-act="copy">Copy my progress</button><div id="copied"></div>` : '<p>Recordings are never saved or sent anywhere.</p>'}`;
  on('go', b => begin(b.dataset.mode)); on('copy', copy);
}
function begin(mode) {
  const left = POOL[mode].slice(), queue = [], more = Shared.boost('tone-trainer');
  while (queue.length < ROUND) {
    if (!left.length) left.push(...POOL[mode].filter(p => p !== queue[queue.length - 1]));
    const wt = p => (S.weight[p.id] || p.start) + Math.max(...(p.pair ? [p.pair.a, p.pair.b] : [p.word]).map(w => more(w.hz))); let x = Math.random() * left.reduce((s, p) => s + wt(p), 0), i = 0;
    while (i < left.length - 1 && (x -= wt(left[i])) > 0) i++;
    queue.push(left.splice(i, 1)[0]);
  }
  R = { mode, queue, n: 0, right: 0, missed: [], mic: '' }; ask();
}
function ask() {
  cancelRec(); dropTake(); const q = R.queue[R.n];
  Object.assign(R, { q, word: q.pair ? (Math.random() < .5 ? q.pair.a : q.pair.b) : q.word, picks: [], done: false }); draw(); scrollTo(0, 0); say(R.word.hz);
}
function answer(ok, picked) {
  const w = R.word; R.done = true; R.ok = ok; if (ok) R.right++; else R.missed.push(w);
  S.weight[R.q.id] = Math.max(1, Math.min(8, (S.weight[R.q.id] || R.q.start) + (ok ? -1 : 2))); tally(S.modes, R.mode, ok);
  if (picked) w.t.forEach((t, i) => { tally(S.tones, t, t === picked[i]); if (t !== picked[i]) { const k = `${t}>${picked[i]}`; S.mix[k] = (S.mix[k] || 0) + 1; } });
  Shared.note('tone-trainer', { hz: w.hz, py: flat(w), en: w.en }, ok);
  save(); draw(); scrollTo(0, 0); document.getElementById('live').textContent = `${ok ? 'Right' : 'Not quite'}. ${flat(w)}, ${w.en}`;
}
function next() { hush(); R.n++; if (R.n < ROUND) ask(); else finish(); }
function leave() { hush(); cancelRec(); dropTake(); R = null; home(); }
function draw() {
  if (!R) return; const w = R.word, p = R.q.pair;
  const top = `<div class="top"><button data-act="leave">Stop</button><div class="bar" role="progressbar" aria-label="Words finished" aria-valuemin="0" aria-valuemax="${ROUND}" aria-valuenow="${R.n}"><i style="width:${100 * R.n / ROUND}%"></i></div><span>${R.n + 1}/${ROUND}</span></div>`;
  if (!R.done) {
    const syl = w.py.split('.').map(bare), hear = `<div class="row" style="width:100%"><button data-act="hear">Hear it again</button><button data-act="slow">Slowly</button></div>`;
    const head = p ? '<h2>Which word did you hear?</h2>' : `<div class="bare">${syl.join('')}</div><h2>${w.t.length > 1 ? 'Which tones did you hear?' : 'Which tone did you hear?'}</h2>`;
    const pick = p ? `<div class="row pair">${['a', 'b'].map(k => `<button data-act="pair" data-k="${k}">${flat(p[k])}<small>${p[k].en}</small></button>`).join('')}</div>`
      : w.t.length === 1 ? `<div class="tones">${[1, 2, 3, 4].map(n => `<button data-act="tone" data-i="0" data-n="${n}">${icon(n)}<span>${n} ${NAME[n]}</span></button>`).join('')}</div>`
      : `<section class="card">${syl.map((s, i) => `<b>${s}</b><div class="mini" role="group" aria-label="Tone for ${s}"${i ? '' : ' style="grid-template-columns:repeat(4,1fr)"'}>${[1, 2, 3, 4, ...(i ? [0] : [])].map(n => `<button data-act="tone" data-i="${i}" data-n="${n}" aria-pressed="${R.picks[i] === n}">${icon(n)}${NAME[n]}</button>`).join('')}</div>`).join('')}</section>`;
    $app.innerHTML = `${top}<section class="card grow">${head}${hear}</section>${pick}`;
  } else {
    const tones = w.t.map(n => n ? `${n} ${NAME[n]}` : 'light').join(', then '), got = !R.ok && !p ? ` You picked ${R.picks.map(n => NAME[n]).join(', then ')}.` : '';
    $app.innerHTML = `${top}<section class="card"><div><b class="${R.ok ? 'good' : 'bad'}">${R.ok ? 'Right' : 'Not quite'}</b><div class="word">${flat(w)}</div><span class="soft">${w.en}. Tone ${tones}.${got}</span></div>
    ${chart(w, R.line)}
    ${R.read ? `<p class="verdict">${R.read}</p>` : p ? `<p class="verdict">${p.tip}</p>` : ''}
    ${R.mic ? '' : `<div class="row">${p ? `<button data-act="ha">Hear ${flat(p.a)}</button><button data-act="hb">Hear ${flat(p.b)}</button>` : '<button data-act="hear">Hear it</button><button data-act="slow">Slowly</button>'}</div>`}
    ${url ? '<div class="row"><button data-act="mine">Play mine</button><button data-act="both">Mine, then it</button></div>' : ''}
    ${!canRecord ? '' : R.mic === 'on' ? '<button class="say rec" data-act="stop">Recording. Tap when done</button>' : R.mic ? '<button class="say" disabled>Waiting for the microphone</button>' : `<button class="say" data-act="rec">${url ? 'Say it again' : 'Now say it'}</button>`}</section>
    ${R.msg ? `<p class="note">${R.msg}</p>` : ''}<button class="main" data-act="next">${R.n + 1 < ROUND ? 'Next' : 'See results'}</button>`;
  }
  on('leave', leave); on('hear', () => say(w.hz)); on('slow', () => say(w.hz, .45)); on('next', next); on('rec', startRec); on('stop', stopRec);
  on('mine', () => playMine(false)); on('both', () => playMine(true));
  if (p) { on('ha', () => say(p.a.hz)); on('hb', () => say(p.b.hz)); }
  on('pair', b => { if (!R.done) { const c = p[b.dataset.k]; answer(c === w, w.t[0] !== c.t[0] || c === w ? c.t : null); } });
  on('tone', b => { if (R.done) return; R.picks[+b.dataset.i] = +b.dataset.n; if (w.t.every((_, i) => R.picks[i] !== undefined)) answer(w.t.every((t, i) => t === R.picks[i]), R.picks.slice()); else draw(); });
}
function finish() {
  const { right, missed, mode } = R; cancelRec(); dropTake(); R = null; S.rounds++; save(); Shared.done('tone-trainer');
  $app.innerHTML = `<h1>${right} of ${ROUND}</h1><p>${missed.length ? 'Tap a word to hear it again. These come up more often next time.' : 'You heard every one.'}</p>
  ${missed.length ? `<section class="card">${[...new Set(missed)].map((w, i) => `<button class="mode" data-act="w" data-i="${i}"><span>${flat(w)}<small>${w.en}</small></span><span>${w.t.map(n => NAME[n]).join(', ')}</span></button>`).join('')}</section>` : ''}
  <button class="main" data-act="again">Another round</button><button data-act="home">Finish</button>`;
  const list = [...new Set(missed)]; on('w', b => say(list[+b.dataset.i].hz)); on('again', () => begin(mode)); on('home', () => { hush(); home(); }); scrollTo(0, 0);
}
function report() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `### ${iso}: Tone Trainer\n- Rounds: ${S.rounds}\n${Object.entries(MODES).map(([m, [n]]) => `- ${n}: ${pct(S.modes[m])}`).join('\n')}\n- By tone: ${[1, 2, 3, 4, 0].filter(n => S.tones[n]).map(n => `${NAME[n]} ${pct(S.tones[n])}`).join('; ') || 'none yet'}\n- Mixed up most: ${[...heavy().map(p => `${flat(p.pair.a)}/${flat(p.pair.b)}`), ...worstMix().map(([t, n]) => `${t} x${n}`)].join('; ') || 'none'}\n- Listening scores only. Speaking is not scored.`;
}
async function copy() {
  const box = document.getElementById('copied'), text = report();
  try { await navigator.clipboard.writeText(text); box.innerHTML = '<p class="note" role="status">Copied. Paste it into your study notes.</p>'; }
  catch (e) { box.innerHTML = '<p class="note">Copying was blocked. Select the text below instead.</p><textarea rows="7" readonly></textarea>'; const a = box.querySelector('textarea'); a.value = text; a.focus(); a.select(); }
}
home();
}
