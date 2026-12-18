/* Story, friends, items, clue wording and every authored question. No DOM: also runs in Node for tests. */
(function (root) {
  const L = typeof module !== 'undefined' ? require('./logic.js') : root.Logic;

  const FRIENDS = {
    pip: { name: 'Pip', kind: 'penguin', color: '#3E7BFA' }, momo: { name: 'Momo', kind: 'fox', color: '#FF8A3D' },
    tuff: { name: 'Tuff', kind: 'turtle', color: '#35B56A' }, lulu: { name: 'Lulu', kind: 'bunny', color: '#F06BA8' }
  };
  const ITEMS = {
    party: 'party hat', beanie: 'beanie', crown: 'crown', sunhat: 'sun hat',
    ball: 'ball', kite: 'kite', drum: 'drum', boat: 'boat',
    apple: 'apple', carrot: 'carrot', cupcake: 'cupcake', icecream: 'ice cream',
    car: 'car', rocket: 'rocket', sub: 'submarine', balloon: 'balloon',
    bell: 'bell', trumpet: 'trumpet', piano: 'piano', guitar: 'guitar',
    hred: 'red house', hblue: 'blue house', hyellow: 'yellow house', hgreen: 'green house',
    bun1: '1 bun', bun2: '2 buns', bun3: '3 buns', bun4: '4 buns'
  };
  const PROPS = { rocket: ['flies'], balloon: ['flies'], apple: ['grows'], carrot: ['grows'], bun2: ['even'], bun4: ['even'] };
  const has = { yes: 'has the', no: 'does not have the' };
  const SETS = {
    hats: { id: 'hats', title: 'Hats', items: ['party', 'beanie', 'crown', 'sunhat'], yes: 'wears the', no: 'does not wear the', ask: 'Who wears which hat?' },
    toys: { id: 'toys', title: 'Toys', items: ['ball', 'kite', 'drum', 'boat'], ...has, ask: 'Who has which toy?' },
    snacks: { id: 'snacks', title: 'Snacks', items: ['apple', 'carrot', 'cupcake', 'icecream'], ...has, ask: 'Who has which snack?', props: ['grows'] },
    rides: { id: 'rides', title: 'Rides', items: ['car', 'rocket', 'sub', 'balloon'], ...has, ask: 'Who has which ride?', props: ['flies'] },
    music: { id: 'music', title: 'Music', items: ['bell', 'trumpet', 'piano', 'guitar'], ...has, ask: 'Who has which instrument?' },
    houses: { id: 'houses', title: 'Homes', items: ['hred', 'hblue', 'hyellow', 'hgreen'], yes: 'lives in the', no: 'does not live in the', ask: 'Who lives in which house?', ordered: true, kinds: ['left', 'next', 'end'] },
    buns: { id: 'buns', title: 'Buns', items: ['bun1', 'bun2', 'bun3', 'bun4'], yes: 'has', no: 'does not have', ask: 'Who has how many buns?', ordered: true, kinds: ['more', 'plus'] }
  };
  const setOf = item => Object.values(SETS).find(s => s.items.includes(item));
  const PROP_TEXT = { flies: ['\'s ride can fly.', '\'s ride cannot fly.'], grows: ['\'s snack grows in a garden.', '\'s snack does not grow in a garden.'], even: ['has an even number of buns.', 'does not have an even number of buns.'] };

  /* A clue as parts: plain strings and {pic,text} tokens. */
  const F = f => ({ pic: f, text: FRIENDS[f].name }), I = i => ({ pic: i, text: ITEMS[i] });
  function clueParts(k) {
    const s = k.i ? setOf(k.i) : k.a ? setOf(k.a[0]) : null;
    switch (k.t) {
      case 'is': return [F(k.f), s.yes, I(k.i), '.'];
      case 'not': return [F(k.f), s.no, I(k.i), '.'];
      case 'or': return [F(k.f), s.yes, I(k.a[0]), s.id === 'buns' ? 'or' : 'or the', I(k.a[1]), '.'];
      case 'prop': return [F(k.f), PROP_TEXT[k.p][0]];
      case 'nprop': return [F(k.f), PROP_TEXT[k.p][1]];
      case 'more': return [F(k.f), 'has more buns than', F(k.g), '.'];
      case 'plus': return [F(k.f), 'has ' + k.n + ' more ' + (k.n === 1 ? 'bun' : 'buns') + ' than', F(k.g), '.'];
      case 'left': return [F(k.f), 'lives somewhere to the left of', F(k.g), '.'];
      case 'next': return [F(k.f), 'lives next door to', F(k.g), '.'];
      case 'end': return [F(k.f), 'lives in an end house.'];
      case 'nend': return [F(k.f), 'does not live in an end house.'];
      case 'link': return ['The friend with the', I(k.i), setOf(k.j).yes, I(k.j), '.'];
      case 'nlink': return ['The friend with the', I(k.i), setOf(k.j).no, I(k.j), '.'];
    }
  }
  const join = parts => parts.map(x => x.text || x).join(' ').replace(/ ([.'])/g, '$1');
  const clueText = k => join(clueParts(k));

  const pair = (p, x) => FRIENDS[p.friends[x.f]].name + ' – ' + ITEMS[p.cats[x.c][x.i]];
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const fact = (p, c, f, i, yes = true) => { const it = p.cats[c][i], s = setOf(it); return `${FRIENDS[p.friends[f]].name} ${yes ? s.yes : s.no} ${ITEMS[it]}`; };
  /* Explain one solver step in child language. */
  function stepText(p, s) {
    if (s.why === 'each') return `${fact(p, s.c, s.f, s.i)}. One each! So cross out ${list(s.cells.map(x => pair(p, x)))}.`;
    if (s.why === 'leftRow') return `Only one box is left for ${FRIENDS[p.friends[s.f]].name}. So ${fact(p, s.c, s.f, s.i)}.`;
    if (s.why === 'leftCol') return `Only one friend is left for the ${ITEMS[p.cats[s.c][s.i]]}. So ${fact(p, s.c, s.f, s.i)}.`;
    const no = s.cells.filter(x => x.v < 0), yes = s.cells.filter(x => x.v > 0), out = [];
    if (no.length) out.push('cross out ' + list(no.map(x => pair(p, x))));
    if (yes.length) out.push('tick ' + list(yes.map(x => pair(p, x))));
    return `Clue ${s.clue + 1} says: ${clueText(p.clues[s.clue])} So ${out.join(', then ')}.`;
  }

  /* ---------- question builders ---------- */
  const is = (f, i) => ({ t: 'is', f, i }), not = (f, i) => ({ t: 'not', f, i }), or = (f, a, b) => ({ t: 'or', f, a: [a, b] });
  const two = (t, f, g, x = {}) => ({ t, f, g, ...x }), end = (f, c) => ({ t: 'end', f, c }), nend = (f, c) => ({ t: 'nend', f, c });
  const prop = (f, p) => ({ t: 'prop', f, p }), nprop = (f, p) => ({ t: 'nprop', f, p }), link = (i, j) => ({ t: 'link', i, j }), nlink = (i, j) => ({ t: 'nlink', i, j });
  const P = (friends, items, clues) => ({ friends: friends.split(' '), cats: items.split('|').map(x => x.trim().split(' ')), clues });
  const M = (...rows) => rows.map(cat => cat.split('/').map(r => [...r].map(c => ({ x: -1, v: 1, '.': 0 }[c]))));
  const grid = (id, skill, p, say) => ({ id, type: 'grid', skill, p, say });

  const EASY = [
    grid('e1', 'One Each', P('pip momo tuff', 'ball kite drum', [is('momo', 'kite'), not('pip', 'drum')])),
    { id: 'e2', type: 'blow', skill: 'Clue words', p: P('pip lulu tuff', 'apple cupcake icecream', [not('lulu', 'apple'), is('pip', 'icecream')]) },
    { id: 'e3', type: 'judge', skill: 'Sure or maybe', p: P('pip momo lulu', 'party beanie crown', [not('pip', 'crown')]), marks: M('..x/.../...'), cell: [0, 0, 0] },
    grid('e4', 'One Left', P('momo tuff lulu', 'car rocket sub', [not('momo', 'sub'), not('tuff', 'rocket'), not('momo', 'rocket')])),
    { id: 'e5', type: 'bug', skill: 'Find the slip', p: P('pip momo lulu', 'ball boat drum', [is('lulu', 'boat'), not('pip', 'ball')]), marks: M('v../.x./xv.') },
    grid('e6', 'One Left', P('pip tuff lulu', 'bell trumpet piano', [not('tuff', 'bell'), not('lulu', 'bell'), not('tuff', 'piano')])),
    { id: 'e7', type: 'judge', skill: 'Sure or maybe', p: P('pip tuff momo', 'apple carrot cupcake', [not('pip', 'apple'), not('pip', 'carrot')]), marks: M('xx./.../...'), cell: [0, 0, 2] },
    { id: 'e8', type: 'pick', skill: 'Choose a clue', p: P('pip momo tuff', 'ball kite drum', [not('pip', 'ball')]), options: [not('momo', 'kite'), is('tuff', 'drum'), not('tuff', 'kite')] },
    grid('e9', 'Mixed clues', P('momo tuff lulu', 'party crown sunhat', [not('lulu', 'party'), is('momo', 'crown')]))
  ];
  const MEDIUM = [
    grid('m1', 'Clues about a group', P('pip momo lulu', 'car rocket balloon', [not('momo', 'rocket'), nprop('pip', 'flies')])),
    grid('m2', 'Either-or clues', P('pip momo tuff', 'apple carrot icecream', [not('tuff', 'carrot'), or('pip', 'apple', 'icecream'), not('pip', 'apple')])),
    { id: 'm3', type: 'judge', skill: 'Sure or maybe', p: P('lulu momo tuff', 'bell trumpet guitar', [or('lulu', 'bell', 'guitar'), not('momo', 'trumpet')]), marks: M('.x./.x./...'), cell: [0, 2, 1] },
    grid('m4', 'More and fewer', P('pip momo tuff', 'bun1 bun2 bun3', [two('more', 'tuff', 'pip'), two('more', 'momo', 'tuff')])),
    { id: 'm5', type: 'pick', skill: 'Choose a clue', p: P('pip lulu tuff', 'car sub rocket', [not('lulu', 'car'), not('tuff', 'sub')]), options: [not('lulu', 'rocket'), not('pip', 'sub'), is('lulu', 'sub'), is('pip', 'sub')] },
    grid('m6', 'Four friends', P('pip momo tuff lulu', 'party beanie crown sunhat', [not('pip', 'party'), is('lulu', 'crown'), not('momo', 'party'), not('pip', 'beanie')])),
    { id: 'm7', type: 'bug', skill: 'Find the slip', p: P('pip momo tuff', 'hred hblue hyellow', [two('left', 'pip', 'momo'), two('left', 'momo', 'tuff')]), marks: M('v.x/..v/x..') },
    grid('m8', 'Where things are', P('tuff momo lulu', 'hred hblue hyellow', [nend('lulu'), two('left', 'tuff', 'momo')])),
    { id: 'm9', type: 'blow', skill: 'Either-or clues', p: P('momo lulu pip', 'ball boat kite', [or('momo', 'ball', 'kite'), not('lulu', 'boat'), not('lulu', 'kite')]) },
    grid('m10', 'Four friends', P('pip momo tuff lulu', 'bell trumpet piano guitar', [not('pip', 'bell'), not('lulu', 'trumpet'), is('tuff', 'piano'), not('pip', 'trumpet')]))
  ];
  const HARD = [
    grid('h1', 'Clues about a group', P('pip momo tuff lulu', 'car rocket sub balloon', [prop('momo', 'flies'), not('lulu', 'car'), prop('pip', 'flies'), not('pip', 'rocket')])),
    grid('h2', 'Where things are', P('momo lulu pip tuff', 'hred hblue hyellow hgreen', [two('next', 'tuff', 'pip'), two('left', 'lulu', 'momo'), end('tuff'), two('left', 'tuff', 'momo')])),
    { id: 'h3', type: 'judge', skill: 'Sure or maybe', p: P('pip momo tuff lulu', 'bun1 bun2 bun3 bun4', [two('more', 'pip', 'momo'), two('more', 'momo', 'tuff')]), marks: M('x.../..../..../....'), cell: [0, 0, 3] },
    grid('h4', 'More and fewer', P('pip momo tuff lulu', 'bun1 bun2 bun3 bun4', [two('more', 'tuff', 'momo'), two('plus', 'momo', 'pip', { n: 2 })])),
    { id: 'h5', type: 'pick', skill: 'Choose a clue', p: P('pip momo tuff lulu', 'apple carrot cupcake icecream', [prop('pip', 'grows'), prop('momo', 'grows'), not('pip', 'carrot')]), options: [not('momo', 'apple'), not('tuff', 'apple'), not('lulu', 'cupcake'), nprop('tuff', 'grows')] },
    grid('h6', 'Two grids', P('pip momo tuff', 'ball kite drum | hred hblue hyellow', [link('kite', 'hblue'), not('tuff', 'drum'), is('pip', 'kite'), link('ball', 'hyellow')]), 'Two grids now! Work out each friend\'s toy and each friend\'s home.'),
    { id: 'h7', type: 'bug', skill: 'Find the slip', p: P('pip momo tuff lulu', 'bun1 bun2 bun3 bun4', [two('plus', 'lulu', 'tuff', { n: 3 }), two('more', 'pip', 'momo')]), marks: M('x..x/.v../v.../x.v.') },
    grid('h8', 'Either-or clues', P('lulu momo pip tuff', 'apple carrot cupcake icecream', [not('pip', 'cupcake'), or('lulu', 'apple', 'carrot'), prop('momo', 'grows'), not('lulu', 'apple')])),
    { id: 'h9', type: 'judge', skill: 'Sure or maybe', p: P('tuff lulu pip momo', 'hred hblue hyellow hgreen', [two('next', 'tuff', 'lulu'), end('tuff')]), marks: M('.xx./..../..../....'), cell: [0, 1, 0] },
    grid('h10', 'Two grids', P('lulu tuff momo', 'car rocket sub | party crown beanie', [link('car', 'crown'), not('lulu', 'car'), not('momo', 'crown'), not('momo', 'rocket'), link('rocket', 'beanie')]), 'Work out each friend\'s ride and each friend\'s hat.')
  ];
  const BOSS = [
    grid('b1', 'More and fewer', P('pip momo tuff lulu', 'bun1 bun2 bun3 bun4', [two('more', 'lulu', 'pip'), prop('pip', 'even'), two('more', 'tuff', 'lulu')])),
    { id: 'b2', type: 'bug', skill: 'Find the slip', p: P('momo pip lulu tuff', 'hred hblue hyellow hgreen', [end('lulu'), two('left', 'momo', 'lulu'), two('next', 'momo', 'lulu'), two('left', 'tuff', 'pip')]), marks: M('..vx/.v../...v/x...') },
    { id: 'b3', type: 'pick', skill: 'Choose a clue', p: P('pip momo tuff lulu', 'hred hblue hyellow hgreen', [two('left', 'pip', 'momo'), two('left', 'momo', 'tuff')]), options: [end('tuff'), end('lulu'), two('left', 'tuff', 'lulu'), two('left', 'pip', 'lulu')] },
    grid('b4', 'Two grids', P('pip lulu tuff', 'cupcake apple carrot | hred hblue hyellow', [nlink('cupcake', 'hyellow'), link('carrot', 'hblue'), end('pip', 1), end('lulu', 1), two('left', 'lulu', 'pip', { c: 1 })]), 'The last mix-up! Work out each friend\'s snack and each friend\'s home.')
  ];
  const LEVELS = {
    easy: { id: 'easy', name: 'Cosy Cove', tag: 'Easy', qs: EASY }, medium: { id: 'medium', name: 'Windy Pier', tag: 'Medium', qs: MEDIUM },
    hard: { id: 'hard', name: 'Lighthouse Hill', tag: 'Hard', qs: HARD }, boss: { id: 'boss', name: 'Into the Fog', tag: 'Boss', qs: BOSS }
  };
  /* Guided lesson puzzles */
  const LESSON = {
    iDo: P('pip momo tuff', 'apple cupcake icecream', [not('pip', 'apple'), not('pip', 'icecream'), not('momo', 'apple')]),
    weDo: P('lulu tuff momo', 'ball boat kite', [not('tuff', 'boat'), is('lulu', 'kite')]),
    youDo: P('pip lulu momo', 'bell guitar piano', [not('momo', 'bell'), not('pip', 'bell'), not('pip', 'piano')]),
    wind: P('pip momo tuff', 'ball kite drum', [not('pip', 'kite'), not('momo', 'kite'), not('pip', 'drum')]),
    clueTry: P('pip momo lulu', 'ball kite boat', [not('pip', 'ball'), is('momo', 'boat')])
  };
  const ALL = Object.keys(FRIENDS), S = SETS;
  const SPECS = {
    easy: { n: 3, sets: [S.hats, S.toys, S.snacks, S.rides, S.music], friends: ALL, direct: true, min: 2, max: 4, maxIs: 1 },
    medium: { n: 3, sets: [S.snacks, S.rides, S.houses, S.buns, S.hats], friends: ALL, direct: true, or: true, props: true, order: true, min: 2, max: 4, maxIs: 1 },
    hard: { n: 4, sets: [S.rides, S.snacks, S.houses, S.buns, S.music], friends: ALL, direct: true, or: true, props: true, order: true, min: 3, max: 5, maxIs: 1 }
  };
  const makePuzzle = (level, seed) => L.generate(SPECS[level] || SPECS.hard, PROPS, seed);

  /* Worked solution for any question: {answer, steps[]} — used by "Show me" and by the teacher view. */
  function solution(q) {
    const p = q.p;
    if (q.type === 'grid') { const s = L.solve(p, PROPS), w = L.solutions(p, PROPS)[0]; return { answer: p.friends.map((f, a) => FRIENDS[f].name + ': ' + p.cats.map((c, ci) => ITEMS[c[w[ci][a]]]).join(' + ')).join(' · '), steps: s.steps.map(x => stepText(p, x)) }; }
    if (q.type === 'blow') {
      const steps = p.clues.map((k, n) => { const a = L.solutions(p, PROPS, p.clues.slice(0, n)).length, b = L.solutions(p, PROPS, p.clues.slice(0, n + 1)).length; return `${clueText(k)} That blows away ${a - b} ${a - b === 1 ? 'picture' : 'pictures'}. ${b} left.`; });
      const w = L.solutions(p, PROPS)[0]; return { answer: p.friends.map((f, a) => FRIENDS[f].name + ': ' + ITEMS[p.cats[0][w[0][a]]]).join(' · '), steps };
    }
    if (q.type === 'judge') {
      const [c, f, i] = q.cell, j = L.judge(p, PROPS, { c, f, i }, q.marks), N = FRIENDS[p.friends[f]].name, it = ITEMS[p.cats[c][i]];
      const pic = w => p.friends.map((x, a) => FRIENDS[x].name + ' – ' + ITEMS[p.cats[c][w[c][a]]]).join(', ');
      if (j.v === 0) return { answer: 'Can\'t tell yet', steps: [`It could be yes: ${pic(j.yes)}.`, `It could be no: ${pic(j.no)}.`, 'Both pictures fit the clues. So we can\'t tell yet.'] };
      const s = L.solve(p, PROPS, q.marks), upto = s.steps.findIndex(x => x.cells.some(y => y.c === c && y.f === f && y.i === i));
      const steps = upto >= 0 ? s.steps.slice(0, upto + 1).map(x => stepText(p, x)) : [`Try it the other way: every picture that fits the clues says ${j.v > 0 ? 'yes' : 'no'} here.`];
      return { answer: j.v > 0 ? `Yes, for sure: ${N} – ${it}` : `No, for sure: not ${N} – ${it}`, steps };
    }
    if (q.type === 'bug') {
      const b = L.mistakes(p, PROPS, q.marks)[0], s = L.solve(p, PROPS), w = L.solutions(p, PROPS)[0];
      return { answer: `The slip is ${pair(p, b)}. It should be a ${b.v > 0 ? 'cross' : 'tick'}.`, cell: b, steps: [...s.steps.map(x => stepText(p, x)), `So the real answer is ${p.friends.map((f, a) => FRIENDS[f].name + ' – ' + ITEMS[p.cats[0][w[0][a]]]).join(', ')}.`] };
    }
    if (q.type === 'pick') {
      const counts = q.options.map(o => L.solutions(p, PROPS, [...p.clues, o]).length), k = counts.indexOf(1);
      return { answer: clueText(q.options[k]), index: k, counts, steps: [`The first clues leave ${L.solutions(p, PROPS).length} ways.`, ...q.options.map((o, i) => `Add "${clueText(o)}" and ${counts[i]} ${counts[i] === 1 ? 'way is' : 'ways are'} left.`), 'One way left means you know for sure.'] };
    }
  }

  const WORDS = [
    { w: 'clue', say: 'A clue helps you find the answer.', tip: 'The letters u and e team up to say oo.' },
    { w: 'not', say: 'Not means no. Pip does not have the kite.', tip: 'Three quick sounds: n, o, t.' },
    { w: 'each', say: 'One each means everyone gets one.', tip: 'The letters e and a team up to say ee.' },
    { w: 'left', say: 'One is left. That means one still stays.', tip: 'Listen for f and t close together at the end.' },
    { w: 'sure', say: 'I am sure. It must be true.', tip: 'Tricky word: the s says sh.' },
    { w: 'maybe', say: 'Maybe means it could be yes or no.', tip: 'Two small words: may and be.' },
    { w: 'grid', say: 'A grid has rows and columns.', tip: 'Blend g and r together: gr.' },
    { w: 'cross', say: 'A cross means no.', tip: 'Double s at the end says one long s.' }
  ];

  const C = { FRIENDS, ITEMS, PROPS, SETS, LEVELS, LESSON, WORDS, SPECS, setOf, clueParts, clueText, stepText, solution, makePuzzle, pair, fact, list };
  if (typeof module !== 'undefined') module.exports = C; else root.Content = C;
})(typeof window !== 'undefined' ? window : globalThis);
