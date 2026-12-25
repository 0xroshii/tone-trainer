// Plays recorded Mandarin clips (audio/<hash>.mp3) and falls back to the device voice.
// CLIPS maps the exact text of a clip to [normal female, normal male, slow female, slow male].
// build.py fills CLIPS for index.html; the one-file offline build gets {} and always uses the device voice.
// Both Mandarin games carry an identical copy of this file.
const Clips = (() => {
  const list = typeof CLIPS === 'object' && CLIPS ? CLIPS : {}, LATE = 2500;
  let el = null, run = 0, timer = 0;
  const any = Object.keys(list).length > 0;
  const has = parts => parts.length > 0 && parts.every(p => Array.isArray(list[p]));
  function stop() {
    run++; clearTimeout(timer);
    if (el) { el.onended = el.onerror = el.onplaying = null; try { el.pause(); } catch (e) {} }
  }
  // parts: clip texts in order. who: 0 female, 1 male. Calls fallback() at most once if a clip cannot play.
  // Returns false straight away when there is no clip, so the caller can use the device voice.
  function play(text, parts, slow, who, fallback) {
    stop();
    if (!any || !has(parts) || typeof Audio === 'undefined') return false;
    const mine = run; let i = 0;
    if (!el) { el = new Audio(); el.preload = 'auto'; }
    const fail = () => { if (mine !== run) return; stop(); fallback(); };
    const one = () => {
      if (mine !== run) return;
      clearTimeout(timer); timer = setTimeout(fail, LATE);
      el.onplaying = () => { if (mine === run) clearTimeout(timer); };
      el.onended = () => { if (mine === run && ++i < parts.length) setTimeout(one, 60); };
      el.onerror = fail;
      el.dataset.say = text; el.src = 'audio/' + list[parts[i]][(slow ? 2 : 0) + (who ? 1 : 0)];
      try { const p = el.play(); if (p && p.catch) p.catch(fail); } catch (e) { fail(); }
    };
    one(); return true;
  }
  return { any, has, play, stop };
})();
