/* The five question types. Each returns a promise with what happened: {tries, hints, shown, slips, given}. */
(function () {
  const C = window.Content, L = window.Logic, A = window.Sound, U = window.UI, PR = C.PROPS;
  const { $, $$, h, sleep, anim, icon, S, say, talk, Grid, clueCard, readClue, worldCard, worldText, screen, sayHTML } = U;
  const name = (p, f) => C.FRIENDS[p.friends[f]].name, item = (p, x) => C.ITEMS[p.cats[x.c][x.i]];
  const slip = k => { S.slips[k] = (S.slips[k] || 0) + 1; U.save(); };
  const button = (id, ic, text, cls = '') => `<button class="btn ${cls}" data-${id}>${icon(ic)}<span>${text}</span></button>`;

  const layout = (p, extra = '') => `${sayHTML}<div class="play"><div class="clues" aria-label="Clues">${p.clues.map((k, n) => clueCard(k, n)).join('')}</div><div class="gridbox"></div></div>${extra}<div class="bar"></div>`;
  function wireClues(el, p, g) {
    $$('.clues .clue', el).forEach(b => b.onclick = () => {
      const n = +b.dataset.clue, k = p.clues[n]; $$('.clue.now', el).forEach(x => x.classList.remove('now')); b.classList.add('now'); readClue(p, n, $('.ct', b));
      if (g) { $$('.look', g.el).forEach(x => x.classList.remove('look')); [k.f, k.g].filter(Boolean).forEach(f => $(`.rowh[data-f="${p.friends.indexOf(f)}"]`, g.el).classList.add('look')); [k.i, k.j, ...(k.a || [])].filter(Boolean).forEach(it => p.cats.forEach((c, ci) => { const i = c.indexOf(it); if (i >= 0) $(`.colh[data-c="${ci}"][data-i="${i}"]`, g.el).classList.add('look'); })); }
    });
  }
  const lightClue = (el, n) => { $$('.clue', el).forEach(x => x.classList.toggle('now', +x.dataset.clue === n)); const c = $(`.clue[data-clue="${n}"]`, el); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

  /* Nudge first, then point, then do one step together. */
  function hintText(p, s, level) {
    if (s.why === 'clue') return level === 1 ? `Look at clue ${s.clue + 1} again. What does it tell you?` : `Clue ${s.clue + 1} helps with the glowing ${s.cells.length > 1 ? 'boxes' : 'box'}.`;
    if (s.why === 'each') return level === 1 ? `Look at ${name(p, s.f)}. ${C.fact(p, s.c, s.f, s.i)}. Can anyone else have it?` : 'One each! The glowing boxes must be no.';
    if (s.why === 'leftRow') return level === 1 ? `Look along the row for ${name(p, s.f)}. How many boxes are left?` : 'Only one box is left. It must be yes.';
    return level === 1 ? `Look down under the ${item(p, s)}. Who is left?` : 'Only one friend is left. It must be yes.';
  }

  /* Plays the whole solution one small step at a time; the learner presses Next step. */
  async function walk(el, p, g, steps, t) {
    const bar = $('.bar', el);
    for (let k = 0; k < steps.length; k++) {
      const s = steps[k]; lightClue(el, s.why === 'clue' ? s.clue : -1); g.light(s.cells); say(C.stepText(p, s), 'happy'); await sleep(U.calm ? 50 : 500);
      for (const x of s.cells) { if (!U.alive(t)) return; g.set(x, x.v); await sleep(U.calm ? 10 : 260); }
      bar.innerHTML = `<span class="count">Step ${k + 1} of ${steps.length}</span>` + button('go', 'next', k === steps.length - 1 ? 'Done' : 'Next step', 'main'); await new Promise(r => { $('[data-go]', bar).onclick = r; $('[data-go]', bar).focus({ preventScroll: true }); }); A.click(); g.dim();
    }
  }

  /* ---------- 1. Fill the grid ---------- */
  function grid(q, t, o = {}) {
    const p = q.p, R = { tries: 0, hints: 0, shown: false, slips: [], given: '' }, el = screen(layout(p), 'qgrid');
    return new Promise(res => {
      let level = 0, over = false;
      const g = new Grid(p, { onChange }), bar = $('.bar', el); $('.gridbox', el).append(g.el); wireClues(el, p, g);
      const auto = S.done.easy ? `<button class="btn ghost" data-auto aria-pressed="${S.auto}" title="When you tick a box, cross out the rest for me"><span>Quick<span class="lg"> crosses</span>:&nbsp;<b>${S.auto ? 'on' : 'off'}</b></span></button>` : '';
      bar.innerHTML = button('undo', 'undo', 'Undo', 'ghost') + button('hint', 'bulb', 'Hint', 'soft') + auto + button('send', 'gift', 'Deliver!', 'main');
      const send = $('[data-send]', bar), ready = () => { const f = g.full(); send.disabled = !f; send.classList.toggle('pulse', f); }; ready();
      say(q.say || C.setOf(p.cats[0][0]).ask + (S.log.filter(x => x.type === 'grid').length < 3 ? ' Tap once for no. Tap again for yes.' : ''));
      function onChange(x, v) {
        level = 0; g.dim(); g.dim('check'); ready(); if (!x) return;
        if (v === 1) { const d = g.doubles(x); if (d.length) { slip('each'); R.slips.push('Two ticks in one line'); g.shake([x, ...d]); A.oops(); say(d[0].f === x.f ? `${name(p, x.f)} has two ticks. Remember, one each!` : `The ${item(p, x)} has two ticks. Remember, one each!`, 'think'); return; } if (g.full()) say('Every friend has one. Ready to deliver?'); }
      }
      async function finish() { over = true; R.given = p.friends.map((f, a) => C.FRIENDS[f].name + ': ' + p.cats.map((c, ci) => C.ITEMS[c[g.m[ci][a].indexOf(1)]]).join(' + ')).join(', '); g.cheer(); $$('[data-undo],[data-hint],[data-auto],[data-send]', bar).forEach(b => b.disabled = true); await sleep(900); res(R); }
      async function watch() { R.shown = true; over = true; g.m = L.blank(p); g.paint(); $$('.held', g.el).forEach(x => x.remove()); await walk(el, p, g, L.solve(p, PR).steps, t); if (U.alive(t)) finish(); }
      $('[data-undo]', bar).onclick = () => { if (!g.undo()) A.click(); };
      if (auto) $('[data-auto]', bar).onclick = e => { S.auto = !S.auto; U.save(); A.click(); const b = e.currentTarget; b.setAttribute('aria-pressed', S.auto); $('b', b).textContent = S.auto ? 'on' : 'off'; };
      $('[data-hint]', bar).onclick = () => {
        if (over) return; R.hints++; A.pop(); const bad = L.mistakes(p, PR, g.m);
        if (bad.length) { const x = bad[0]; g.light([x], 'check'); if (x.clue >= 0) lightClue(el, x.clue); say(`Check the box for ${name(p, x.f)} and the ${item(p, x)}. ${x.clue >= 0 ? `Clue ${x.clue + 1} will help.` : 'Is it sure, or just maybe?'}`, 'think'); return; }
        const s = L.nextStep(p, g.m, PR); if (!s) { say('All done. Press Deliver!'); return; } level++;
        if (s.why === 'clue') lightClue(el, s.clue); if (level >= 2) g.light(s.cells);
        if (level >= 3) { g.past.push(L.clone(g.m)); s.cells.forEach(x => g.set(x, x.v)); g.dim(); ready(); level = 0; say(C.stepText(p, s)); } else say(hintText(p, s, level), 'think');
        if (R.hints >= 4 && !$('[data-watch]', bar)) { bar.insertAdjacentHTML('afterbegin', button('watch', 'next', 'Show me how', 'ghost')); $('[data-watch]', bar).onclick = watch; }
      };
      send.onclick = () => {
        if (over || !g.full()) return; R.tries++; const bad = L.mistakes(p, PR, g.m); if (!bad.length) { finish(); return; }
        const x = bad.find(b => b.v === 1) || bad[0], why = x.clue >= 0 ? (p.clues[x.clue].t === 'not' ? 'not' : 'clue') : 'guess'; slip(why); R.slips.push(`Ticked ${C.pair(p, x)}`);
        A.oops(); g.shake([x]); g.light([x], 'check'); if (x.clue >= 0) lightClue(el, x.clue);
        say(`Interesting! That parcel came back. ${x.clue >= 0 ? `Read clue ${x.clue + 1} again and check ${name(p, x.f)}.` : `Check the box for ${name(p, x.f)}. Was it sure, or just maybe?`}`, 'no');
        if (R.tries >= 2 && !$('[data-watch]', bar)) { bar.insertAdjacentHTML('afterbegin', button('watch', 'next', 'Show me how', 'ghost')); $('[data-watch]', bar).onclick = watch; }
      };
      if (o.onReady) o.onReady(g, el);
    });
  }

  /* ---------- 2. Blow away the pictures that break the clue ---------- */
  function blow(q, t, o = {}) {
    const p = q.p, all = L.worlds(p), order = [0, 3, 4, 1, 5, 2], R = { tries: 1, hints: 0, shown: false, slips: [], given: '' };
    const el = screen(`${sayHTML}<div class="wind"><div class="clues one"></div><div class="ways"><b>6</b><span>ways left</span></div></div><div class="worlds">${order.map(k => `<button class="wbtn" data-k="${k}" aria-label="${worldText(p, all[k])}">${worldCard(p, all[k])}</button>`).join('')}</div><div class="bar">${button('hint', 'bulb', 'Hint', 'soft')}</div>`, 'qblow');
    const num = $('.ways b', el), left = () => $$('.wbtn:not(.gone)', el), bar = $('.bar', el);
    return (async () => {
      for (let n = 0; n < p.clues.length; n++) {
        const K = L.compile(p, p.clues[n], PR), bad = () => left().filter(b => !K.test(all[b.dataset.k])); $('.clues', el).innerHTML = clueCard(p.clues[n], n, 'now'); $('.clue', el).onclick = () => readClue(p, n, $('.ct', el));
        if (o.predict && n === 0) {
          $('.worlds', el).classList.add('wait'); $('.bar', el).hidden = true; say('These are all the ways it could be. How many will this clue blow away?'); const opts = h(`<div class="choices nums">${[1, 2, 3, 4].map(x => `<button class="btn num" data-n="${x}">${x}</button>`).join('')}</div>`); bar.before(opts);
          const guess = await new Promise(r => opts.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { A.tap(+b.dataset.n); r(+b.dataset.n); } }); if (!U.alive(t)) return R; opts.remove(); bar.hidden = false; $('.worlds', el).classList.remove('wait'); R.guess = guess;
        }
        say(`${R.guess && n === 0 ? `You think ${R.guess}. Let's see! ` : ''}${C.clueText(p.clues[n])} Tap the pictures that break this clue.`);
        await new Promise(done => {
          $('.worlds', el).onclick = async e => {
            const b = e.target.closest('.wbtn:not(.gone)'); if (!b) return;
            if (!K.test(all[b.dataset.k])) { b.classList.add('gone'); b.disabled = true; A.whoosh(); anim(b, [{ transform: 'none', opacity: 1 }, { transform: 'translate(60px,-30px) rotate(14deg)', opacity: 1 }, { transform: 'translate(70vw,-40vh) rotate(90deg)', opacity: 0 }], { duration: 800, easing: 'ease-in' }); num.textContent = left().length; anim(num, [{ transform: 'scale(1.5)' }, { transform: 'none' }]); if (!bad().length) done(); } else { R.tries++; slip(p.clues[n].t === 'not' ? 'not' : 'clue'); R.slips.push('Blew at a picture that fits'); A.oops(); anim(b, [{ transform: 'none' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }], { duration: 300 }); say(`This one still fits the clue. ${C.clueText(p.clues[n])}`, 'think'); }
          };
          $('[data-hint]', bar).onclick = () => { R.hints++; A.pop(); const b = bad()[0]; if (b) { b.classList.add('glowing'); setTimeout(() => b.classList.remove('glowing'), 1800); const k = p.clues[n], f = k.f ? C.FRIENDS[k.f].name : 'each friend'; say(`Look at ${f} in the glowing picture. Does it break the clue?`, 'think'); } };
        });
        if (!U.alive(t)) return R;
        if (n < p.clues.length - 1) { const c = left().length; say(R.guess && n === 0 ? `It blew away ${6 - c}. ${R.guess === 6 - c ? 'You called it!' : 'Good to know!'} Now ${c} ways are left.` : `${c} ways are left. We need one more clue.`, 'joy'); bar.innerHTML = button('go', 'next', 'Next clue', 'main'); await new Promise(r => $('[data-go]', bar).onclick = r); A.click(); bar.innerHTML = button('hint', 'bulb', 'Hint', 'soft'); if (!U.alive(t)) return R; }
      }
      const w = left()[0]; w.classList.add('winner'); A.good(3); R.given = worldText(p, all[w.dataset.k]); bar.innerHTML = ''; await sleep(700); return R;
    })();
  }

  /* ---------- 3. Sure or maybe? ---------- */
  function judge(q, t) {
    const p = q.p, [c, f, i] = q.cell, x = { c, f, i }, j = L.judge(p, PR, x, q.marks), R = { tries: 0, hints: 0, shown: false, slips: [], given: '' }, el = screen(layout(p), 'qjudge'), g = new Grid(p, { marks: q.marks, locked: true }), bar = $('.bar', el);
    $('.gridbox', el).append(g.el); wireClues(el, p, g); const cell = g.cell(x); cell.classList.add('ask'); cell.innerHTML = '<b>?</b>';
    const it = item(p, x), s = C.setOf(p.cats[c][i]); say(`Look at the glowing box. Do we know if ${name(p, f)} ${s.yes} ${it}?`);
    bar.innerHTML = `<div class="choices three"><button class="btn no" data-v="-1">${icon('x')}<span>No, for sure</span></button><button class="btn maybe" data-v="0"><b class="q">?</b><span>Can't tell yet</span></button><button class="btn yes" data-v="1">${icon('v')}<span>Yes, for sure</span></button></div>`;
    return new Promise(res => bar.onclick = async e => {
      const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; const v = +b.dataset.v; R.tries++; b.disabled = true;
      if (v === j.v) { R.given = $('span', b).textContent; bar.onclick = null; $$('button', bar).forEach(y => { y.disabled = true; }); b.classList.add('right'); cell.classList.remove('ask'); if (v) g.set(x, v); if (v === 1) g.paint(); A.good(2); await sleep(500); res(R); return; }
      A.oops(); R.slips.push(`Chose "${$('span', b).textContent}"`); b.classList.add('off');
      if (j.v === 0) { slip('guess'); const old = $('.two', el); if (old) old.remove(); $('.clues', el).append(h(`<div class="two"><div><p>It could be yes</p>${worldCard(p, j.yes, c)}</div><div><p>It could be no</p>${worldCard(p, j.no, c)}</div></div>`)); say('Let\'s test it. Both of these pictures fit the clues. So are we sure?', 'think'); $('.two', el).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else { slip('missed'); const st = L.solve(p, PR, q.marks).steps.find(y => y.cells.some(k => k.c === c && k.f === f && k.i === i)), s0 = L.nextStep(p, q.marks, PR); say(st || s0 ? hintText(p, st || s0, 1) : 'Try each way. Does it break a clue?', 'think'); if ((st || s0)?.why === 'clue') lightClue(el, (st || s0).clue); }
    });
  }

  /* ---------- 4. Find the slip ---------- */
  function bug(q, t) {
    const p = q.p, sol = C.solution(q), R = { tries: 0, hints: 0, shown: false, slips: [], given: '' }, el = screen(layout(p), 'qbug'), bar = $('.bar', el);
    say('The fog smudged one mark. Use the clues. Tap the mark that is wrong.'); bar.innerHTML = button('hint', 'bulb', 'Hint', 'soft'); const b = sol.cell;
    return new Promise(res => {
      const g = new Grid(p, { marks: q.marks, locked: true, async onCell(x, btn) {
        if (R.over) return; const v = g.m[x.c][x.f][x.i]; if (!v) { A.click(); say('That box is blank. Tap a cross or a tick.', 'think'); return; } R.tries++;
        if (x.c === b.c && x.f === b.f && x.i === b.i) { R.over = true; R.given = C.pair(p, x); g.set(x, -v); btn.classList.add('fixed'); A.good(2); await sleep(700); res(R); } else { slip('checking'); R.slips.push('Tapped ' + C.pair(p, x)); A.oops(); g.shake([x]); say(`${C.pair(p, x).replace(' – ', ' and the ')}: that mark is right. Keep checking each clue.`, 'think'); if (R.tries >= 3) lightClue(el, b.clue); }
      } });
      $('.gridbox', el).append(g.el); wireClues(el, p, g);
      $('[data-hint]', bar).onclick = () => { if (R.over) return; R.hints++; A.pop(); if (R.hints > 1) $(`.rowh[data-f="${b.f}"]`, g.el).classList.add('look'); if (b.clue >= 0) lightClue(el, b.clue); say(R.hints === 1 ? (b.clue >= 0 ? `Read clue ${b.clue + 1}. Does every mark agree with it?` : 'Read each clue and check its boxes.') : `The slip is in the row for ${name(p, b.f)}.`, 'think'); };
    });
  }

  /* ---------- 5. Which clue finishes the puzzle? ---------- */
  function pick(q, t) {
    const p = q.p, sol = C.solution(q), R = { tries: 0, hints: 0, shown: false, slips: [], given: '' }, start = L.solutions(p, PR).length;
    const el = screen(`${sayHTML}<div class="pickrow"><div><h2>We know</h2><div class="clues">${p.clues.map((k, n) => clueCard(k, n)).join('')}</div></div><div class="ways"><b>${start}</b><span>ways left</span></div></div><h2 class="mid">Add one clue</h2><div class="options">${q.options.map((k, n) => `<button class="clue opt" data-o="${n}"><i>${'ABCD'[n]}</i><span class="ct">${U.clueHTML(k)}</span></button>`).join('')}</div><div class="bar">${button('hint', 'bulb', 'Hint', 'soft')}</div>`, 'qpick');
    wireClues(el, p); say(`${start} ways are left. Which clue leaves just one way?`); const num = $('.ways b', el);
    $('[data-hint]', el).onclick = () => { if (R.over) return; R.hints++; A.pop(); const W = L.solutions(p, PR), old = $('.maybes', el); if (!old) $('.pickrow', el).after(h(`<div class="maybes">${W.slice(0, 6).map(w => worldCard(p, w)).join('')}</div>`)); say('These are the ways left. Find a clue that only one picture fits.', 'think'); };
    return new Promise(res => $('.options', el).onclick = async e => {
      const b = e.target.closest('[data-o]'); if (!b || R.over || b.classList.contains('off')) return; const n = +b.dataset.o, c = sol.counts[n]; R.tries++; num.textContent = c; anim(num, [{ transform: 'scale(1.6)' }, { transform: 'none' }]);
      if (c === 1) { R.over = true; R.given = C.clueText(q.options[n]); b.classList.add('right'); A.good(3); await sleep(700); res(R); } else { slip('enough'); R.slips.push(C.clueText(q.options[n])); A.oops(); b.classList.add('off'); say(`With that clue, ${c} ways are left. We still can't be sure. Try another clue.`, 'think'); }
    });
  }

  window.Play = { grid, blow, judge, bug, pick, walk, layout, wireClues, lightClue, button, ask: (q, t, o) => window.Play[q.type](q, t, o) };
})();
