// Reads the pitch of a short recording. Pure functions: samples in, numbers out.
const HOP = .01;
function pitchTrack(input, inRate) {
  const step = Math.max(1, Math.round(inRate / 12000)), rate = inRate / step, x = new Float32Array(Math.floor(input.length / step));
  for (let i = 0; i < x.length; i++) { let s = 0; for (let k = 0; k < step; k++) s += input[i * step + k]; x[i] = s / step; }
  const lo = Math.floor(rate / 500), hi = Math.ceil(rate / 50), size = Math.round(rate * .03), hop = rate * HOP, out = [];
  for (let at = 0; at + size + hi < x.length; at += hop) {
    const s = Math.floor(at); let e = 0; for (let i = 0; i < size; i++) e += x[s + i] ** 2;
    out.push({ t: at / rate, level: Math.sqrt(e / size), s, hz: 0 });
  }
  const loud = out.map(f => f.level).sort((a, b) => a - b), top = loud[Math.floor(loud.length * .97)] || 0;
  if (top < .003) return out;
  const n = new Float32Array(hi + 2);
  for (const f of out) {
    if (f.level < top * .12) continue;
    let max = 0;
    for (let lag = lo - 1; lag <= hi + 1; lag++) {
      let ac = 0, en = 0; for (let i = 0; i < size; i++) { const a = x[f.s + i], b = x[f.s + i + lag] || 0; ac += a * b; en += a * a + b * b; }
      n[lag] = en ? 2 * ac / en : 0; if (lag >= lo && n[lag] > max) max = n[lag];
    }
    if (max < .5) continue;
    for (let lag = lo; lag <= hi; lag++) if (n[lag] >= max * .9 && n[lag] >= n[lag - 1] && n[lag] >= n[lag + 1]) {
      const a = n[lag - 1], b = n[lag], c = n[lag + 1], d = a - 2 * b + c; f.hz = rate / (lag + (d ? .5 * (a - c) / d : 0)); break;
    }
  }
  return out;
}
// The spoken word as {x: 0..1, st: semitones}, or null when there is too little voice to read.
function contour(track, syllables) {
  const v = track.filter(f => f.hz).map(f => ({ t: f.t, st: 12 * Math.log2(f.hz / 100) }));
  const gap = syllables > 1 ? .28 : .16, runs = [];
  for (const p of v) {
    const r = runs[runs.length - 1], q = r && r[r.length - 1];
    if (q && p.t - q.t <= gap) r.push(p); else runs.push([p]);
  }
  let r = runs.sort((a, b) => b.length - a.length)[0];
  if (!r || r.length < 7) return null;
  const mid = r.map(p => p.st).sort((a, b) => a - b)[r.length >> 1];
  r = r.map(p => { let st = p.st; while (st - mid > 9) st -= 12; while (mid - st > 9) st += 12; return { t: p.t, st }; });
  const smooth = r.map((p, i) => { const k = Math.min(2, i, r.length - 1 - i), near = r.slice(i - k, i + k + 1).map(q => q.st).sort((a, b) => a - b); return { t: p.t, st: near[k] }; });
  // Word edges are often creaky, so drop end points that jump away from the rest.
  const jump = (a, b) => Math.abs(smooth[a].st - smooth[b].st) > 2.5;
  let from = 0, to = smooth.length - 1;
  for (let i = 0; i < smooth.length * .25; i++) if (jump(i, i + 1)) from = i + 1;
  for (let i = smooth.length - 1; i > smooth.length * .75; i--) if (jump(i, i - 1)) to = i - 1;
  const cut = Math.floor((to - from) * .06); r = smooth.slice(from + cut, to + 1 - cut);
  if (r.length < 5) return null;
  const a = r[0].t, len = r[r.length - 1].t - a;
  return r.map(p => ({ x: (p.t - a) / len, st: p.st }));
}
function shape(c) {
  const avg = (a, b) => { const p = c.filter(q => q.x >= a && q.x <= b); return p.reduce((s, q) => s + q.st, 0) / p.length; };
  const s = avg(0, .15), e = avg(.85, 1); let low = Infinity, at = 0;
  for (let x = .15; x <= .85; x += .05) { const v = avg(x - .06, x + .06); if (v < low) { low = v; at = x; } }
  if (s - low >= .5 && e - low >= 1.2 && at > .2) return 'scoop';
  if (e - s >= 1.5) return 'rise';
  if (s - e >= 1.5) return 'fall';
  return 'level';
}
// Does the shape suit the tone? 'maybe' is a low flat third tone: the line shows shape, not height.
function fits(tone, sh) {
  if (tone === 3 && sh === 'level') return 'maybe';
  return ({ 1: ['level'], 2: ['rise', 'scoop'], 3: ['scoop', 'fall'], 4: ['fall'] }[tone] || []).includes(sh) ? 'yes' : 'no';
}
if (typeof module !== 'undefined') module.exports = { pitchTrack, contour, shape, fits };
