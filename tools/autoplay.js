/* Developer test: plays the real app through its real buttons. In the app's page:
   await import('/tools/autoplay.js').then(m => m.level('easy'))                                        */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const L = window.Logic, C = window.Content, PR = C.PROPS;
export const report = { screens: 0, scroll: {}, wide: {}, small: {}, errors: [] };
window.addEventListener('error', e => report.errors.push(e.message)); window.addEventListener('unhandledrejection', e => report.errors.push(String(e.reason)));
export const until = (f, what = 'condition', ms = 9000) => new Promise((res, rej) => { const t0 = performance.now(), go = () => { const v = f(); if (v) res(v); else if (performance.now() - t0 > ms) rej(new Error('timed out: ' + what)); else setTimeout(go, 25); }; go(); });

export function audit(id) {
  const st = $('#stage'), over = st.scrollHeight - st.clientHeight; report.screens++;
  if (over > 4) report.scroll[id] = over;
  const w = innerWidth, bad = $$('#stage *').filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 2 || r.left < -2) && !e.closest('.gone,.actors,svg,.hcast'); }); if (bad.length) report.wide[id] = bad[0].className || bad[0].tagName;
  const small = $$('#stage button:not([disabled])').filter(b => { const r = b.getBoundingClientRect(); return r.width && (r.width < 44 || r.height < 44); }); if (small.length) report.small[id] = small[0].className + ' ' + Math.round(small[0].getBoundingClientRect().width) + 'x' + Math.round(small[0].getBoundingClientRect().height);
}
const find = cls => until(() => { const e = $('#stage .screen.' + cls); return e && !$('.sheet') && e; }, cls);
const cell = x => $(`.cell[data-c="${x.c}"][data-f="${x.f}"][data-i="${x.i}"]`);
export async function solve(q, o = {}) {
  const el = await find('q' + q.type); if (o.audit !== false) audit(q.id);
  if (q.type === 'grid') { const w = L.solutions(q.p, PR)[0]; if (o.wrong) { const [a, b] = [w[0].indexOf(0), w[0].indexOf(1)]; q.p.cats.forEach((c, ci) => q.p.friends.forEach((_, f) => { const i = ci ? w[ci][f] : f === a ? 1 : f === b ? 0 : w[0][f]; cell({ c: ci, f, i }).click(); cell({ c: ci, f, i }).click(); })); $('[data-send]').click(); if ($('.sheet')) throw new Error('wrong answer accepted'); report.nudge = $('.say .words').textContent; $$('.cell').forEach(b => { while (b.dataset.v !== '0') b.click(); }); } q.p.cats.forEach((_, c) => q.p.friends.forEach((_, f) => { const b = cell({ c, f, i: w[c][f] }); b.click(); b.click(); })); await until(() => !$('[data-send]').disabled, 'deliver ready'); $('[data-send]').click(); }
  if (q.type === 'blow') { const W = L.worlds(q.p); for (let n = 0; n < q.p.clues.length; n++) { const K = L.compile(q.p, q.p.clues[n], PR); for (const b of $$('.wbtn:not(.gone)', el)) if (!K.test(W[b.dataset.k])) b.click(); if (n < q.p.clues.length - 1) (await until(() => $('.bar [data-go]', el), 'next clue')).click(), await until(() => $(`.clue[data-clue="${n + 1}"]`, el), 'clue ' + (n + 1)); } }
  if (q.type === 'judge') { const [c, f, i] = q.cell, v = L.judge(q.p, PR, { c, f, i }, q.marks).v; if (o.wrong) { $(`[data-v="${v === 0 ? 1 : 0}"].btn`).click(); audit(q.id + ' hint'); } $(`.btn[data-v="${v}"]`).click(); }
  if (q.type === 'bug') cell(C.solution(q).cell).click();
  if (q.type === 'pick') { const k = C.solution(q).index; if (o.wrong) { $('[data-hint]').click(); $(`[data-o="${(k + 1) % q.options.length}"]`).click(); audit(q.id + ' hint'); } $(`[data-o="${k}"]`).click(); }
  return until(() => $('.sheet'), 'result sheet for ' + q.id);
}
export async function next(sel = '[data-go]') { (await until(() => $('.sheet ' + sel), 'sheet button')).click(); await until(() => !$('.sheet') || $('.jam'), 'sheet closed'); const j = $('.jam [data-x]'); if (j) { audit('jam'); j.click(); } }
export async function level(id, o = {}) {
  delete window.UI.S.pos[id]; window.UI.S.streak = 0; window.LQ.go(id); if (id === 'boss') { for (let k = 0; k < 2; k++) { const b = await until(() => $('.film [data-go]:not([data-used])'), 'boss story'); audit('story'); b.dataset.used = 1; b.click(); } }
  for (const q of C.LEVELS[id].qs) { const s = await solve(q, o); const r = $('.sin', s).getBoundingClientRect(); if (r.top < 0) report.scroll[q.id + ' sheet'] = r.top; await next(); }
  if (id === 'boss') for (let k = 0; k < 3; k++) { const b = await until(() => $('.film [data-go]:not([data-used])'), 'ending'); audit('ending ' + k); b.dataset.used = 1; b.click(); }
  await find('center'); audit(id + ' done'); return report;
}
export async function lessons() {
  window.LQ.go('guess'); const give = async (ans, n) => { await find('qgive'); audit('give ' + n); for (const b of $$('.thing')) for (const f of $$('.fr:not(.has)')) { if (b.disabled) break; b.click(); f.click(); } await until(() => $('.sheet'), 'give sheet'); }; await give(0, 1); await next(); await give(0, 2); await next(); await find('center');
  window.LQ.go('wind'); await find('qblow'); audit('wind predict'); $('[data-n="2"]').click(); await until(() => !$('.worlds.wait'), 'wind start'); await solve({ type: 'blow', id: 'wind', p: C.LESSON.wind }); await next(); await find('center');
  window.LQ.go('think'); await find('qthink'); audit('think'); for (const [f, i] of [[0, 0], [0, 2], [0, 1], 'r', [1, 1], [2, 1], 'r', [2, 0], [2, 2], [1, 2], [1, 0]].values()) { if (f === 'r') { await next(); continue; } await until(() => { const b = $(`.bit[data-f="${f}"][data-i="${i}"]`); if (!b) return false; if (!b.matches('.yes,.no')) b.click(); return b.matches('.yes,.no'); }, `bubble ${f}${i}`); } (await until(() => $('.bar [data-go]'), 'line up')).click(); (await until(() => $('.gridbox.solo') && $('.bar [data-go]'), 'grid made')).click(); await find('center');
  window.LQ.go('lesson'); await until(() => $('.bar [data-go]'), 'i do'); audit('i do'); while (!$('.sheet')) { const b = $('.bar [data-go]'); if (b) b.click(); await new Promise(r => setTimeout(r, 25)); } await next(); await until(() => $('.say .words').textContent.includes('Clue 1.'), 'we do');
  for (const s of L.solve(C.LESSON.weDo, PR).steps) for (const x of s.cells) await until(() => { const b = cell(x); if (b.dataset.v === '0') b.click(); return b.dataset.v !== '0'; }, 'we do cell'); await until(() => $('.sheet'), 'we did it'); await next(); await solve({ type: 'grid', id: 'you do', p: C.LESSON.youDo }); await next(); await find('center'); return report;
}
