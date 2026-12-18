/* Sound: Tone.js instruments, a quiet groove, and the speaking coach.
   If Tone.js or speech is missing, every call is a safe no-op and the app still works. */
(function () {
  const KEY = 'lq-audio', PENTA = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6'];
  const S = { music: true, sfx: true, voice: true, vol: .7 };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* first visit */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const db = v => v <= .001 ? -60 : 20 * Math.log10(v);
  let ready = false, starting = null, master, kal, mar, keys, wood, pop, kick, hat, bass, loops = [], last = {};

  function build() {
    const T = window.Tone;
    master = new T.Volume(db(S.vol)).toDestination();
    const rev = new T.Reverb({ decay: 3, wet: .3 }).connect(master);
    const poly = (V, o, v, to = rev) => { const s = new T.PolySynth(V, o).connect(to); s.maxPolyphony = 14; s.volume.value = v; return s; };
    kal = poly(T.FMSynth, { harmonicity: 3.01, modulationIndex: 8, envelope: { attack: .002, decay: .7, sustain: 0, release: .8 }, modulationEnvelope: { attack: .002, decay: .18, sustain: 0, release: .2 } }, -12);
    mar = poly(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: .001, decay: .28, sustain: 0, release: .25 } }, -13);
    keys = poly(T.FMSynth, { harmonicity: 1, modulationIndex: 2.6, envelope: { attack: .03, decay: 1.4, sustain: .25, release: 1.8 }, modulationEnvelope: { attack: .01, decay: .6, sustain: .2, release: .8 } }, -21);
    wood = new T.MembraneSynth({ pitchDecay: .02, octaves: 2, envelope: { attack: .001, decay: .2, sustain: 0, release: .1 } }).connect(master); wood.volume.value = -15;
    pop = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .001, decay: .12, sustain: 0, release: .05 } }).connect(master); pop.volume.value = -17;
    kick = new T.MembraneSynth({ pitchDecay: .05, octaves: 5, envelope: { attack: .001, decay: .35, sustain: 0, release: .2 } }).connect(master); kick.volume.value = -27;
    hat = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: .001, decay: .05, sustain: 0 } }).connect(new T.Filter(7000, 'highpass').connect(master)); hat.volume.value = -41;
    bass = new T.MonoSynth({ oscillator: { type: 'sine' }, envelope: { attack: .03, decay: .4, sustain: .5, release: .7 } }).connect(master); bass.volume.value = -26;
    T.Transport.bpm.value = 78;
    const chords = [['F3', 'A3', 'C4', 'E4'], ['E3', 'G3', 'B3', 'D4'], ['D3', 'F3', 'A3', 'C4'], ['C3', 'E3', 'G3', 'B3']], roots = ['F1', 'E1', 'D1', 'C1']; let bar = 0;
    const seq = (a, f) => new T.Sequence((t, v) => { if (v) f(t, v); }, a, '16n');
    loops = [
      new T.Loop(t => { const i = bar++ % 4; keys.triggerAttackRelease(chords[i], '1m', t, .45); bass.triggerAttackRelease(roots[i], '2n', t, .6); }, '1m'),
      seq([.9, 0, 0, 0, 0, 0, .5, 0, .8, 0, 0, 0, 0, 0, 0, 0], (t, v) => kick.triggerAttackRelease('C1', '8n', t, v)),
      seq([0, 0, .6, 0, 0, 0, .6, .3, 0, 0, .6, 0, 0, 0, .6, 0], (t, v) => hat.triggerAttackRelease('32n', t, v)),
      new T.Loop(t => { if (Math.random() < .55) kal.triggerAttackRelease(PENTA[5 + Math.floor(Math.random() * 5)], '8n', t, .14); }, '2m')
    ];
  }
  function start() {
    if (ready) return Promise.resolve(true);
    if (!window.Tone) return Promise.resolve(false);
    return starting = starting || (async () => { try { await window.Tone.start(); build(); ready = true; if (S.music) groove(true); } catch (e) { console.warn('Sound is off:', e.message); } return ready; })();
  }
  function groove(on) { if (!ready) return; const t = window.Tone.Transport; if (on) { loops.forEach(l => l.start(0)); if (t.state !== 'started') t.start('+0.05'); } else { loops.forEach(l => l.stop()); t.pause(); } }
  const can = () => ready && S.sfx, now = () => window.Tone.now();
  const mono = (k, gap = .03) => { const t = Math.max(now(), (last[k] || 0) + gap); last[k] = t; return t; }; // one-voice synths need rising start times
  const P = i => PENTA[Math.max(0, Math.min(PENTA.length - 1, i))];

  /* ---------- speech ---------- */
  let voice = null, speakId = 0;
  function pick() {
    const all = window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : [];
    voice = ['Google UK English Female', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Neerja', 'Samantha', 'Google US English', 'Microsoft Zira', 'Karen'].map(n => all.find(v => v.name.includes(n))).find(Boolean) || all[0] || null;
  }
  if (window.speechSynthesis) { pick(); speechSynthesis.onvoiceschanged = pick; }
  function hush() { speakId++; if (window.speechSynthesis) speechSynthesis.cancel(); if (ready) master.volume.rampTo(db(S.vol), .3); }
  function speak(text, o = {}) {
    hush(); const id = speakId, done = () => { if (id !== speakId) return; speakId++; if (ready) master.volume.rampTo(db(S.vol), .4); o.end && o.end(); };
    const slow = 600 + text.length * 55;
    if (!S.voice || !window.speechSynthesis || !voice) { setTimeout(done, Math.min(slow, 1800)); return; }
    const u = new SpeechSynthesisUtterance(text.replace(/–/g, ', ')); u.voice = voice; u.lang = voice.lang; u.rate = o.rate || .92; u.pitch = 1.12;
    u.onboundary = e => { if (id === speakId && o.word) o.word(e.charIndex); }; u.onend = u.onerror = done;
    if (ready) master.volume.rampTo(db(S.vol) - 8, .2);
    speechSynthesis.speak(u); setTimeout(done, slow * 2.2 + 2500); // some browsers never send "end"
  }

  window.Sound = {
    state: S, start, speak, hush,
    set(k, v) { S[k] = v; save(); if (k === 'music') groove(v); if (k === 'vol' && ready) master.volume.rampTo(db(v), .1); if (k === 'voice' && !v) hush(); },
    note(i, vel = .8) { if (can()) kal.triggerAttackRelease(P(i), '8n', now(), vel); },
    tap(i = 3) { if (can()) mar.triggerAttackRelease(P(5 + i % 6), '32n', now(), .5); },
    click() { if (can()) mar.triggerAttackRelease('G5', '64n', now(), .35); },
    /* a cross is a short wooden pluck; a tick is a ringing third. Column sets the pitch, so a grid can be heard. */
    cross(i = 0) { if (can()) mar.triggerAttackRelease(P(i + 1), '64n', now(), .55); },
    tick(i = 0) { if (!can()) return; const t = now(); kal.triggerAttackRelease(P(i + 5), '8n', t, .8); kal.triggerAttackRelease(P(i + 7), '8n', t + .07, .7); },
    pop() { if (!can()) return; const t = mono('pop', .1); pop.triggerAttackRelease('C6', .08, t); pop.frequency.setValueAtTime(480, t); pop.frequency.exponentialRampToValueAtTime(1400, t + .08); },
    oops() { if (!can()) return; const t = mono('wood', .15); wood.triggerAttackRelease('G2', '16n', t, .55); wood.triggerAttackRelease('D2', '16n', t + .12, .4); last.wood = t + .12; },
    good(streak = 1) { if (!can()) return; const t = now(), b = 4 + Math.min(streak, 6); [0, 1, 2].forEach(k => kal.triggerAttackRelease(P(b + k), '16n', t + k * .09, .8)); keys.triggerAttackRelease(['C4', 'E4', 'G4'], '4n', t, .35); },
    tune(list, gap = .2) { if (!can()) return; const t = now(); list.forEach((n, i) => kal.triggerAttackRelease(P(n), '8n', t + i * gap, .85)); },
    win() { if (!can()) return; const t = now(); keys.triggerAttackRelease(['C4', 'E4', 'G4', 'B4', 'D5'], '2n', t, .6); [5, 7, 8, 10, 12, 13].forEach((n, j) => kal.triggerAttackRelease(P(n), '16n', t + j * .08, .8)); },
    whoosh() { if (!can()) return; const t = now(); [12, 10, 8, 6, 4].forEach((n, j) => mar.triggerAttackRelease(P(n), '64n', t + j * .04, .3)); }
  };
})();
