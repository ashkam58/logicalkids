/* Shared UI: saved state, Glim the coach, word pills, clue cards, the clue grid, picture cards, confetti. */
(function () {
  const C = window.Content, L = window.Logic, A = window.Sound, G = window.gsap || null;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = html => { const t = document.createElement('div'); t.innerHTML = html.trim(); return t.firstElementChild; }; // not <template>: there, loaded pictures would start again and flash blank
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const anim = (el, keys, o) => el && !calm && el.animate ? el.animate(keys, { duration: 450, easing: 'cubic-bezier(.3,1.5,.5,1)', ...o }) : null;
  const img = (n, cls = '') => `<img src="img/${n}.webp" alt="" class="${cls}" draggable="false" decoding="sync">`;
  const friendImg = (f, mood = 'happy') => img(f + '-' + mood);

  const I = {
    sound: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    map: '<path d="M12 21s7-6.4 7-11.5A7 7 0 0 0 5 9.500C5 14.600 12 21 12 21z" fill="currentColor"/><circle cx="12" cy="9.500" r="2.800" fill="#fff"/>',
    bulb: '<path d="M12 2.500a7 7 0 0 0-4 12.700V18h8v-2.800a7 7 0 0 0-4-12.700z" fill="currentColor"/><path d="M9 20.500h6" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
    undo: '<path d="M8 5 4 9l4 4M4.500 9H14a5 5 0 0 1 0 10h-3" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
    next: '<path d="M8 4.500 17 12l-9 7.500z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    star: '<path d="m12 2.500 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.900z" fill="currentColor"/>',
    close: '<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    x: '<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="4.200" stroke-linecap="round"/>',
    v: '<path d="m4.500 12.500 5 5.500L19.500 6.500" fill="none" stroke="currentColor" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round"/>',
    gift: '<path d="M4 11h16v9H4zM3 7h18v4H3z" fill="currentColor"/><path d="M12 7v13M12 7S8 7 8 4.500 12 4 12 7s0-5 4-2.500S12 7 12 7z" fill="none" stroke="#fff" stroke-width="1.800"/>'
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  /* ---------- pictures: every character and thing loads before play starts, and stays in memory ---------- */
  const art = (() => {
    const F = Object.keys(C.FRIENDS), friends = ['happy', 'joy', 'no'].flatMap(m => F.map(f => f + '-' + m)), glim = ['happy', 'talk', 'closed', 'joy', 'think', 'no'].map(m => 'glim-' + m);
    const names = [...new Set([...glim, ...C.SETS.hats.items, ...C.SETS.toys.items, ...friends, 'grumble-grumpy', 'parcel', ...Object.keys(C.ITEMS), 'grumble-sad', 'grumble-joy'])], kept = [], subs = new Set(); let got = 0;
    const load = (n, again) => new Promise(r => { const i = new Image(); kept.push(i); i.decoding = 'sync'; i.onload = r; i.onerror = () => again ? r() : setTimeout(() => load(n, true).then(r), 600); i.src = `img/${n}.webp`; });
    const all = Promise.all(names.map(n => load(n).then(() => { got++; subs.forEach(f => f(got / names.length)); }))).then(() => { // story backdrops are bigger, so they come last
      ['bay-fog', 'bay-dawn'].forEach(n => { const i = new Image(); kept.push(i); i.src = `img/${n}${innerWidth / innerHeight <= .8 ? '-tall' : ''}.webp`; });
    });
    return { names, done: () => got >= names.length, ready: f => { subs.add(f); f(got / names.length); return Promise.race([all, sleep(12000)]).then(() => subs.delete(f)); } };
  })();
  const late = el => $$('img', el).forEach(i => { if (i.complete && i.naturalWidth) return; i.classList.add('late'); i.onload = i.onerror = () => i.classList.remove('late'); }); // soft placeholder, never a blank

  /* ---------- saved progress ---------- */
  const KEY = 'lq-app1', fresh = () => ({ name: '', stars: 0, done: {}, pos: {}, best: {}, log: [], review: [], slips: {}, words: {}, seed: 1, timeMs: 0, streak: 0, days: { n: 0, last: '', shield: 1 }, auto: false, seenIntro: false });
  let S = fresh(); try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* start fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const reset = () => { Object.assign(S, fresh()); save(); };
  (function days() {
    const d = k => { const x = new Date(); x.setDate(x.getDate() - k); return x.toLocaleDateString('en-CA'); }, t = S.days;
    if (t.last === d(0)) return; if (t.last === d(1)) t.n++; else if (t.last === d(2) && t.shield > 0) { t.shield--; t.n++; } else t.n = 1; t.last = d(0); save();
  })();
  setInterval(() => { if (!document.hidden) { S.timeMs += 5000; save(); } }, 5000);

  /* ---------- screens: a run token stops old screens from acting after you leave them ---------- */
  const stage = $('#stage'); let run = 0;
  const alive = t => t === run, newRun = () => { A.hush(); clearInterval(coach.timer); return ++run; };
  function screen(html, cls = '') { stage.className = 'stage ' + cls; stage.innerHTML = ''; const el = h(`<div class="screen ${cls}">${html}</div>`); stage.append(el); late(el); stage.scrollTop = 0; window.scrollTo(0, 0); anim(el, [{ opacity: 0, transform: 'translateY(-14px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 380 }); return el; }
  const scene = (bg, soft) => { document.body.dataset.bg = bg; document.body.classList.toggle('soft', !!soft); };
  const progress = f => { const b = $('#bar'); b.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; b.parentElement.setAttribute('aria-valuenow', Math.round(f * 100)); };
  const stars = n => { if (n) { S.stars += n; save(); anim($('#stars'), [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }]); } $('#starN').textContent = S.stars; };

  /* ---------- Glim, the coach ---------- */
  const sayHTML = '<section class="say"><button class="glim" aria-label="Glim, your guide">' + img('glim-happy') + '</button><div class="bubble" aria-live="polite"><p class="words"></p><button class="round small" data-replay aria-label="Hear it again" title="Hear it again">' + icon('sound') + '</button></div></section>';
  const coach = { mood: 'happy', timer: 0, text: '' };
  const face = m => $$('.glim img').forEach(i => { i.src = `img/glim-${m}.webp`; });
  function mood(m) { coach.mood = m; face(m); const g = $('.glim img'); if (m === 'joy') anim(g, [{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-7deg) scale(1.06,.96)' }, { transform: 'translateY(0) rotate(7deg) scale(.96,1.05)' }, { transform: 'none' }], { duration: 620 }); if (m === 'no') anim(g, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }]); }
  function talk(text, o = {}) {
    clearInterval(coach.timer); let open = false; const box = o.box; if (box) $$('.on', box).forEach(x => x.classList.remove('on'));
    coach.timer = setInterval(() => { open = !open; face(open ? 'talk' : 'closed'); }, 150);
    const spans = box ? $$('[data-at]', box) : [];
    return new Promise(res => A.speak(text, { rate: o.rate, word: at => { let cur = null; spans.forEach(s => { s.classList.remove('on'); if (+s.dataset.at <= at) cur = s; }); if (cur) cur.classList.add('on'); }, end: () => { clearInterval(coach.timer); spans.forEach(s => s.classList.remove('on')); face(coach.mood); res(); } }));
  }
  const pills = text => { let at = 0; return text.split(' ').map(w => { const s = `<span class="w" data-at="${at}">${esc(w)}</span>`; at += w.length + 1; return s; }).join(' '); };
  function say(text, m = 'happy', o = {}) {
    const box = $('.say .words'); if (!box) return Promise.resolve(); coach.text = text; box.innerHTML = pills(text); mood(m);
    const b = $('.say .bubble'); b.classList.toggle('kind', m === 'no' || m === 'think'); b.classList.toggle('yay', m === 'joy'); anim(b, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 260 });
    return o.quiet ? Promise.resolve() : talk(text, { box });
  }
  document.addEventListener('click', e => {
    const w = e.target.closest('.words .w'); if (w) { A.tap(+w.dataset.at % 6); w.classList.add('on'); A.speak(w.textContent.replace(/[^\w' -]/g, ''), { rate: .8, end: () => w.classList.remove('on') }); clearInterval(coach.timer); face(coach.mood); return; }
    if (e.target.closest('[data-replay]')) { A.click(); talk(coach.text, { box: $('.say .words') }); return; }
    if (e.target.closest('.glim')) { A.whoosh(); mood('joy'); setTimeout(() => mood('happy'), 900); }
  });

  /* ---------- clue cards ---------- */
  function clueHTML(k) { let at = 0; const t = C.clueText(k); return C.clueParts(k).map(p => { const s = p.text || p, glue = /^[.']/.test(s), i = t.indexOf(s, at); at = i + s.length; return (glue ? '' : ' ') + (p.pic ? `<span class="tok" data-at="${i}">${C.FRIENDS[p.pic] ? `<i class="av" style="background-image:url(img/${p.pic}-happy.webp)"></i>` : img(p.pic)}<b>${esc(s)}</b></span>` : `<span data-at="${i}">${esc(s)}</span>`); }).join('').replace(/\bnot\b/g, '<em>not</em>'); }
  const clueCard = (k, n, cls = '') => `<button class="clue ${cls}" data-clue="${n}"><i>${n + 1}</i><span class="ct">${clueHTML(k)}</span></button>`;
  const readClue = (p, n, el) => { const k = p.clues[n]; coach.text = C.clueText(k); return talk(C.clueText(k), { box: el }); };

  /* ---------- the clue grid ---------- */
  class Grid {
    constructor(p, o = {}) {
      this.p = p; this.n = p.friends.length; this.o = o; this.m = o.marks ? L.clone(o.marks) : L.blank(p); this.past = [];
      const cols = this.n * p.cats.length, names = C.FRIENDS;
      this.el = h(`<div class="gridwrap" style="--cols:${cols};--rows:${this.n};--cats:${p.cats.length}"><div class="cgrid" role="group" aria-label="Clue grid">
        <div class="corner" aria-hidden="true"></div>${p.cats.map((cat, c) => cat.map((it, i) => `<button class="colh ${i === 0 && c ? 'gap' : ''}" data-say="${C.ITEMS[it]}" data-c="${c}" data-i="${i}" aria-label="${C.ITEMS[it]}">${img(it)}<span>${C.ITEMS[it]}</span></button>`).join('')).join('')}
        ${p.friends.map((f, r) => `<button class="rowh" data-say="${names[f].name}" data-f="${r}" style="--fc:${names[f].color}" aria-label="${names[f].name}"><span class="pic">${friendImg(f)}</span><span class="nm">${names[f].name}</span></button>` + p.cats.map((cat, c) => cat.map((it, i) => `<button class="cell ${i === 0 && c ? 'gap' : ''}" data-c="${c}" data-f="${r}" data-i="${i}"></button>`).join('')).join('')).join('')}
      </div></div>`);
      this.el.addEventListener('click', e => {
        const b = e.target.closest('.cell'), s = e.target.closest('[data-say]');
        if (b) { const x = { c: +b.dataset.c, f: +b.dataset.f, i: +b.dataset.i }; this.o.onCell ? this.o.onCell(x, b) : this.o.locked || this.tap(x); } else if (s) { A.tap(+(s.dataset.i || s.dataset.f)); A.speak(s.dataset.say, { rate: .85 }); }
      });
      this.el.addEventListener('keydown', e => { // arrow keys move around the grid
        const b = e.target.closest('.cell'), d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!b || !d) return; e.preventDefault();
        const all = $$('.cell', this.el), k = all.indexOf(b), r = Math.floor(k / cols) + d[0], c = k % cols + d[1]; if (r >= 0 && r < this.n && c >= 0 && c < cols) all[r * cols + c].focus();
      });
      this.paint();
    }
    cell(x) { return $(`.cell[data-c="${x.c}"][data-f="${x.f}"][data-i="${x.i}"]`, this.el); }
    paint() {
      $$('.cell', this.el).forEach(b => { const x = { c: +b.dataset.c, f: +b.dataset.f, i: +b.dataset.i }, v = this.m[x.c][x.f][x.i]; if (b.dataset.v !== String(v)) { b.dataset.v = v; b.innerHTML = v === 1 ? icon('v') : v === -1 ? icon('x') : ''; } b.setAttribute('aria-label', C.pair(this.p, x) + ': ' + (v === 1 ? 'yes' : v === -1 ? 'no' : 'blank')); });
      this.p.friends.forEach((f, r) => { const pic = $(`.rowh[data-f="${r}"] .pic`, this.el), got = this.p.cats.map((cat, c) => cat[this.m[c][r].indexOf(1)]).filter(Boolean); $$('.held', pic).forEach(x => x.remove()); got.forEach((it, j) => pic.insertAdjacentHTML('beforeend', `<span class="held h${j}">${img(it)}</span>`)); });
    }
    set(x, v) { this.m[x.c][x.f][x.i] = v; this.paint(); const b = this.cell(x); anim(b.firstElementChild, [{ transform: 'scale(.2) rotate(-20deg)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 320 }); if (v === 1) A.tick(x.f * 2 + x.i); else if (v === -1) A.cross(x.i + x.f); else A.click(); }
    tap(x) {
      this.past.push(L.clone(this.m)); const v = { 0: -1, '-1': 1, 1: 0 }[this.m[x.c][x.f][x.i]]; this.set(x, v);
      if (v === 1 && S.auto && !this.o.noAuto) for (let k = 0; k < this.n; k++) { if (k !== x.i && this.m[x.c][x.f][k] === 0) this.m[x.c][x.f][k] = -1; if (k !== x.f && this.m[x.c][k][x.i] === 0) this.m[x.c][k][x.i] = -1; }
      this.paint(); this.o.onChange && this.o.onChange(x, v);
    }
    undo() { if (!this.past.length) return false; this.m = this.past.pop(); this.paint(); A.pop(); this.o.onChange && this.o.onChange(null, 0); return true; }
    doubles(x) { const r = this.m[x.c][x.f], out = []; r.forEach((v, i) => { if (v === 1 && i !== x.i) out.push({ ...x, i }); }); this.m[x.c].forEach((q, f) => { if (q[x.i] === 1 && f !== x.f) out.push({ ...x, f }); }); return out; }
    full() { return this.m.every(g => g.every(r => r.filter(v => v === 1).length === 1)) && this.m.every(g => g[0].every((_, i) => g.filter(r => r[i] === 1).length === 1)); }
    light(cells, cls = 'glow') { this.dim(cls); cells.forEach(x => this.cell(x).classList.add(cls)); }
    dim(cls = 'glow') { $$('.' + cls, this.el).forEach(x => x.classList.remove(cls)); }
    shake(cells) { cells.forEach(x => anim(this.cell(x), [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 300, easing: 'ease' })); }
    cheer() { $$('.rowh .pic > img', this.el).forEach((im, r) => setTimeout(() => { im.src = `img/${this.p.friends[r]}-joy.webp`; anim(im, [{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.08)' }, { transform: 'none' }]); }, r * 180)); A.tune(this.m[0].map(r => 5 + r.indexOf(1) * 2 + 0), .18); }
  }
  /* One "possible answer" drawn as a small picture card. */
  const worldCard = (p, w, c = 0) => `<span class="world">${p.friends.map((f, a) => `<span>${friendImg(f)}${img(p.cats[c][w[c][a]])}</span>`).join('')}</span>`;
  const worldText = (p, w, c = 0) => p.friends.map((f, a) => C.FRIENDS[f].name + ', ' + C.ITEMS[p.cats[c][w[c][a]]]).join('. ');

  /* ---------- star confetti ---------- */
  const cv = $('#confetti'), cx = cv.getContext('2d'); let bits = [], raf = 0;
  const sweep = () => { bits = []; };
  function confetti(n = 90, x = innerWidth / 2, y = innerHeight * .4) {
    if (calm) return; cv.width = innerWidth; cv.height = innerHeight; const col = ['#FFD23F', '#FF6FA8', '#5BC8FF', '#6BE59B', '#FFF3C4', '#B08CFF'];
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 4 + Math.random() * 9; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 4 + Math.random() * 7, a: Math.random() * 6, s: (Math.random() - .5) * .3, c: col[i % 6], l: 90 + Math.random() * 40, star: i % 2 }); }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    cx.clearRect(0, 0, cv.width, cv.height); bits = bits.filter(b => b.l-- > 0 && b.y < cv.height + 20);
    bits.forEach(b => { b.vy += .22; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.a += b.s; cx.save(); cx.globalAlpha = Math.min(1, b.l / 30); cx.translate(b.x, b.y); cx.rotate(b.a); cx.fillStyle = b.c; cx.beginPath(); if (b.star) for (let i = 0; i < 10; i++) { const r = i % 2 ? b.r * .45 : b.r, t = i * .628; cx[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } else cx.arc(0, 0, b.r * .6, 0, 6.3); cx.fill(); cx.restore(); });
    raf = bits.length ? requestAnimationFrame(step) : (cx.clearRect(0, 0, cv.width, cv.height), 0);
  }

  window.UI = { art, $, $$, h, esc, sleep, anim, img, friendImg, icon, S, save, reset, alive, newRun, screen, scene, progress, stars, sayHTML, say, talk, mood, coach, clueHTML, clueCard, readClue, Grid, worldCard, worldText, confetti, sweep, calm, G, stage };
})();
