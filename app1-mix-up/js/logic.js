/* Logic engine for clue-grid puzzles. No DOM: also runs in Node for tests.
   A puzzle = { friends:[id], cats:[[itemId]], clues:[clue] }.
   A world  = one perm per category: world[c][f] = item index.
   Marks    = marks[c][f][i] : 0 blank, -1 cross, 1 tick. */
(function (root) {
  const perms = n => n === 1 ? [[0]] : perms(n - 1).flatMap(p => Array.from({ length: n }, (_, k) => [...p.slice(0, k), n - 1, ...p.slice(k)]));
  const PERMS = { 2: perms(2), 3: perms(3), 4: perms(4) };

  function worlds(p) {
    const P = PERMS[p.friends.length];
    return p.cats.length === 1 ? P.map(a => [a]) : P.flatMap(a => P.map(b => [a, b]));
  }
  const fi = (p, f) => p.friends.indexOf(f);
  function loc(p, item) { for (let c = 0; c < p.cats.length; c++) { const i = p.cats[c].indexOf(item); if (i >= 0) return [c, i]; } throw new Error('unknown item ' + item); }

  /* Each clue is turned into: which category and friends it talks about + a test on their item indexes. */
  function compile(p, k, props) {
    const F = f => { const x = fi(p, f); if (x < 0) throw new Error('unknown friend ' + f); return x; };
    if (k.t === 'link' || k.t === 'nlink') {
      const [c1, i1] = loc(p, k.i), [c2, i2] = loc(p, k.j);
      return { link: true, neg: k.t === 'nlink', c1, i1, c2, i2, test: w => (w[c2][w[c1].indexOf(i1)] === i2) === (k.t === 'link') };
    }
    const has = (item, prop) => (props[item] || []).includes(prop);
    let c = 0, fs = [], ok;
    switch (k.t) {
      case 'is': { const [cc, i] = loc(p, k.i); c = cc; fs = [F(k.f)]; ok = a => a === i; break; }
      case 'not': { const [cc, i] = loc(p, k.i); c = cc; fs = [F(k.f)]; ok = a => a !== i; break; }
      case 'or': { const L = k.a.map(x => loc(p, x)); c = L[0][0]; const S = L.map(x => x[1]); fs = [F(k.f)]; ok = a => S.includes(a); break; }
      case 'nor': { const L = k.a.map(x => loc(p, x)); c = L[0][0]; const S = L.map(x => x[1]); fs = [F(k.f)]; ok = a => !S.includes(a); break; }
      case 'prop': c = k.c || 0; fs = [F(k.f)]; ok = a => has(p.cats[c][a], k.p); break;
      case 'nprop': c = k.c || 0; fs = [F(k.f)]; ok = a => !has(p.cats[c][a], k.p); break;
      case 'more': c = k.c || 0; fs = [F(k.f), F(k.g)]; ok = (a, b) => a > b; break;
      case 'plus': c = k.c || 0; fs = [F(k.f), F(k.g)]; ok = (a, b) => a - b === k.n; break;
      case 'left': c = k.c || 0; fs = [F(k.f), F(k.g)]; ok = (a, b) => a < b; break;
      case 'next': c = k.c || 0; fs = [F(k.f), F(k.g)]; ok = (a, b) => Math.abs(a - b) === 1; break;
      case 'nnext': c = k.c || 0; fs = [F(k.f), F(k.g)]; ok = (a, b) => Math.abs(a - b) !== 1; break;
      case 'end': { c = k.c || 0; const n = p.friends.length; fs = [F(k.f)]; ok = a => a === 0 || a === n - 1; break; }
      case 'nend': { c = k.c || 0; const n = p.friends.length; fs = [F(k.f)]; ok = a => a > 0 && a < n - 1; break; }
      default: throw new Error('unknown clue ' + k.t);
    }
    return { c, fs, ok, test: w => ok(...fs.map(f => w[c][f])) };
  }

  const blank = p => p.cats.map(() => p.friends.map(() => p.friends.map(() => 0)));
  const clone = m => m.map(c => c.map(r => r.slice()));
  const fits = (w, m) => m.every((g, c) => g.every((r, f) => r.every((v, i) => v === 0 || (v === 1) === (w[c][f] === i))));
  function solutions(p, props, clues = p.clues, marks) {
    const K = clues.map(k => compile(p, k, props));
    return worlds(p).filter(w => K.every(k => k.test(w)) && (!marks || fits(w, marks)));
  }

  /* What one clue, alone, tells you given the grid so far (human-sized reasoning only). */
  function clueCells(p, k, m, props) {
    const K = compile(p, k, props), n = p.friends.length, out = [];
    const add = (c, f, i, v) => { if (m[c][f][i] === 0 && !out.some(o => o.c === c && o.f === f && o.i === i)) out.push({ c, f, i, v }); };
    if (K.link) {
      const { c1, i1, c2, i2 } = K;
      if (!K.neg) {
        const cand = [];
        for (let f = 0; f < n; f++) {
          if (m[c1][f][i1] === -1 || m[c2][f][i2] === -1) { add(c1, f, i1, -1); add(c2, f, i2, -1); } else cand.push(f);
        }
        const sure = cand.length === 1 ? cand[0] : cand.find(f => m[c1][f][i1] === 1 || m[c2][f][i2] === 1);
        if (sure !== undefined) { add(c1, sure, i1, 1); add(c2, sure, i2, 1); }
      } else for (let f = 0; f < n; f++) {
        if (m[c1][f][i1] === 1) add(c2, f, i2, -1);
        if (m[c2][f][i2] === 1) add(c1, f, i1, -1);
      }
      return out;
    }
    const dom = K.fs.map(f => p.friends.map((_, i) => i).filter(i => m[K.c][f][i] !== -1));
    let combos = [[]];
    dom.forEach(d => { combos = combos.flatMap(a => d.filter(x => !a.includes(x)).map(x => [...a, x])); });
    combos = combos.filter(a => K.ok(...a));
    if (!combos.length) return out;
    K.fs.forEach((f, j) => {
      for (let i = 0; i < n; i++) {
        const yes = combos.filter(a => a[j] === i).length;
        if (yes === 0) add(K.c, f, i, -1); else if (yes === combos.length) add(K.c, f, i, 1);
      }
    });
    return out;
  }

  /* The next sensible move: One Each, then One Left, then a clue. */
  function nextStep(p, m, props) {
    const n = p.friends.length;
    for (let c = 0; c < p.cats.length; c++) for (let f = 0; f < n; f++) for (let i = 0; i < n; i++) if (m[c][f][i] === 1) {
      const cells = [];
      for (let x = 0; x < n; x++) { if (x !== i && m[c][f][x] === 0) cells.push({ c, f, i: x, v: -1 }); if (x !== f && m[c][x][i] === 0) cells.push({ c, f: x, i, v: -1 }); }
      if (cells.length) return { why: 'each', c, f, i, cells };
    }
    for (let c = 0; c < p.cats.length; c++) {
      for (let f = 0; f < n; f++) { const z = m[c][f].map((v, i) => [v, i]).filter(a => a[0] === 0); if (!m[c][f].includes(1) && z.length === 1) return { why: 'leftRow', c, f, i: z[0][1], cells: [{ c, f, i: z[0][1], v: 1 }] }; }
      for (let i = 0; i < n; i++) { const col = m[c].map((r, f) => [r[i], f]), z = col.filter(a => a[0] === 0); if (!col.some(a => a[0] === 1) && z.length === 1) return { why: 'leftCol', c, f: z[0][1], i, cells: [{ c, f: z[0][1], i, v: 1 }] }; }
    }
    for (let q = 0; q < p.clues.length; q++) { const cells = clueCells(p, p.clues[q], m, props); if (cells.length) return { why: 'clue', clue: q, cells }; }
    return null;
  }
  function solve(p, props, start) {
    const m = start ? clone(start) : blank(p), steps = [];
    for (let s; (s = nextStep(p, m, props));) { s.cells.forEach(x => { m[x.c][x.f][x.i] = x.v; }); steps.push(s); if (steps.length > 80) break; }
    return { steps, marks: m, done: m.every(g => g.every(r => r.includes(1))) };
  }

  /* Judge one box: 1 surely yes, -1 surely no, 0 cannot tell yet. */
  function judge(p, props, cell, marks) {
    const W = solutions(p, props, p.clues, marks), y = W.filter(w => w[cell.c][cell.f] === cell.i).length;
    return { v: y === 0 ? -1 : y === W.length ? 1 : 0, yes: W.find(w => w[cell.c][cell.f] === cell.i), no: W.find(w => w[cell.c][cell.f] !== cell.i) };
  }
  /* Marks that clash with the answer, with the clue (if any single one) that proves it. */
  function mistakes(p, props, m) {
    const w = solutions(p, props)[0], out = [];
    m.forEach((g, c) => g.forEach((r, f) => r.forEach((v, i) => {
      if (v !== 0 && (v === 1) !== (w[c][f] === i)) {
        const clue = p.clues.findIndex(k => clueCells(p, k, blank(p), props).some(x => x.c === c && x.f === f && x.i === i && x.v !== v));
        out.push({ c, f, i, v, clue });
      }
    })));
    return out;
  }

  /* Seeded random puzzles: always one answer, always solvable one small step at a time, no spare clues. */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function generate(spec, props, seed) {
    const R = rng(seed), pick = a => a[Math.floor(R() * a.length)], shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    for (let tries = 0; tries < 400; tries++) {
      const sets = shuffle(spec.sets), set = sets[0], n = spec.n, friends = shuffle(spec.friends).slice(0, n);
      const items = set.ordered ? set.items.slice(0, n) : shuffle(set.items).slice(0, n);
      const p = { friends, cats: [items], clues: [], set: set.id }, sol = shuffle([...Array(n).keys()]), w = [sol], pool = [];
      friends.forEach((f, a) => {
        items.forEach((it, i) => {
          if (sol[a] !== i) pool.push({ t: 'not', f, i: it }); else if (spec.direct) pool.push({ t: 'is', f, i: it });
          items.forEach((jt, j) => { if (spec.or && i < j && (sol[a] === i || sol[a] === j) && n > 2) pool.push({ t: 'or', f, a: [it, jt] }); });
        });
        if (spec.props) (set.props || []).forEach(pr => { const c = items.filter(i => (props[i] || []).includes(pr)).length; if (c > 0 && c < n) pool.push({ t: (props[items[sol[a]]] || []).includes(pr) ? 'prop' : 'nprop', f, p: pr }); });
        if (set.ordered && spec.order) friends.forEach((g, b) => {
          if (a === b) return; const d = sol[a] - sol[b];
          (set.kinds || []).forEach(t => { if (t === 'more' && d > 0) pool.push({ t, f, g }); if (t === 'plus' && d > 0) pool.push({ t, f, g, n: d }); if (t === 'left' && d < 0) pool.push({ t, f, g }); if (t === 'next' && Math.abs(d) === 1 && a < b) pool.push({ t, f, g }); });
        });
        if (set.ordered && spec.order && (set.kinds || []).includes('end')) pool.push({ t: sol[a] === 0 || sol[a] === n - 1 ? 'end' : 'nend', f });
      });
      const weight = k => (set.ordered && spec.order && ['more', 'plus', 'left', 'next', 'end', 'nend'].includes(k.t) ? 0 : ['prop', 'nprop', 'or'].includes(k.t) ? .25 : k.t === 'is' ? .55 : .4) + R() * .8;
      let clues = pool.map(k => [weight(k), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      const chosen = [];
      for (const k of clues) { const b4 = solutions({ ...p, clues: chosen }, props).length; if (b4 === 1) break; if (solutions({ ...p, clues: [...chosen, k] }, props).length < b4) chosen.push(k); }
      let keep = chosen.slice();
      chosen.forEach(k => { const t = keep.filter(x => x !== k); if (t.length && solutions({ ...p, clues: t }, props).length === 1 && solve({ ...p, clues: t }, props).done) keep = t; });
      p.clues = shuffle(keep);
      const s = solve(p, props);
      if (s.done && solutions(p, props).length === 1 && p.clues.length >= spec.min && p.clues.length <= spec.max && p.clues.filter(k => k.t === 'is').length <= (spec.maxIs ?? 1)) return p;
    }
    return null;
  }

  const L = { worlds, solutions, compile, blank, clone, clueCells, nextStep, solve, judge, mistakes, generate, rng, fits };
  if (typeof module !== 'undefined') module.exports = L; else root.Logic = L;
})(typeof window !== 'undefined' ? window : globalThis);
