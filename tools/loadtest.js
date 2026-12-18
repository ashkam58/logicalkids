/* Developer test: opens the app in a frame with an eager child who presses Play at once,
   and times how long any picture is blank. Use it on a deliberately slow server. */
export async function run() {
  const until = async (f, ms = 20000) => { const t = performance.now(); let v; while (!(v = f()) && performance.now() - t < ms) await new Promise(r => setTimeout(r, 8)); return v; };
  await fetch('/__log').catch(() => {}); document.body.innerHTML = ''; const fr = document.createElement('iframe'); Object.assign(fr, { width: 1200, height: 800 }); const t0 = performance.now(); fr.src = '/app1-mix-up/'; document.body.append(fr);
  const W = await until(() => fr.contentWindow.LQ && fr.contentWindow), D = W.document, $ = s => D.querySelector(s), out = { msToPlayButton: Math.round(performance.now() - t0) }; W.Sound.set('voice', false);
  const blanks = {}, jobs = []; let shown = 0;
  new W.MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; (n.matches('img') ? [n] : [...n.querySelectorAll('img')]).forEach(i => { shown++; if (i.complete && i.naturalWidth) return; const t = performance.now(), name = i.src.split('/').pop(); jobs.push(new Promise(r => { i.addEventListener('load', () => { blanks[name] = Math.max(blanks[name] || 0, Math.round(performance.now() - t)); r(); }); i.addEventListener('error', r); })); }); }))).observe(D.body, { childList: true, subtree: true });
  const t1 = performance.now(), labels = new Set(); $('[data-play]').click(); await until(() => { const b = $('[data-play]'); if (b) labels.add(b.textContent.trim()); return $('[data-skip]'); }); out.msWaitAfterPlay = Math.round(performance.now() - t1); out.playSaid = [...labels].slice(0, 3);
  $('[data-skip]').click(); (await until(() => $('[data-s=guess]'))).click(); await until(() => $('.thing')); out.hatsBlank = [...D.querySelectorAll('.thing img')].filter(i => !i.complete || !i.naturalWidth).length;
  const T = await W.eval("import('/tools/autoplay.js')"); try { await T.lessons(); await T.level('hard'); await T.level('boss'); out.play = 'finished'; } catch (e) { out.play = 'FAIL ' + e.message; }
  await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 1500))]); out.picturesShown = shown; out.blankPictures = blanks; out.errors = T.report.errors;
  const log = await fetch('/__log').then(r => r.json()).catch(() => null); if (log) out.downloadedTwice = Object.entries(log).filter(x => x[1] > 1).map(x => x[0]); W.localStorage.clear(); return out;
}
