/* Flow: Splash → story → Hat Muddle (guess) → Clue Wind (ways) → Thought Bubbles (rules) → The Clue Grid (I do, we do, you do)
         → Cosy Cove (easy) → Windy Pier (medium) → Lighthouse Hill (hard) → Into the Fog (boss) → Puzzle Maker. */
(function () {
  const C = window.Content, L = window.Logic, A = window.Sound, U = window.UI, P = window.Play, PR = C.PROPS;
  const { $, $$, h, esc, sleep, anim, img, friendImg, icon, S, save, alive, newRun, screen, scene, progress, stars, sayHTML, say, talk, mood, clueCard, readClue, Grid, worldCard, confetti } = U;
  const F = C.FRIENDS, btn = P.button, press = (el, sel) => new Promise(r => { const b = $(sel, el); b.onclick = () => { A.click(); r(); }; b.focus({ preventScroll: true }); });

  const STOPS = [
    { id: 'guess', name: 'Hat Muddle', pic: 'party', note: 'Guess and see', run: hatMuddle }, { id: 'wind', name: 'Clue Wind', pic: 'kite', note: 'Clues blow ways away', run: clueWind },
    { id: 'think', name: 'Thought Bubbles', pic: 'drum', note: 'Find two big rules', run: thoughtBubbles }, { id: 'lesson', name: 'The Clue Grid', pic: 'piano', note: 'Watch, share, try', run: gridLesson },
    { id: 'easy', name: 'Cosy Cove', pic: 'hred', note: 'Easy · 9 puzzles' }, { id: 'medium', name: 'Windy Pier', pic: 'balloon', note: 'Medium · 10 puzzles' },
    { id: 'hard', name: 'Lighthouse Hill', pic: 'rocket', note: 'Hard · 10 puzzles' }, { id: 'boss', name: 'Into the Fog', pic: 'grumble-grumpy', note: 'Boss · 4 puzzles' }, { id: 'maker', name: 'Puzzle Maker', pic: 'parcel', note: 'Make your own', run: maker }
  ];
  const stop = id => STOPS.find(s => s.id === id), after = id => STOPS[STOPS.findIndex(s => s.id === id) + 1], nextOpen = () => STOPS.find(s => !S.done[s.id]) || STOPS[8];
  const title = s => { const [a, b] = s.split(' · '); $('#place').innerHTML = b ? `<span class="lg">${esc(a)} · </span>${esc(b)}` : esc(a); document.title = s + ' · Glim and the Great Mix-Up | LearnFun'; };
  const chrome = on => document.body.classList.toggle('inlesson', on);

  function go(id) {
    const s = stop(id), t = newRun(); closeAll(); chrome(true); title(s.name); document.body.style.setProperty('--fog', 1); scene(id === 'boss' ? 'fog' : 'dusk', true); progress(0); A.start();
    return (s.run || (() => level(id, t)))(t);
  }

  /* ================= splash & entry ================= */
  function splash() {
    newRun(); closeAll(); chrome(false); scene('dusk', false); title('Lantern Bay'); const going = Object.keys(S.done).length > 0;
    const el = screen(`<div class="hero"><div class="htext"><p class="kick">A clue-grid logic adventure · Ages 6–9</p><h1><span>Glim and the</span> Great Mix-Up</h1><p class="lead">The fog has mixed up every parcel in Lantern Bay. Read the clues. Find out who has what!</p>
      <div class="row"><button class="btn main big" data-play>${icon('next')}<span>${going ? 'Keep going' : 'Play'}</span></button>${going ? `<button class="btn soft big" data-map>${icon('map')}<span>Map</span></button>` : ''}</div><button class="linky" data-parents>For parents and teachers</button></div>
      <div class="hpic"><button class="glim float" aria-label="Glim, your guide">${img('glim-happy')}</button></div></div><div class="hcast" aria-hidden="true">${Object.keys(F).map(f => friendImg(f)).join('')}</div>`, 'splash');
    $$('.hcast img', el).forEach((x, i) => anim(x, [{ transform: 'translateY(120%)' }, { transform: 'none' }], { duration: 700, delay: 200 + i * 130, fill: 'backwards' }));
    const packed = async b => { if (U.art.done()) return; const s = $('span', b); $$('button', b.parentElement).forEach(x => { x.disabled = true; }); await U.art.ready(f => { s.textContent = `Packing parcels ${Math.round(f * 100)}%`; }); };
    $('[data-play]', el).onclick = async e => { const b = e.currentTarget; await Promise.all([Promise.race([A.start(), sleep(700)]), packed(b)]); if (!b.isConnected) return; A.whoosh(); going ? go(nextOpen().id) : intro(); };
    if (going) $('[data-map]', el).onclick = async e => { const b = e.currentTarget; A.start(); await packed(b); if (b.isConnected) map(); }; $('[data-parents]', el).onclick = parents;
  }
  async function shots(list, t) { // film strip of story shots with letterbox bars
    for (const [k, s] of list.entries()) {
      scene(s.bg, false); const el = screen(`<div class="film ${s.cls || ''}"><div class="actors">${s.cast.map((a, i) => `<span class="actor ${a[1] || ''}" style="--i:${i}">${img(a[0])}</span>`).join('')}</div><div class="caption"><p class="words">${s.text.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ')}</p><div class="row"><button class="btn ghost" data-skip>Skip story</button><button class="btn main" data-go>${icon('next')}<span>${s.go || 'Next'}</span></button></div></div></div>`, 'story');
      A.whoosh(); let at = 0; $$('.words span', el).forEach(x => { x.dataset.at = at; at += x.textContent.length + 1; }); U.coach.text = s.text; talk(s.text, { box: $('.words', el) });
      const skip = await new Promise(r => { $('[data-go]', el).onclick = () => { A.click(); r(false); }; $('[data-skip]', el).onclick = () => { A.click(); r(true); }; $('[data-go]', el).focus({ preventScroll: true }); }); if (!alive(t)) return; if (skip) break;
    }
  }
  async function intro() {
    const t = newRun(); chrome(true); title('The story'); progress(0);
    await shots([
      { bg: 'dusk', cast: [['glim-joy', 'fly']], text: 'This is Lantern Bay. Glim brings a parcel to every friend.' },
      { bg: 'fog', cast: [['grumble-grumpy', 'drift'], ['parcel', 'tumble'], ['parcel', 'tumble']], text: 'But last night, the fog rolled in. Whoosh! Every label blew away.' },
      { bg: 'dusk', cast: Object.keys(F).map(f => [f + '-no', 'pop']), text: 'Now nobody knows whose parcel is whose.' },
      { bg: 'dusk', cast: [['glim-think', 'fly'], ['parcel', 'pop']], text: 'Glim needs a clue finder. That is you!', go: 'Let\'s help' }
    ], t); if (!alive(t)) return; S.seenIntro = true; save(); pickStart();
  }
  function pickStart() {
    const t = newRun(); scene('dusk', true); title('Pick a start'); const el = screen(`${sayHTML}<div class="starts"><button class="start" data-s="guess">${img('glim-happy')}<b>I'm new</b><span>Show me from the start</span></button><button class="start" data-s="think">${img('parcel')}<b>I know a little</b><span>Start with the rules</span></button><button class="start" data-s="check">${img('crown')}<b>I'm a puzzle pro</b><span>Try one to find my level</span></button></div>`);
    say('Have you used a clue grid before?');
    el.onclick = async e => {
      const b = e.target.closest('[data-s]'); if (!b) return; A.tap(4); if (b.dataset.s !== 'check') { go(b.dataset.s); return; }
      const q = C.LEVELS.medium.qs[1], r = await P.grid({ ...q, say: 'Here is a check puzzle. Tap once for no. Tap again for yes.' }, t); if (!alive(t)) return; log(q, 'check', r, 0); const good = !r.hints && r.tries === 1 && !r.shown, to = good ? 'medium' : r.shown || r.hints > 2 ? 'think' : 'lesson';
      if (good) ['guess', 'wind', 'think', 'lesson', 'easy'].forEach(x => { S.done[x] = true; }); save(); await sheet('Level found!', 3, `<p>${good ? 'You solved it with no hints. We will start at Windy Pier.' : 'Good thinking. We will start where the rules are.'} The map lets you go anywhere.</p>`, 'Go to ' + stop(to).name); if (alive(t)) go(to);
    };
  }

  /* ================= sheets, rule cards, finish ================= */
  const starRow = n => `<span class="stars3" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}" style="--k:${k}">${icon('star')}</i>`).join('')}</span>`;
  function sheet(head, n, body, next = 'Next', more = '') {
    const old = $('.sheet'); if (old) old.remove(); const el = h(`<div class="sheet" role="dialog" aria-label="${esc(head)}"><div class="sin"><div class="shead">${n ? starRow(n) : ''}<h2>${head}</h2></div><div class="sbody">${body}</div><div class="row">${more}<button class="btn main" data-go>${icon('next')}<span>${next}</span></button></div></div></div>`);
    U.stage.append(el); anim($('.sin', el), [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360 });
    return new Promise(r => { $$('[data-go],[data-alt]', el).forEach(b => b.onclick = () => { A.click(); el.remove(); r(b.dataset.alt || 'next'); }); $('[data-go]', el).focus({ preventScroll: true }); });
  }
  async function rule(name, text, marks) { confetti(60); A.win(); talk(`${name}. ${text}`); return sheet(name, 0, `<div class="rule"><div class="rrow">${marks.map(m => `<i class="${m}">${m === 'q' ? '?' : icon(m)}</i>`).join('')}</div><p>${text}</p></div>`, 'Got it'); }
  async function finish(id, t, text) {
    const first = !S.done[id]; S.done[id] = true; if (first && S.days.shield < 2) S.days.shield++; save(); if (first) stars(5); progress(1); const n = after(id); confetti(140); A.win();
    const el = screen(`<div class="done"><button class="glim" aria-label="Glim">${img('glim-joy')}</button><h1>${stop(id).name}<br>complete!</h1><p class="lead">${text}</p><p class="got">${icon('star')} ${S.stars} stars</p><div class="row">${n ? `<button class="btn main big" data-n>${icon('next')}<span>Next: ${n.name}</span></button>` : ''}${C.SPECS[id] ? '<button class="btn soft" data-more><span>More puzzles</span></button>' : ''}<button class="btn ghost" data-map>${icon('map')}<span>Map</span></button></div></div>`, 'center');
    talk(`${stop(id).name} complete! ${text}`); mood('joy'); if (n) { $('[data-n]', el).onclick = () => { A.click(); go(n.id); }; $('[data-n]', el).focus({ preventScroll: true }); } if ($('[data-more]', el)) $('[data-more]', el).onclick = () => endless(id); $('[data-map]', el).onclick = map;
  }

  /* ================= 1. Hat Muddle: guess, then use clues ================= */
  function give(p, o) { // give things to friends by dragging, or tap a thing then tap a friend
    const w = o.answer, el = screen(`${sayHTML}${o.clues ? `<div class="clues wide">${p.clues.map((k, n) => clueCard(k, n)).join('')}</div>` : ''}<div class="give"><div class="crowd">${p.friends.map((f, a) => `<button class="fr" data-f="${a}" aria-label="${F[f].name}"><span class="fpic">${friendImg(f)}</span><b>${F[f].name}</b></button>`).join('')}</div><div class="tray">${p.cats[0].map((it, i) => `<button class="thing" data-i="${i}" aria-label="${C.ITEMS[it]}">${img(it)}</button>`).join('')}</div></div><div class="tries"><b>0</b><span>tries</span></div>`, 'qgive');
    if (o.clues) P.wireClues(el, p); say(o.say); let n = 0, got = 0, sel = null;
    return new Promise(res => {
      const pickUp = b => { $$('.thing', el).forEach(x => x.classList.toggle('sel', x === b)); sel = b; };
      async function offer(b, fr) {
        const f = +fr.dataset.f, i = +b.dataset.i, im = $('.fpic > img', fr), id = p.friends[f]; if (fr.classList.contains('has') || b.disabled) return; $('.tries b', el).textContent = ++n; anim($('.tries b', el), [{ transform: 'scale(1.6)' }, { transform: 'none' }]); pickUp(null);
        if (w[f] === i) { b.disabled = true; b.classList.add('used'); fr.classList.add('has'); im.src = `img/${id}-joy.webp`; $('.fpic', fr).insertAdjacentHTML('beforeend', `<span class="held h0 ${o.hat ? 'hat' : ''}">${img(p.cats[0][i])}</span>`); anim($('.held', fr), [{ transform: 'scale(.2)' }, { transform: 'scale(1.2)' }, { transform: 'none' }]); A.tick(f * 2); say(`Yes! ${C.fact(p, 0, f, i)}.`, 'joy'); if (++got === 3) { A.good(3); await sleep(1300); res(n); } } else { im.src = `img/${id}-no.webp`; A.oops(); anim(im, [{ transform: 'none' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], { duration: 400 }); say(o.clues ? `Not that one for ${F[id].name}. Read the clues again.` : `${F[id].name} says no. Not the ${C.ITEMS[p.cats[0][i]]}.`, 'think'); setTimeout(() => { if (!fr.classList.contains('has')) im.src = `img/${id}-happy.webp`; }, 1100); }
      }
      $$('.fr', el).forEach(fr => fr.onclick = () => { if (sel) offer(sel, fr); else { A.tap(+fr.dataset.f); say('First tap a thing. Then tap a friend.'); } });
      $$('.thing', el).forEach(b => {
        let d = null, moved = false; b.onclick = () => { if (moved) { moved = false; return; } A.tap(+b.dataset.i + 2); pickUp(sel === b ? null : b); };
        b.onpointerdown = e => { if (b.disabled) return; d = [e.clientX, e.clientY]; moved = false; b.setPointerCapture(e.pointerId); };
        b.onpointermove = e => { if (!d) return; const x = e.clientX - d[0], y = e.clientY - d[1]; if (!moved && Math.hypot(x, y) < 7) return; if (!moved) { moved = true; A.pop(); b.classList.add('drag'); } b.style.transform = `translate(${x}px,${y}px) scale(1.12)`; const u = document.elementsFromPoint(e.clientX, e.clientY).map(z => z.closest('.fr')).find(Boolean); $$('.fr', el).forEach(z => z.classList.toggle('over', z === u)); };
        b.onpointerup = b.onpointercancel = e => { if (!d) return; d = null; b.classList.remove('drag'); b.style.transform = ''; $$('.fr', el).forEach(z => z.classList.remove('over')); if (!moved || e.type === 'pointercancel') return; const u = document.elementsFromPoint(e.clientX, e.clientY).map(z => z.closest('.fr')).find(Boolean); if (u) offer(b, u); setTimeout(() => { moved = false; }, 50); };
      });
    });
  }
  async function hatMuddle(t) {
    const hats = { friends: ['pip', 'tuff', 'lulu'], cats: [['party', 'crown', 'beanie']], clues: [] }, w = L.worlds(hats)[Math.floor(Math.random() * 6)][0];
    const a = await give(hats, { answer: w, hat: true, say: 'Who wants which hat? Drag a hat to a friend and see!' }); if (!alive(t)) return; progress(.4);
    await sheet(`${a} tries!`, 0, `<p>${a <= 3 ? 'Wow, lucky! But luck does not come every time.' : 'That was all guessing. It works, but it is slow.'} What if we had clues?</p>`, 'Try with clues'); if (!alive(t)) return;
    const p = C.LESSON.clueTry, b = await give(p, { answer: L.solutions(p, PR)[0][0], clues: true, say: 'New parcels! This time you have clues. Tap a clue to hear it.' }); if (!alive(t)) return; progress(.85);
    const bar = (n, c, l) => `<div class="cmp"><span>${l}</span><i class="${c}" style="--w:${Math.min(100, n * 14)}%">${n}</i></div>`; talk(b < a ? 'Clues were faster than guessing.' : 'Clues tell you where each parcel goes.');
    await sheet(b < a ? 'Clues win!' : 'Clues help!', 0, `${bar(a, 'pk', 'Guessing')}${bar(b, 'gr', 'With clues')}<p>${b <= 3 ? 'With clues, you can work it out before you try.' : 'Read every clue first. Then you can get it in 3.'}</p>`, 'Next'); if (alive(t)) finish('guess', t, 'You found out why clues are better than guessing.');
  }

  /* ================= 2. Clue Wind ================= */
  async function clueWind(t) {
    const r = await P.blow({ p: C.LESSON.wind }, t, { predict: true }); if (!alive(t)) return; progress(.8); confetti(80); say('One way left. Now you know for sure!', 'joy', { quiet: true });
    await rule('One way left means you know!', 'Each clue blows some ways away. When one way is left, it must be true.', ['x', 'x', 'v']); if (alive(t)) { if (r.tries === 1) stars(2); finish('wind', t, 'You used clues to blow away what cannot be true.'); }
  }

  /* ================= 3. Thought Bubbles → turn into a grid ================= */
  async function thoughtBubbles(t) {
    const p = { friends: ['pip', 'momo', 'tuff'], cats: [['ball', 'kite', 'drum']], clues: [] }, m = L.blank(p), n3 = [0, 1, 2];
    const el = screen(`${sayHTML}<div class="thinkers">${p.friends.map((f, a) => `<div class="thinker"><div class="think">${n3.map(i => `<button class="bit" data-f="${a}" data-i="${i}" aria-label="${F[f].name} – ${C.ITEMS[p.cats[0][i]]}">${img(p.cats[0][i])}<span class="mk"></span></button>`).join('')}</div><div class="who">${friendImg(f)}<b>${F[f].name}</b></div></div>`).join('')}</div><div class="bar"></div>`, 'qthink');
    const bit = (f, i) => $(`.bit[data-f="${f}"][data-i="${i}"]`, el);
    const mark = (f, i, v) => { m[0][f][i] = v; const b = bit(f, i); b.classList.add(v > 0 ? 'yes' : 'no'); $('.mk', b).innerHTML = icon(v > 0 ? 'v' : 'x'); anim($('.mk', b), [{ transform: 'scale(.2)' }, { transform: 'scale(1.3)' }, { transform: 'none' }]); if (v > 0) { A.tick(f * 2 + i); $('.who img', b.closest('.thinker')).src = `img/${p.friends[f]}-joy.webp`; } else A.cross(i + f); };
    const step = (text, cells, v, nudge) => new Promise(r => { say(text); let left = cells.slice(), miss = 0; $('.thinkers', el).onclick = e => { const b = e.target.closest('.bit'); if (!b) return; const f = +b.dataset.f, i = +b.dataset.i, k = left.findIndex(c => c[0] === f && c[1] === i); if (k < 0) { if (m[0][f][i]) return; A.oops(); anim(b, [{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); say(nudge, 'think'); if (++miss > 1) left.forEach(c => bit(...c).classList.add('glowing')); return; } left.splice(k, 1); b.classList.remove('glowing'); mark(f, i, v); if (!left.length) { $('.thinkers', el).onclick = null; setTimeout(r, 650); } }; });
    const run = async (list, a, b) => { for (const [k, s] of list.entries()) { await step(...s); if (!alive(t)) return; progress(a + (b - a) * (k + 1) / list.length); } };
    await run([['Each friend is thinking of three toys. Pip does not have the ball. Cross it out!', [[0, 0]], -1, 'Find Pip. Then tap the ball in Pip\'s bubble.'], ['Pip does not have the drum. Cross it out!', [[0, 2]], -1, 'Find Pip. Then tap the drum.'], ['So what must Pip have? Tap it!', [[0, 1]], 1, 'Look in Pip\'s bubble. What is not crossed out?']], 0, .35); if (!alive(t)) return;
    await rule('The One Left rule', 'When only one is left, it must be yes.', ['x', 'x', 'v']); if (!alive(t)) return;
    await run([['Pip has the kite. There is just one kite. Who can\'t have it? Cross it out for them!', [[1, 1], [2, 1]], -1, 'There is only one kite. Tap the kite for the other two friends.']], .35, .5); if (!alive(t)) return;
    await rule('The One Each rule', 'A yes means everyone else is a no.', ['v', 'x', 'x']); if (!alive(t)) return;
    await run([['New clue! Tuff does not have the ball. Cross it out!', [[2, 0]], -1, 'Find Tuff. Then tap the ball.'], ['Use the One Left rule. What must Tuff have?', [[2, 2]], 1, 'Look in Tuff\'s bubble. Only one is left.'], ['Use the One Each rule. What can\'t Momo have now?', [[1, 2]], -1, 'Tuff has the drum. So Momo can\'t have it.'], ['What must Momo have?', [[1, 0]], 1, 'Only one is left in Momo\'s bubble.']], .5, .85); if (!alive(t)) return;
    say('You solved it! Now watch the bubbles line up.', 'joy'); const bar = $('.bar', el); bar.innerHTML = btn('go', 'next', 'Line them up', 'main'); await press(el, '[data-go]'); if (!alive(t)) return; bar.innerHTML = '';
    const from = $$('.bit', el).map(b => [b.getBoundingClientRect(), $('img', b).src]), who = $$('.who img', el).map(b => [b.getBoundingClientRect(), b.src]), g = new Grid(p, { marks: m, locked: true }), boxy = h('<div class="gridbox solo"></div>'); boxy.append(g.el); $('.thinkers', el).replaceWith(boxy); A.whoosh();
    const fly = ([r, src], to, d) => { const b = to.getBoundingClientRect(), im = h(`<img class="flyer" src="${src}" alt="">`); Object.assign(im.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(im); const a = im.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - r.left + (b.width - r.width) / 2}px,${b.top - r.top + (b.height - r.height) / 2}px) scale(${b.width / r.width})`, opacity: .9, offset: .85 }, { transform: `translate(${b.left - r.left + (b.width - r.width) / 2}px,${b.top - r.top + (b.height - r.height) / 2}px) scale(.3)`, opacity: 0 }], { duration: 1000, delay: d, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }); a.onfinish = () => im.remove(); to.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], { duration: 1000 + d, fill: 'backwards' }); setTimeout(() => A.tap(Math.round(d / 70)), d + 900); };
    if (!U.calm) { from.forEach((x, k) => fly(x, g.cell({ c: 0, f: Math.floor(k / 3), i: k % 3 }), k * 70)); who.forEach((x, k) => fly(x, $(`.rowh[data-f="${k}"] .pic`, g.el), k * 90)); await sleep(1700); } if (!alive(t)) return;
    say('You made a clue grid! Friends go down the side. Toys go along the top.', 'joy'); bar.innerHTML = btn('go', 'next', 'Wow, next!', 'main'); await press(el, '[data-go]'); if (alive(t)) finish('think', t, 'You found the One Left rule and the One Each rule.');
  }

  /* ================= 4. The Clue Grid: I do → we do → you do ================= */
  async function gridLesson(t) {
    const start = async (p, text) => { const el = screen(P.layout(p)), g = new Grid(p, { locked: true }); $('.gridbox', el).append(g.el); P.wireClues(el, p, g); say(text); return [el, g]; };
    { const p = C.LESSON.iDo, [el, g] = await start(p, 'Watch me first. A cross means no. A tick means yes.'); $('.bar', el).innerHTML = btn('go', 'next', 'Show me', 'main'); await press(el, '[data-go]'); if (!alive(t)) return; await P.walk(el, p, g, L.solve(p, PR).steps, t); if (!alive(t)) return; g.cheer(); progress(.33); await sheet('That\'s how it works!', 0, '<p>One clue at a time. Cross out what can\'t be true. Then look for the one that is left.</p>', 'Let\'s do one together'); if (!alive(t)) return; }
    { const p = C.LESSON.weDo, [el, g] = await start(p, 'Let\'s do this one together.'), steps = L.solve(p, PR).steps; await sleep(U.calm ? 50 : 1500);
      for (const [k, s] of steps.entries()) { if (!alive(t)) return; await new Promise(r => { let left = s.cells.slice(), miss = 0; const who = F[p.friends[s.f]]?.name, ask = { clue: () => `Clue ${s.clue + 1}. ${C.clueText(p.clues[s.clue])} What can we mark?`, each: () => `${C.fact(p, s.c, s.f, s.i)}. Use the One Each rule!`, leftRow: () => `Look at the row for ${who}. Use the One Left rule!`, leftCol: () => `Who is left for the ${C.ITEMS[p.cats[s.c][s.i]]}?` }[s.why](); P.lightClue(el, s.why === 'clue' ? s.clue : -1); say(ask);
          g.o.onCell = x => { const j = left.findIndex(c => c.f === x.f && c.i === x.i); if (j < 0) { if (g.m[0][x.f][x.i]) return; A.oops(); g.shake([x]); say(`Not sure about that box yet. ${ask}`, 'think'); if (++miss) g.light(left); return; } const c = left.splice(j, 1)[0]; g.set(c, c.v); g.cell(c).classList.remove('glow'); if (!left.length) { g.dim(); say(['Yes!', 'Great spotting!', 'That\'s it!'][k % 3], 'joy'); setTimeout(r, U.calm ? 100 : 900); } }; }); }
      if (!alive(t)) return; g.o.onCell = () => {}; g.cheer(); A.good(3); progress(.66); await sleep(700); await sheet('We did it!', 0, '<p>Now you try. I will be here if you want a hint.</p>', 'My turn'); if (!alive(t)) return; }
    const q = { id: 'lesson', type: 'grid', skill: 'One Left', p: C.LESSON.youDo, say: 'Your turn! Tap once for no. Tap again for yes.' }, t0 = Date.now(), r = await P.grid(q, t); if (!alive(t)) return; log(q, 'lesson', r, Date.now() - t0); stars(score(r)); await sheet(CHEERS[0], score(r), '<p>You used the clue grid on your own.</p>', 'Next'); if (alive(t)) finish('lesson', t, 'You can fill a clue grid, one clue at a time.');
  }

  /* ================= 5–8. Practice levels ================= */
  const CHEERS = ['Delivered!', 'Ding ding!', 'Brilliant!', 'You cracked it!', 'Plink plonk!', 'Super sleuth!', 'Special delivery!'];
  const score = r => r.shown ? 1 : r.hints === 0 && r.tries <= 1 ? 3 : r.hints <= 2 && r.tries <= 2 ? 2 : 1;
  function log(q, lv, r, ms) {
    const s = score(r); S.log.push({ id: q.id, lv, type: q.type, skill: q.skill, given: r.given, slips: r.slips.slice(0, 6), tries: r.tries, hints: r.hints, shown: r.shown, s, ms, at: Date.now() }); if (S.log.length > 500) S.log.shift();
    if (C.LEVELS[lv]) { S.best[q.id] = Math.max(S.best[q.id] || 0, s); S.review = S.review.filter(x => x !== q.id); if (s === 1) S.review.push(q.id); } S.streak = s === 3 ? S.streak + 1 : 0; save(); return s;
  }
  async function one(q, lv, t, last) { // ask, score, explain, celebrate
    const t0 = Date.now(), r = await P.ask(q, t); if (!alive(t)) return null; const s = log(q, lv, r, Date.now() - t0), sol = C.solution(q); stars(s); A.good(Math.max(1, S.streak)); mood('joy'); if (s === 3) confetti(60);
    const why = q.type === 'grid' ? (s === 3 ? 'You read every clue and made sure before you delivered.' : s === 2 ? 'You kept checking until every box was sure.' : 'You stuck with it. Watch for boxes that are sure, not maybe.') : sol.steps[sol.steps.length - 1], head = r.shown ? 'Now you know how!' : CHEERS[S.log.length % CHEERS.length]; talk(head + ' ' + why);
    await sheet(head, s, `<p><b class="ans">${esc(sol.answer)}</b></p><p>${esc(why)}</p><details><summary>See each step</summary><ol>${sol.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`, last ? 'Finish' : 'Next puzzle'); if (!alive(t)) return null;
    if (S.streak > 0 && S.streak % 5 === 0) await jam(true); return s;
  }
  let seedNow = () => { S.seed = (S.seed * 48271 + 11) % 2147483647; save(); return S.seed; };
  const fresh = (lv, skill = 'Fresh puzzle') => ({ id: 'new', type: 'grid', skill, p: C.makePuzzle(lv, seedNow()) });
  async function level(id, t) {
    const lv = C.LEVELS[id], n = lv.qs.length; let k = S.pos[id] || 0; if (k >= n) k = 0;
    if (id === 'boss' && !k) { await shots([{ bg: 'fog', cast: [['grumble-grumpy', 'drift']], text: 'Who goes there? I am Grumble. I made the mix-up!' }, { bg: 'fog', cast: [['glim-think', 'fly'], ['grumble-sad', 'drift']], text: 'Glim thinks Grumble looks sad. Solve four puzzles to clear the fog.', go: 'Clear the fog' }], t); if (!alive(t)) return; }
    for (; k < n; k++) {
      scene(id === 'boss' ? 'fog' : 'dusk', true); if (id === 'boss') document.body.style.setProperty('--fog', 1 - k / n); progress(k / n); title(`${lv.name} · ${k + 1} of ${n}`); const s = await one(lv.qs[k], id, t, k === n - 1); if (s === null) return; S.pos[id] = k + 1; save(); progress((k + 1) / n);
      if (s === 1 && k < n - 1 && id !== 'easy') { const a = await sheet('Want a warm-up?', 0, '<p>That one was tricky. A gentler puzzle can help.</p>', 'Yes, a warm-up', '<button class="btn ghost" data-alt="skip"><span>Keep going</span></button>'); if (!alive(t)) return; if (a === 'next') { const w = await one(fresh(id === 'hard' || id === 'boss' ? 'medium' : 'easy', 'Warm-up'), 'extra', t); if (w === null) return; } }
    }
    S.pos[id] = 0; save(); if (id === 'boss') return ending(t);
    finish(id, t, { easy: 'You can use clues to cross out and find the one left.', medium: 'You can use either-or clues, order clues and group clues.', hard: 'You can solve big grids and even two grids at once. Wow!' }[id]);
  }
  async function ending(t) {
    S.done.boss = true; save(); stars(10); A.win();
    await shots([{ bg: 'fog', cast: [['grumble-sad', 'drift']], text: 'You did it. I only mixed them up because nobody sends me a parcel.' }, { bg: 'dusk', cast: [['glim-joy', 'fly'], ['parcel', 'pop'], ['grumble-sad', 'drift']], text: 'Wait! One parcel is left. The label says, To Grumble, from your friends.' }, { bg: 'dawn', cast: [['pip-joy', 'pop'], ['momo-joy', 'pop'], ['grumble-joy', 'pop'], ['tuff-joy', 'pop'], ['lulu-joy', 'pop']], text: 'The fog is gone. Everyone is in the party. Great work, clue finder!', go: 'Hooray!' }], t);
    if (!alive(t)) return; scene('dawn', true); finish('boss', t, 'You cleared the fog and found a new friend.');
  }
  async function endless(lv) { // rounds of six brand-new puzzles, as many as you like
    const t = newRun(), name = C.LEVELS[lv].name; closeAll(); chrome(true); scene('dusk', true); let got = 0; A.start();
    for (let k = 0; k < 6; k++) { title(`${name} extra · ${k + 1} of 6`); progress(k / 6); const s = await one(fresh(lv), 'extra', t, k === 5); if (s === null) return; got += s; }
    progress(1); const a = await sheet('Round complete!', 3, `<p>You earned ${got} stars. The next round has new puzzles.</p>`, 'Another round', '<button class="btn ghost" data-alt="map"><span>Map</span></button>'); if (alive(t)) a === 'map' ? map() : endless(lv);
  }
  async function fixit() { // brings back tricky puzzles, then mixes in older skills
    const t = newRun(), all = Object.values(C.LEVELS).flatMap(l => l.qs.map(q => [q, l.id])); closeAll(); chrome(true); scene('dusk', true); A.start();
    const seen = all.filter(([q]) => S.best[q.id]), tricky = all.filter(([q]) => S.review.includes(q.id)).slice(0, 5), mix = seen.filter(x => !tricky.includes(x)).sort(() => Math.random() - .5).slice(0, 6 - tricky.length), list = [...tricky, ...mix]; while (list.length < 5) list.push([fresh('easy', 'Mixed review'), 'extra']);
    for (const [k, [q, lv]] of list.entries()) { title(`Mixed review · ${k + 1} of ${list.length}`); progress(k / list.length); if (await one(q, lv, t, k === list.length - 1) === null) return; } progress(1); await sheet('Review complete!', 3, '<p>Coming back to old puzzles makes your brain remember.</p>', 'Map'); if (alive(t)) map();
  }

  /* ================= map ================= */
  function map() {
    newRun(); closeAll(); chrome(false); scene(S.done.boss ? 'dawn' : 'dusk', true); title('Map'); progress(Object.keys(S.done).length / STOPS.length); const now = nextOpen();
    const el = screen(`<h1 class="mh">Lantern Bay</h1><div class="path"><svg aria-hidden="true"></svg>${STOPS.map((s, i) => `<button class="node ${S.done[s.id] ? 'done' : ''} ${s === now ? 'now' : ''}" style="--i:${i}" data-go="${s.id}"><span class="orb">${img(s.pic)}${S.done[s.id] ? `<i>${icon('v')}</i>` : ''}</span><b>${s.name}</b><small>${s.note}</small></button>`).join('')}</div>
      <div class="row extras"><button class="btn main" data-go="${now.id}">${icon('next')}<span>${S.done[now.id] ? 'Play' : 'Continue'}: ${now.name}</span></button><button class="btn soft" data-x="fix"><span>Mixed review${S.review.length ? ` (${S.review.length} tricky)` : ''}</span></button><button class="btn soft" data-x="words"><span>Word corner</span></button><button class="btn soft" data-x="jam"><span>Jam with friends</span></button></div>
      <div class="row extras"><b class="lbl">Endless new puzzles</b>${['easy', 'medium', 'hard'].map(x => `<button class="btn ghost" data-e="${x}"><span>${C.LEVELS[x].tag}</span></button>`).join('')}</div>`, 'mapview');
    const draw = () => { const box = $('.path', el); if (!box || !box.isConnected) return; const b = box.getBoundingClientRect(), pts = $$('.orb', el).map(o => { const r = o.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; }), d = pts.map((q, i) => { if (!i) return `M${q}`; const a = pts[i - 1], m = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2]; return Math.abs(a[1] - q[1]) > Math.abs(a[0] - q[0]) ? `C${a[0]},${m[1]} ${q[0]},${m[1]} ${q}` : `C${m[0]},${a[1]} ${m[0]},${q[1]} ${q}`; }).join(' '); $('svg', box).innerHTML = `<path d="${d}" class="p1"/><path d="${d}" class="p2"/>`; };
    setTimeout(draw, 420); draw(); window.onresize = draw;
    el.onclick = e => { const b = e.target.closest('[data-go],[data-x],[data-e]'); if (!b) return; A.start(); A.tap(3); if (b.dataset.go) go(b.dataset.go); else if (b.dataset.e) endless(b.dataset.e); else ({ fix: fixit, words, jam: () => jam(false) })[b.dataset.x](); };
  }

  /* ================= 9. Puzzle Maker ================= */
  async function maker(t) {
    const sets = ['toys', 'snacks', 'rides', 'music', 'hats']; let set = 'toys', sol = [0, 1, 2], fr = ['pip', 'momo', 'tuff'];
    const p = () => ({ friends: fr, cats: [C.SETS[set].items.slice(0, 3)], clues: [] });
    { // step 1: hide the parcels
      const el = screen(`${sayHTML}<div class="choices sets">${sets.map(s => `<button class="btn ghost" data-set="${s}"><span>${C.SETS[s].title}</span></button>`).join('')}</div><div class="mk1"></div><div class="bar">${btn('go', 'next', 'That\'s my secret', 'main')}</div>`, 'qmake'); say('Make your own puzzle! Tap a friend to change their secret parcel.');
      const paint = () => { $$('[data-set]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.set === set)); $('.mk1', el).innerHTML = fr.map((f, a) => `<button class="fr" data-f="${a}" aria-label="${F[f].name} – ${C.ITEMS[p().cats[0][sol[a]]]}"><span class="fpic">${friendImg(f)}<span class="held h0">${img(p().cats[0][sol[a]])}</span></span><b>${F[f].name}</b></button>`).join(''); }; paint();
      el.addEventListener('click', e => { const s = e.target.closest('[data-set]'), b = e.target.closest('.fr'); if (s) { set = s.dataset.set; A.tap(2); paint(); } if (b) { const a = +b.dataset.f, o = (a + 1) % 3; [sol[a], sol[o]] = [sol[o], sol[a]]; A.tap(a); paint(); } }); await press(el, '[data-go]'); if (!alive(t)) return; progress(.35);
    }
    const q = p(), st = C.SETS[set], el = screen(`${sayHTML}<div class="mk2"><div class="build"><div class="pickers"></div><button class="btn main" data-add><span>Add this clue</span></button><h2>My clues</h2><div class="clues mine"></div></div><div><div class="ways"><b>6</b><span>ways left</span></div><div class="maybes"></div></div></div><div class="bar">${btn('play', 'next', 'Play my puzzle', 'main')}</div>`, 'qmake'); say('Now write clues. Keep going until just one way is left.'); let f = 0, no = true, i = 0;
    const paint = () => {
      $('.pickers', el).innerHTML = `<div class="choices">${fr.map((x, a) => `<button class="btn chip" data-pf="${a}" aria-pressed="${a === f}" aria-label="${F[x].name}">${friendImg(x)}</button>`).join('')}</div><div class="choices"><button class="btn chip" data-pn="0" aria-pressed="${!no}"><span>${st.yes}</span></button><button class="btn chip" data-pn="1" aria-pressed="${no}"><span>${st.no}</span></button></div><div class="choices">${q.cats[0].map((x, a) => `<button class="btn chip" data-pi="${a}" aria-pressed="${a === i}" aria-label="${C.ITEMS[x]}">${img(x)}</button>`).join('')}</div>`;
      $('.mine', el).innerHTML = q.clues.map((k, n) => `<div class="mineRow">${clueCard(k, n)}<button class="round small" data-del="${n}" aria-label="Remove clue ${n + 1}">${icon('close')}</button></div>`).join('') || '<p class="hintline">No clues yet.</p>';
      const W = L.solutions(q, PR); $('.ways b', el).textContent = W.length; $('.maybes', el).innerHTML = W.map(w => worldCard(q, w)).join(''); $('[data-play]', el).disabled = W.length !== 1; return W.length;
    }; paint();
    await new Promise(r => el.addEventListener('click', e => {
      const d = e.target.closest('[data-pf],[data-pn],[data-pi],[data-del],[data-add],[data-play],.clue'); if (!d) return; const v = d.dataset;
      if (v.pf) f = +v.pf; if (v.pn) no = v.pn === '1'; if (v.pi) i = +v.pi; if (v.del) { q.clues.splice(+v.del, 1); A.pop(); } if (v.clue) { readClue(q, +v.clue, $('.ct', d)); return; } if (d.matches('[data-play]')) { A.click(); r(); return; }
      if (d.matches('[data-add]')) {
        const k = { t: no ? 'not' : 'is', f: fr[f], i: q.cats[0][i] }, b4 = L.solutions(q, PR).length; if ((sol[f] === i) === no) { A.oops(); say('That clue does not match your secret. Change one part.', 'think'); return; } if (q.clues.some(c => JSON.stringify(c) === JSON.stringify(k))) { A.oops(); say('You have that clue. Try a new one.', 'think'); return; }
        q.clues.push(k); const n = paint(); anim($('.ways b', el), [{ transform: 'scale(1.6)' }, { transform: 'none' }]); if (n === b4) { A.click(); say('That clue is true, but it did not blow any ways away. Do you need it?', 'think'); } else { A.whoosh(); A.good(4 - Math.min(3, n)); say(n === 1 ? `One way left! Your puzzle works with ${q.clues.length} ${q.clues.length === 1 ? 'clue' : 'clues'}.` : `${n} ways are left. Keep going.`, n === 1 ? 'joy' : 'happy'); if (n === 1) confetti(60); } return;
      } A.tap(f + i); paint();
    })); if (!alive(t)) return; progress(.7);
    await sheet('Pass it on!', 0, '<p>Give this to a friend or a grown-up. Can they solve your puzzle?</p>', 'Start the puzzle'); if (!alive(t)) return;
    const mine = { id: 'mine', type: 'grid', skill: 'Puzzle Maker', p: q }, t0 = Date.now(), r = await P.grid(mine, t); if (!alive(t)) return; log(mine, 'extra', r, Date.now() - t0); stars(3);
    const a = await sheet('Your puzzle works!', 3, `<p>You made a real logic puzzle with ${q.clues.length} clues. Can you make one with fewer?</p>`, 'All done', '<button class="btn ghost" data-alt="again"><span>Make another</span></button>'); if (alive(t)) a === 'again' ? go('maker') : finish('maker', t, 'You can make a puzzle with just one answer.');
  }

  /* ================= jam: every friend is an instrument ================= */
  function jam(reward) {
    const t0 = $('.jam'); if (t0) t0.remove(); const ids = Object.keys(F), el = h(`<div class="modal jam" role="dialog" aria-modal="true" aria-label="Jam with friends"><div class="panel"><h2>${reward ? 'Five in a row! Jam time!' : 'Jam with friends'}</h2><p>Tap the friends to make a tune.</p><div class="pads">${ids.map((f, a) => [0, 1, 2].map(k => `<button class="pad" style="--fc:${F[f].color}" data-n="${4 + a * 2 + k * 3}" data-f="${f}" aria-label="${F[f].name}, note ${k + 1}">${friendImg(f)}</button>`).join('')).join('')}</div><div class="row"><button class="btn soft" data-tune><span>Play my tune</span></button><button class="btn main" data-x>${icon('next')}<span>${reward ? 'Back to puzzles' : 'Done'}</span></button></div></div></div>`), tune = []; A.hush(); document.body.append(el); A.win();
    const hit = b => { A.note(+b.dataset.n); const im = $('img', b); im.src = `img/${b.dataset.f}-joy.webp`; anim(im, [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.12,.95)' }, { transform: 'none' }], { duration: 260 }); setTimeout(() => { im.src = `img/${b.dataset.f}-happy.webp`; }, 320); };
    $('.pads', el).onpointerdown = e => { const b = e.target.closest('.pad'); if (b) { hit(b); tune.push(b); if (tune.length > 16) tune.shift(); } }; $('.pads', el).onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e.target); tune.push(e.target); } };
    $('[data-tune]', el).onclick = () => (tune.length ? tune : $$('.pad', el).slice(0, 8)).forEach((b, k) => setTimeout(() => el.isConnected && hit(b), k * 240)); return new Promise(r => { $('[data-x]', el).onclick = () => { el.remove(); A.click(); r(); }; $('[data-x]', el).focus(); });
  }

  /* ================= word corner: hear it, then spell it ================= */
  function words() {
    newRun(); closeAll(); chrome(true); scene('dusk', true); title('Word corner'); progress(Object.keys(S.words).length / C.WORDS.length); const el = screen(`${sayHTML}<div class="cards">${C.WORDS.map((w, k) => `<button class="card" data-k="${k}"><b>${w.w}</b>${S.words[w.w] ? starRow(S.words[w.w]) : '<span>Tap to hear</span>'}</button>`).join('')}</div><div class="bar">${btn('map', 'map', 'Map', 'ghost')}</div>`); say('Tap a puzzle word to hear it. Then try to spell it.'); $('[data-map]', el).onclick = map; $('.cards', el).onclick = e => { const b = e.target.closest('[data-k]'); if (b) { A.tap(+b.dataset.k); spell(C.WORDS[b.dataset.k], 'Guide'); } };
  }
  function spell(w, mode) {
    const t = newRun(), N = { Guide: 1, Hint: 2, Master: 3 }; title('Spell: ' + w.w); let at = 0, miss = 0;
    const el = screen(`${sayHTML}<div class="choices modes">${Object.keys(N).map(m => `<button class="btn ghost" data-m="${m}" aria-pressed="${m === mode}"><span>${m}</span></button>`).join('')}<button class="btn soft" data-abc><span>Say each letter</span></button></div><div class="slots">${[...w.w].map((c, k) => `<span data-l="${c}" class="${mode === 'Guide' || (mode === 'Hint' && !k) ? 'ghosty' : ''}"></span>`).join('')}</div><div class="kb">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map(r => `<div>${[...r].map(c => `<button class="key ${'aeiou'.includes(c) ? 'vowel' : ''}" data-c="${c}">${c}</button>`).join('')}</div>`).join('')}</div><div class="bar">${btn('back', 'undo', 'All words', 'ghost')}</div>`, 'qspell');
    say(mode === 'Master' ? `Spell the word ${'you hear'}. Pink keys are vowels.` : w.tip, 'happy', { quiet: true }); talk(`${w.w}. ${w.say} ${mode === 'Guide' ? w.tip : ''}`); U.coach.text = `${w.w}. ${w.say}`; const slots = $$('.slots span', el), mark = () => slots.forEach((s, k) => s.classList.toggle('cur', k === at)); mark();
    const type = async c => { if (at >= w.w.length || !alive(t)) return; if (c === w.w[at]) { slots[at].textContent = c; slots[at].className = 'in'; A.note(5 + at); at++; mark(); if (at === w.w.length) { document.onkeydown = null; S.words[w.w] = Math.max(S.words[w.w] || 0, miss > 2 ? 1 : N[mode]); stars(1); save(); A.win(); confetti(50); const up = { Guide: 'Hint', Hint: 'Master' }[mode]; await sleep(500); const a = await sheet(`You spelled ${w.w}!`, N[mode], `<p>${w.say}</p>`, up ? `Try ${up} mode` : 'All words', up ? '<button class="btn ghost" data-alt="all"><span>All words</span></button>' : ''); if (alive(t)) a === 'next' && up ? spell(w, up) : words(); } } else { miss++; A.oops(); anim(slots[at], [{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 250 }); if (miss > 1) { slots[at].classList.add('ghosty'); say(`Listen again. The next letter is ${w.w[at]}.`, 'think'); } } };
    $('.kb', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) type(b.dataset.c); }; document.onkeydown = e => { if (!alive(t)) { document.onkeydown = null; return; } if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) type(e.key.toLowerCase()); };
    $('.modes', el).onclick = e => { const m = e.target.closest('[data-m]'); if (m) { A.click(); spell(w, m.dataset.m); } else if (e.target.closest('[data-abc]')) talk([...w.w].join(', ') + '. ' + w.w, { rate: .7 }); }; $('[data-back]', el).onclick = () => { A.click(); words(); };
  }

  /* ================= grown-ups ================= */
  const contact = '<div class="contact"><h3>Contact LearnFun</h3><p><a class="btn wa" href="https://wa.me/918002416363" target="_blank" rel="noopener">Book a demo class on WhatsApp</a></p><p>WhatsApp: <a href="https://wa.me/918002416363" target="_blank" rel="noopener">+91 80024 16363</a><br>Phone: <a href="tel:+918839694312">+91 88396 94312</a><br>Website: <a href="https://learnfun.in" target="_blank" rel="noopener">learnfun.in</a></p></div>';
  function parents() {
    A.hush(); const el = h(`<div class="modal" role="dialog" aria-modal="true" aria-label="For parents and teachers"><div class="panel wide"><button class="round" data-x aria-label="Close">${icon('close')}</button><h2>For parents and teachers</h2><p>This app teaches children aged 6–9 (about Grades 1–4) to reason with clues. Children learn to rule out what cannot be true until one answer is left.</p>
      <h3>What your child will learn</h3><ul><li>To read a clue carefully, including the word “not”.</li><li>To tell the difference between “I am sure” and “maybe”.</li><li>To record thinking in a grid with crosses and ticks.</li><li>To check work and find a mistake.</li><li>To make a logic puzzle that has exactly one answer.</li></ul>
      <h3>How it teaches</h3><p>Children first give hats to friends by guessing. Then they see all six possible answers as pictures, and clues blow some away. Next, thought bubbles line up to become a grid. The rules are named only after children have found them. Then come 33 puzzles from easy to boss level, plus new puzzles in every extra round.</p>
      <h3>How to use it</h3><p>Play for 15–20 minutes at a time. Ask, “How do you know?” Every instruction can be read aloud. Progress is saved in this browser only, and nothing is sent to us.</p><div class="row"><button class="btn main" data-teach><span>Open the teacher view</span></button></div>${contact}</div></div>`);
    document.body.append(el); $('[data-x]', el).onclick = () => el.remove(); $('[data-teach]', el).onclick = () => { el.remove(); gate(); }; $('[data-x]', el).focus();
  }
  function gate() { // keeps answers away from children
    closeAll(); const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7), el = h(`<div class="modal" role="dialog" aria-modal="true" aria-label="Grown-ups only"><form class="panel"><h2>Grown-ups only</h2><p>The teacher view shows every answer. What is ${a} × ${b}?</p><input inputmode="numeric" autocomplete="off" aria-label="Answer"><p class="hintline" role="status"></p><div class="row"><button type="button" class="btn ghost" data-x><span>Back</span></button><button class="btn main"><span>Open</span></button></div></form></div>`);
    document.body.append(el); $('input', el).focus(); $('[data-x]', el).onclick = () => el.remove(); $('form', el).onsubmit = e => { e.preventDefault(); if (+$('input', el).value === a * b) { el.remove(); teacher('overview'); } else $('.hintline', el).textContent = 'Not quite. Please try again.'; };
  }
  const SLIPS = { guess: ['Ticks before being sure', 'Ask “Could it be anything else?” before a tick. Replay the “Sure or maybe” questions.'], not: ['Misses the word “not”', 'Have the child read the clue aloud and stress “not” before touching the grid.'], clue: ['Misreads a clue', 'Point to each word. Ask the child to say the clue in their own words.'], each: ['Puts two ticks in one row or column', 'Revisit the One Each rule with real objects: one hat for each person.'], missed: ['Does not see that a box is certain', 'Cover the crossed-out boxes. Ask how many are left.'], checking: ['Taps a correct mark when hunting for a slip', 'Check one clue at a time against the grid, not the grid at random.'], enough: ['Picks a clue that leaves more than one answer', 'Draw both remaining answers and look for what is different.'] };
  const mins = ms => ms < 60000 ? Math.round(ms / 1000) + ' s' : Math.floor(ms / 60000) + ' min ' + Math.round(ms % 60000 / 1000) + ' s', TYPE = { grid: 'Fill the grid', blow: 'Clue wind', judge: 'Sure or maybe', bug: 'Find the slip', pick: 'Choose a clue' };
  function teacher(tab) {
    newRun(); closeAll(); const el = h(`<div class="teacher" role="dialog" aria-modal="true" aria-label="Teacher view"><header><h2>Teacher view</h2><nav>${[['overview', 'Overview'], ['attempts', 'Attempts'], ['answers', 'Answers'], ['plan', 'Lesson plan']].map(x => `<button class="btn ghost" data-t="${x[0]}" aria-pressed="${x[0] === tab}"><span>${x[1]}</span></button>`).join('')}</nav><button class="btn main" data-x><span>Close</span></button></header><div class="tbody"></div></div>`), box = $('.tbody', el), G = S.log;
    const tot = G.length, sum = f => G.reduce((a, x) => a + f(x), 0), pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
    if (tab === 'overview') {
      const sk = {}; G.forEach(x => { (sk[x.skill] = sk[x.skill] || []).push(x.s); }); const rows = Object.entries(sk).map(([k, v]) => { const r = v.slice(-4), a = r.reduce((x, y) => x + y, 0) / r.length; return [k, v.length, a, v.length >= 2 && a >= 2.5 ? 'Mastered' : a >= 1.8 ? 'Growing' : 'Needs revision']; }).sort((a, b) => a[2] - b[2]), sl = Object.entries(S.slips).sort((a, b) => b[1] - a[1]), weak = rows.find(r => r[3] === 'Needs revision');
      box.innerHTML = `<label class="nm">Student name <input value="${esc(S.name)}" placeholder="Type a name" maxlength="40"></label><div class="tiles">${[[tot, 'Puzzles tried'], [pct(G.filter(x => x.s === 3).length, tot), 'Right first time, no hints'], [sum(x => x.hints), 'Hints used'], [mins(S.timeMs), 'Time in the app'], [`${STOPS.filter(s => S.done[s.id]).length} of ${STOPS.length}`, 'Stops finished'], [S.days.n, 'Days in a row']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
        <h3>Skills</h3>${rows.length ? `<table><tr><th>Skill</th><th>Tried</th><th>Recent stars (of 3)</th><th>Status</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2].toFixed(1)}</td><td><span class="pill ${r[3][0]}">${r[3]}</span></td></tr>`).join('')}</table>` : '<p>No puzzles tried yet.</p>'}<h3>Common mistakes</h3>${sl.length ? `<table><tr><th>What happened</th><th>Times</th><th>What to try</th></tr>${sl.map(([k, n]) => `<tr><td>${SLIPS[k][0]}</td><td>${n}</td><td>${SLIPS[k][1]}</td></tr>`).join('')}</table>` : '<p>No mistakes recorded yet.</p>'}<h3>Suggested next step</h3><p>${weak ? `Revise “${weak[0]}” with Mixed review on the map.` : S.review.length ? 'Play Mixed review. It brings back the tricky puzzles.' : `Continue to ${nextOpen().name}.`}</p><div class="row left"><button class="btn soft" data-csv><span>Download report (CSV)</span></button><button class="btn ghost" data-reset><span>Reset this student</span></button></div>${contact}`;
      $('.nm input', box).oninput = e => { S.name = e.target.value.trim(); save(); }; $('[data-csv]', box).onclick = () => { const q = x => `"${String(x ?? '').replace(/"/g, '""').replace(/^[=+@-]/, '\'$&')}"`, c = [['Student', 'When', 'Question', 'Level', 'Type', 'Skill', 'Final answer', 'Slips', 'Tries', 'Hints', 'Shown solution', 'Stars', 'Seconds'], ...G.map(x => [S.name, new Date(x.at).toLocaleString(), x.id, x.lv, TYPE[x.type], x.skill, x.given, x.slips.join('; '), x.tries, x.hints, x.shown ? 'yes' : 'no', x.s, Math.round(x.ms / 1000)])].map(r => r.map(q).join(',')).join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + c], { type: 'text/csv' })); a.download = 'clue-grid-report.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
      $('[data-reset]', box).onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; $('span', b).textContent = 'Tap again to erase all progress'; return; } U.reset(); stars(0); teacher('overview'); };
    }
    if (tab === 'attempts') box.innerHTML = tot ? `<p>Newest first. 3 stars means right first time with no hints.</p><div class="scroll"><table><tr><th>When</th><th>Question</th><th>Skill</th><th>Final answer</th><th>Slips on the way</th><th>Tries</th><th>Hints</th><th>Time</th><th>Stars</th></tr>${G.slice().reverse().slice(0, 200).map(x => `<tr><td>${new Date(x.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</td><td>${x.id} · ${TYPE[x.type]}</td><td>${x.skill}</td><td>${esc(x.given)}${x.shown ? ' <i>(solution shown)</i>' : ''}</td><td>${esc(x.slips.join('; ')) || '–'}</td><td>${x.tries}</td><td>${x.hints}</td><td>${mins(x.ms)}</td><td>${x.s}</td></tr>`).join('')}</table></div>` : '<p>No puzzles tried yet.</p>';
    if (tab === 'answers') box.innerHTML = Object.values(C.LEVELS).map(l => `<h3>${l.name} (${l.tag})</h3>${l.qs.map((q, k) => { const s = C.solution(q), extra = q.type === 'judge' ? `<p>Question box: ${C.pair(q.p, { c: q.cell[0], f: q.cell[1], i: q.cell[2] })}</p>` : q.type === 'pick' ? `<p>Choices: ${q.options.map((o, n) => 'ABCD'[n] + '. ' + C.clueText(o)).join(' ')}</p>` : ''; return `<details><summary><b>${l.tag} ${k + 1}</b> · ${TYPE[q.type]} · ${q.skill}</summary><p>Clues: ${q.p.clues.map((c, n) => `(${n + 1}) ${C.clueText(c)}`).join(' ')}</p>${extra}<p class="ans"><b>Answer: ${esc(s.answer)}</b></p><ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`; }).join('')}`).join('') + '<p>Extra rounds make new puzzles each time. Each one shows its worked steps after it is solved.</p>';
    if (tab === 'plan') box.innerHTML = `<h3>Goal</h3><p>Use clues to rule out what cannot be true, and say how you know. Best for ages 6–9. No arithmetic is needed until the bun puzzles, which use more, fewer and even numbers to 4.</p><h3>60-minute plan (or two 30-minute lessons)</h3><table><tr><th>Time</th><th>Stop</th><th>What to ask</th></tr><tr><td>5 min</td><td>Hat Muddle</td><td>How many tries did guessing take? Why?</td></tr><tr><td>7 min</td><td>Clue Wind</td><td>How many ways will this clue blow away? How did you know?</td></tr><tr><td>8 min</td><td>Thought Bubbles</td><td>Only one is left. What does that tell us?</td></tr><tr><td>10 min</td><td>The Clue Grid</td><td>Which clue should we use first? Does the order matter?</td></tr><tr><td>20 min</td><td>Cosy Cove, then Windy Pier</td><td>Are you sure, or is it maybe?</td></tr><tr><td>7 min</td><td>Puzzle Maker</td><td>Can you make it work with fewer clues?</td></tr><tr><td>3 min</td><td>Recap</td><td>Tell me the One Left rule and the One Each rule.</td></tr></table><h3>Support and stretch</h3><ul><li><b>Support:</b> use real hats or toys. Cover crossed-out boxes with counters.</li><li><b>Stretch:</b> solve Lighthouse Hill with Quick crosses off, or write a puzzle with an “or” clue on paper.</li></ul><h3>How hints work</h3><p>The first hint points to a clue or row. The second lights up the boxes. The third does that one step and says why. After more help, the child can watch the full solution. Puzzles solved with a lot of help return in Mixed review.</p>`;
    document.body.append(el); $('nav', el).onclick = e => { const b = e.target.closest('[data-t]'); if (b) teacher(b.dataset.t); }; $('[data-x]', el).onclick = () => { el.remove(); map(); };
  }

  /* ================= top bar & menu ================= */
  const closeAll = () => { $$('.modal,.teacher,.flyer').forEach(x => x.remove()); menu(false); U.sweep(); document.onkeydown = null; };
  function menu(on) { $('#menu').hidden = !on; $('#btnMenu').setAttribute('aria-expanded', on); }
  const sync = () => { $$('[data-sw]').forEach(b => b.setAttribute('aria-checked', b.dataset.sw === 'focus' ? document.body.classList.contains('focus') : A.state[b.dataset.sw])); $('#btnMusic').setAttribute('aria-pressed', A.state.music); $('#vol').value = A.state.vol; };
  $('#btnMenu').onclick = () => { A.click(); menu($('#menu').hidden); }; $('#btnMap').onclick = () => { A.start(); map(); }; $('#btnMusic').onclick = async () => { const was = A.state.music; await A.start(); A.set('music', !was); sync(); }; $('#vol').oninput = e => A.set('vol', +e.target.value);
  $('#menu').onclick = e => { const b = e.target.closest('[data-sw],[data-menu]'); if (!b) return; if (b.dataset.sw === 'focus') document.body.classList.toggle('focus'); else if (b.dataset.sw) A.set(b.dataset.sw, !A.state[b.dataset.sw]); else { menu(false); ({ home: splash, map, parents, teacher: gate, story: intro })[b.dataset.menu](); } sync(); };
  document.addEventListener('pointerdown', e => { if (!$('#menu').hidden && !e.target.closest('#menu,#btnMenu')) menu(false); }); document.addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); const m = $('.modal:not(.jam)'); if (m) m.remove(); if (document.body.classList.contains('focus')) { document.body.classList.remove('focus'); sync(); } } });
  document.addEventListener('pointerdown', () => A.start()); // if the sound library arrives late, the next tap turns music on
  sync(); stars(0); splash(); window.LQ = { go, map, splash, endless, teacher, jam, words, fixit, ending: () => ending(newRun()) };
})();
