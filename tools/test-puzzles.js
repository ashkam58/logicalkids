// Run: node tools/test-puzzles.js   Proves every question has one answer and can be reasoned out step by step.
const L = require('../app1-mix-up/js/logic.js'), C = require('../app1-mix-up/js/content.js');
let bad = 0; const fail = (id, m) => { bad++; console.log('FAIL', id, m); };
for (const lv of Object.values(C.LEVELS)) for (const q of lv.qs) {
  const p = q.p, sols = L.solutions(p, C.PROPS), start = q.marks;
  if (q.type === 'grid' || q.type === 'blow') {
    if (sols.length !== 1) fail(q.id, sols.length + ' answers');
    if (!L.solve(p, C.PROPS).done) fail(q.id, 'not solvable step by step');
    p.clues.forEach((k, i) => { if (L.solutions(p, C.PROPS, p.clues.filter((_, j) => j !== i)).length === 1) fail(q.id, 'spare clue ' + (i + 1)); });
  }
  if (q.type === 'bug') { const m = L.mistakes(p, C.PROPS, start); if (sols.length !== 1) fail(q.id, sols.length + ' answers'); if (m.length !== 1) fail(q.id, m.length + ' slips'); }
  if (q.type === 'judge') { const t = sols.filter(w => L.fits(w, start)); if (t.length !== sols.length) fail(q.id, 'given marks are not justified'); }
  if (q.type === 'pick') { const c = C.solution(q).counts; if (c.filter(x => x === 1).length !== 1 || c.includes(0)) fail(q.id, 'options leave ' + c); if (sols.length < 2) fail(q.id, 'already solved'); }
  const s = C.solution(q); if (process.argv[2]) console.log('\n' + q.id, q.type, '=>', s.answer, '\n  ' + p.clues.map(C.clueText).join(' | ') + '\n  - ' + s.steps.join('\n  - '));
}
for (const [k, p] of Object.entries(C.LESSON)) if (L.solutions(p, C.PROPS).length !== 1 || !L.solve(p, C.PROPS).done) fail('lesson ' + k, 'bad');
for (const lv of ['easy', 'medium', 'hard']) { let none = 0, seen = new Set(), sets = {}; for (let s = 1; s <= 200; s++) { const p = C.makePuzzle(lv, s); if (!p) { none++; continue; } seen.add(JSON.stringify(p)); sets[p.set] = (sets[p.set] || 0) + 1; if (L.solutions(p, C.PROPS).length !== 1 || !L.solve(p, C.PROPS).done) fail(lv + s, 'bad generated'); } console.log(lv, 'generated', seen.size, 'different, none:', none, sets); }
console.log(bad ? bad + ' problems' : 'ALL GOOD: ' + Object.values(C.LEVELS).reduce((a, l) => a + l.qs.length, 0) + ' questions');
