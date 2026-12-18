/* Builds every character, prop and backdrop as soft toy-like 3D models and saves them as small WebP files.
   The app itself only loads those pictures, so it stays fast on tablets and phones. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;

/* ---------- materials & primitives ---------- */
const skin = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .5, clearcoat: .22, clearcoatRoughness: .5, sheen: .3, sheenRoughness: .5, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .35), envMapIntensity: .5, ...o });
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .8, ...o });
const metal = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, metalness: .3, roughness: .22, clearcoat: 1, envMapIntensity: 1, ...o });
const glow = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .6 });
const flat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const M = (g, m, p = [0, 0, 0], s = 1, r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
const sph = (r, m, p, s, rot) => M(new THREE.SphereGeometry(r, 64, 48), m, p, s, rot);
const cyl = (a, b, h, m, p, s, rot) => M(new THREE.CylinderGeometry(a, b, h, 64), m, p, s, rot);
const cone = (r, h, m, p, s, rot) => M(new THREE.ConeGeometry(r, h, 64), m, p, s, rot);
const cap = (r, l, m, p, rot, s) => M(new THREE.CapsuleGeometry(r, l, 16, 32), m, p, s, rot);
const tor = (a, b, m, p, rot, arc = PI * 2, s) => M(new THREE.TorusGeometry(a, b, 24, 72, arc), m, p, s, rot);
const box = (w, h, d, m, p, rot, r = .08) => M(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, p, 1, rot);
const lathe = (pts, m, p, s, rot) => M(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(a => new THREE.Vector2(...a))).getPoints(60), 72), m, p, s, rot);
const tube = (pts, r, m) => M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), 60, r, 20), m);
const ext = (shape, d, m, p, s, rot, bevel = .04) => M(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 40 }), m, p, s, rot);
const grp = (...k) => { const g = new THREE.Group(); g.add(...k.flat(2).filter(Boolean)); return g; };
const at = (g, p, r = [0, 0, 0], s = 1) => { g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); return g; };
const poly = (...pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? (p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p)) : s.moveTo(...p)); s.closePath(); return s; };

/* ---------- faces ---------- */
function eye(x, y, z, r, iris, mood, lidC, side, yaw) {
  const g = new THREE.Group();
  if (mood === 'joy') { g.add(tor(r * .72, r * .17, gloss('#2a1a3a'), [0, -r * .25, r * .62], [0, 0, .12], PI - .24)); return at(g, [x, y, z], [0, yaw, 0]); }
  g.add(sph(r, gloss('#ffffff', { envMapIntensity: .45, emissive: '#ffffff', emissiveIntensity: .12 }), [0, 0, 0], [1, 1.14, .72]));
  const lx = mood === 'think' ? r * .22 : -side * r * .1, ly = mood === 'think' ? r * .3 : mood === 'no' ? -r * .12 : 0;
  g.add(sph(r * .64, gloss(iris), [lx, ly, r * .5], [1, 1.08, .42]));
  g.add(sph(r * .41, gloss('#140d1f'), [lx, ly, r * .67], [1, 1.1, .35]));
  g.add(sph(r * .17, flat('#ffffff'), [lx + r * .2, ly + r * .26, r * .8], [1, 1, .4]), sph(r * .08, flat('#ffffff'), [lx - r * .2, ly - r * .2, r * .8], [1, 1, .4]));
  if (['no', 'grumpy', 'sad', 'think'].includes(mood)) {
    const tilt = mood === 'grumpy' ? -side * .42 : mood === 'think' ? 0 : side * .34, drop = mood === 'grumpy' ? .34 : .5;
    g.add(M(new THREE.SphereGeometry(r * 1.07, 48, 24, 0, PI * 2, 0, PI * .36), skin(lidC), [0, (.12 - drop) * r * .2, 0], [1, 1.14, .84], [.28, 0, tilt]));
  }
  return at(g, [x, y, z], [0, yaw, 0]);
}
function mouth(mood, w = .5) {
  const dark = new THREE.MeshStandardMaterial({ color: '#5a1230', roughness: .8 }), ink = gloss('#3a1030'), g = new THREE.Group();
  const line = c => g.add(M(new THREE.TubeGeometry(c, 30, .033, 12), ink));
  const dee = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(0, -h * .18, w, 0); s.bezierCurveTo(w * .95, -h * .9, w * .4, -h, 0, -h); s.bezierCurveTo(-w * .4, -h, -w * .95, -h * .9, -w, 0); return s; };
  if (mood === 'closed') { line(new THREE.QuadraticBezierCurve3(V(-w * .5, 0, 0), V(0, -w * .42, .03), V(w * .5, 0, 0))); return g; }
  if (['no', 'sad', 'grumpy'].includes(mood)) { line(new THREE.QuadraticBezierCurve3(V(-w * .34, -.1, 0), V(0, .07, .03), V(w * .34, -.1, 0))); return g; }
  if (mood === 'think') { line(new THREE.CubicBezierCurve3(V(-w * .3, -.06, 0), V(-w * .1, .04, .02), V(w * .1, -.12, .02), V(w * .32, 0, 0))); return g; }
  const k = mood === 'joy' ? [w * .58, w * .78] : mood === 'talk' ? [w * .36, w * .52] : [w * .46, w * .46];
  g.add(ext(dee(...k), .01, dark, [0, 0, 0], 1, [0, 0, 0], .018));
  g.add(M(new THREE.SphereGeometry(k[0] * .62, 40, 20, 0, PI * 2, 0, PI / 2), skin('#ff7d93'), [0, -k[1] * .97, .03], [1, k[1] / k[0] * .72, .14]));
  return g;
}
const brow = (x, y, z, rot, c, w = .2) => cap(.04, w, skin(c), [x, y, z], [0, 0, PI / 2 + rot]);
const cheek = (x, y, z, c, yaw) => { const m = M(new THREE.SphereGeometry(.15, 32, 24), new THREE.MeshStandardMaterial({ color: c, roughness: .9, transparent: true, opacity: .5 }), [x, y, z], [1.1, .75, .2], [0, yaw, 0]); m.castShadow = false; return m; };
function face(o) {
  const s = [-1, 1], b = { joy: .16, no: .03, sad: .05, grumpy: -.02, think: .1 }[o.mood] ?? .08, t = { grumpy: -.42, no: .34, sad: .4, think: .1 }[o.mood] ?? .12;
  return grp(s.map(k => eye(k * o.gap, o.y, o.z, o.r, o.iris, o.mood, o.lid, k, k * .22)),
    o.brow && s.map(k => brow(k * o.gap * 1.04, o.y + o.r * 1.34 + b + (o.mood === 'think' && k > 0 ? .12 : 0), o.z + .12, -k * t, o.brow)),
    o.cheek && s.map(k => cheek(k * (o.gap + .3), o.mouthY + .12, o.mouthZ - .16, o.cheek, k * .6)),
    o.mouth !== false && at(mouth(o.mood, o.mw || .5), [0, o.mouthY, o.mouthZ], [o.mt || .12, 0, 0]));
}
const armPose = m => m === 'joy' ? 2.45 : m === 'no' ? .25 : .55;
const arm = (k, x, y, c, a, len = .42, r = .13, tip) => at(grp(cap(r, len, skin(c), [0, -len / 2 - .03, 0]), tip && sph(r * 1.18, skin(tip), [0, -len - .06, 0])), [k * x, y, .12], [-.25, 0, k * a]);
const S2 = [-1, 1];
const flower = (petal, mid, p, r, n = .13) => at(grp([0, 1, 2, 3, 4].map(i => sph(.1, skin(petal), [Math.cos(i * 1.257) * n, Math.sin(i * 1.257) * n, 0], [1, 1, .5])), sph(.08, gloss(mid), [0, 0, .05])), p, r);

/* ---------- cast ---------- */
const CAST = {
  pip(m) {
    const c = '#3567d6', w = '#fdf6ea', o = '#ffa02e';
    const beak = m === 'joy' ? grp(cone(.17, .34, gloss(o), [0, .05, .1], [1.25, 1, .62], [1.32, 0, 0]), cone(.13, .24, gloss('#f07f1c'), [0, -.13, .05], [1.2, 1, .5], [1.85, 0, 0]), sph(.1, skin('#ff7d93'), [0, -.04, .08], [1, .5, .9])) : cone(.17, .34, gloss(o), [0, 0, .1], [1.25, 1, .75], [1.5, 0, 0]);
    return grp(sph(.82, skin(c), [0, .52, 0], [1, 1.02, .92]), sph(.66, skin(w), [0, .45, .27], [.95, 1.02, .82]), sph(.9, skin(c), [0, 1.6, 0], [1.04, .96, .96]),
      S2.map(k => sph(.46, skin(w), [k * .33, 1.6, .5], [1, 1.16, .84])), sph(.42, skin(w), [0, 1.36, .53], [1.35, .8, .82]),
      face({ mood: m, y: 1.7, z: .74, gap: .32, r: .25, iris: '#2f7fe0', lid: c, brow: '#24459a', mouth: false, mouthY: 1.36, mouthZ: .9, cheek: '#ff8f9e' }), at(grp(beak), [0, 1.42, .93]),
      S2.map(k => at(grp(sph(.3, skin(c), [0, -.3, 0], [.42, 1.25, .8])), [k * .76, .95, .05], [0, 0, k * armPose(m)])), S2.map(k => sph(.24, gloss(o), [k * .34, -.28, .3], [1.05, .5, 1.45])),
      [[-.14, 2.45, .5], [0, 2.52, 0], [.14, 2.44, -.5]].map(a => cap(.06, .2, skin(c), [a[0], a[1], 0], [0, 0, a[2]])),
      tor(.62, .15, skin('#ff5d5d'), [0, 1.02, .04], [PI / 2, 0, 0], PI * 2, [1.05, 1, .8]), cap(.13, .28, skin('#ff5d5d'), [.36, .78, .68], [-.2, 0, .18]));
  },
  momo(m) {
    const c = '#ff8126', w = '#fff3e2', d = '#5b3327', t = '#2fb6c9';
    return grp(sph(.68, skin(c), [0, .45, 0], [1, 1.12, .9]), sph(.5, skin(w), [0, .48, .27], [.9, 1.08, .8]), sph(.92, skin(c), [0, 1.6, 0], [1.1, .93, .95]),
      S2.map(k => sph(.5, skin(w), [k * .4, 1.36, .42], [1.05, .72, .86])), sph(.3, skin(w), [0, 1.38, .86], [1.05, .72, .8]), sph(.115, gloss('#2b1620'), [0, 1.54, 1.08], [1.3, .85, .8]),
      S2.map(k => at(grp(cone(.36, .76, skin(c), [0, .2, 0], [1, 1, .5]), cone(.24, .52, skin('#ffd2b0'), [0, .15, .11], [1, 1, .4]), sph(.1, skin(d), [0, .54, 0], [1, 1.2, .7])), [k * .6, 2.26, 0], [0, 0, -k * .3])),
      face({ mood: m, y: 1.75, z: .72, gap: .37, r: .235, iris: '#3c9b55', lid: c, brow: d, mouthY: 1.3, mouthZ: 1.06, mw: .42, mt: .3, cheek: '#ff6f5e' }),
      S2.map(k => arm(k, .56, .88, c, armPose(m), .4, .13, d)), S2.map(k => sph(.22, skin(d), [k * .3, -.24, .22], [1, .62, 1.35])),
      at(grp(sph(.36, skin(c), [0, 0, 0], [.85, 1.5, .8]), sph(.25, skin(w), [.05, .46, 0], [.9, 1.2, .8])), [.9, .62, -.35], [0, 0, -.5]),
      box(.22, .2, .16, skin(t), [0, .96, .62], [-.2, 0, 0], .08), S2.map(k => cone(.17, .3, skin(t), [k * .2, .96, .62], [1, 1, .5], [0, 0, k * PI / 2])));
  },
  tuff(m) {
    const c = '#63c65a', b = '#f6e3a3', s = '#2c8a68', g = '#e8453c';
    return grp(sph(.92, skin(s), [0, .55, -.2], [1.02, 1.02, .8]), tor(.78, .13, skin('#f0c765'), [0, .53, .08], [0, 0, 0], PI * 2, [1, 1.04, 1]), sph(.72, skin(b), [0, .5, .12], [.96, 1.02, .72]),
      cap(.3, .2, skin(c), [0, 1.18, 0]), sph(.86, skin(c), [0, 1.75, .06], [1.06, .95, .97]), sph(.46, skin('#8ade7e'), [0, 1.5, .55], [1.35, .72, .85]), S2.map(k => sph(.028, flat('#2f6b34'), [k * .1, 1.66, .985])),
      face({ mood: m, y: 1.92, z: .66, gap: .36, r: .245, iris: '#9a5a25', lid: c, brow: '#2f7a3a', mouthY: 1.48, mouthZ: .97, mw: .62, mt: .1, cheek: '#ff9c7a' }),
      S2.map(k => arm(k, .72, .95, c, armPose(m) + .12, .36, .17)), S2.map(k => sph(.27, skin(c), [k * .4, -.26, .2], [1, .7, 1.2])),
      S2.map(k => tor(.315, .035, gloss(g), [k * .36, 1.92, .86], [0, k * .18, 0])), cap(.028, .06, gloss(g), [0, 1.95, .96], [0, 0, PI / 2]));
  },
  lulu(m) {
    const c = '#f58abf', w = '#fff0f6', up = m === 'joy' ? .12 : m === 'no' ? .75 : .24;
    return grp(sph(.66, skin(c), [0, .42, 0], [1, 1.12, .9]), sph(.48, skin(w), [0, .42, .28], [.92, 1.08, .8]), sph(.88, skin(c), [0, 1.5, 0], [1.08, .95, .95]),
      S2.map(k => at(grp(cap(.2, .62, skin(c), [0, .42, 0], [0, 0, 0], [1, 1, .6]), cap(.11, .5, skin('#ffd0e4'), [0, .42, .09], [0, 0, 0], [1, 1, .5])), [k * .34, 2.12, -.05], [0, 0, -k * up])),
      S2.map(k => sph(.27, skin(w), [k * .2, 1.27, .72], [1.05, .78, .8])), sph(.1, gloss('#e0457f'), [0, 1.43, .95], [1.3, .85, .8]),
      face({ mood: m, y: 1.65, z: .7, gap: .36, r: .25, iris: '#8a4fd0', lid: c, brow: '#c14f8e', mouthY: 1.2, mouthZ: .91, mw: .42, mt: .2, cheek: '#ff5f8d' }),
      S2.map(k => arm(k, .54, .86, c, armPose(m), .36, .13, w)), S2.map(k => sph(.25, skin(w), [k * .3, -.25, .26], [1, .6, 1.5])), flower('#ffd23f', '#ff8a3d', [.62, 2.08, .42], [-.4, .4, 0]));
  },
  glim(m) {
    const c = '#22397c', f = '#ffdf9e', red = '#e8413c', up = m === 'joy' ? 2.5 : m === 'think' ? .4 : .7;
    const wing = k => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.2, .7, 1.1, 1, 1.25, .35); s.bezierCurveTo(1.3, -.15, .5, -.35, 0, 0); const o = ext(s, .03, new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', roughness: .15, transparent: true, opacity: .62, clearcoat: 1, emissive: '#7fc4ff', emissiveIntensity: .25, side: THREE.DoubleSide }), [0, 0, 0], 1, [0, 0, 0], .02); o.castShadow = false; return at(grp(o), [k * .25, .95, -.45], [0, k < 0 ? PI - .3 : .3, k * .05]); };
    return grp(S2.map(wing), sph(.6, skin(c), [0, .62, 0], [1, 1, .9]), sph(.66, glow('#ffae00', .8), [0, .05, .02], [1, 1.05, .92]), [.02, -.28].map(y => tor(.64, .035, glow('#ff7a00', .6), [0, y, .02], [PI / 2, 0, 0], PI * 2, [1 - Math.abs(y) * .35, .92 - Math.abs(y) * .3, 1])),
      sph(.94, skin(c), [0, 1.65, -.04], [1.07, .96, .95]), sph(.8, skin(f), [0, 1.56, .22], [1.06, .88, .86]),
      face({ mood: m, y: 1.7, z: .76, gap: .33, r: .27, iris: '#19a08d', lid: f, brow: c, mouthY: 1.3, mouthZ: .885, mw: .56, mt: .28, cheek: '#ff7d6b' }),
      S2.map(k => [tube([[k * .4, 2.35, 0], [k * .6, 2.75, .05], [k * .95, 2.82, .1]], .04, skin(c)), sph(.13, glow('#ffc21a', 1), [k * .98, 2.82, .1])]),
      cyl(.6, .66, .34, skin(red), [0, 2.42, 0], [1, 1, .95], [-.08, 0, 0]), sph(.62, skin(red), [0, 2.56, -.02], [1.02, .42, .98]), sph(.5, gloss('#25213f'), [0, 2.3, .5], [1.15, .12, .75], [.28, 0, 0]), cyl(.13, .13, .05, metal('#ffd23f'), [0, 2.46, .62], 1, [PI / 2 - .1, 0, 0]),
      S2.map(k => arm(k, .5, .95, c, m === 'think' && k > 0 ? 2.75 : up, .34, .105, f)),
      tube([[-.42, 1.02, .34], [0, .62, .64], [.44, .42, .5]], .035, skin('#9a5a2b')), box(.42, .34, .18, skin('#b86f36'), [.5, .28, .5], [0, .4, 0], .07), box(.43, .16, .19, skin('#9a5a2b'), [.5, .38, .51], [0, .4, 0], .06));
  },
  grumble(m) {
    const joy = m === 'joy', c = joy ? '#ffe3f1' : '#a9a6d8', S = skin(c, { roughness: .85, clearcoat: 0, sheen: 1 });
    return grp([[0, .9, 0, 1.05], [-.95, .72, -.1, .72], [.95, .72, -.1, .74], [-.5, 1.55, -.12, .72], [.45, 1.62, -.12, .78], [0, .35, .1, .82], [-.62, .25, 0, .6], [.64, .25, 0, .62], [-1.5, .48, -.2, .42], [1.5, .46, -.2, .44]].map(a => sph(a[3], S, a.slice(0, 3))),
      face({ mood: m, y: 1.12, z: .88, gap: .38, r: .27, iris: '#6a5bd0', lid: c, brow: joy ? '#d58ab4' : '#6c68a8', mouthY: .62, mouthZ: 1.03, mw: .6, mt: -.1, cheek: '#ff8fb5' }));
  }
};

/* ---------- things ---------- */
const bun = (p, s = 1) => at(grp(lathe([[0, -.28], [.5, -.26], [.6, -.02], [.45, .26], [.16, .38], [0, .4]], skin('#e79a45'), [0, 0, 0]), sph(.2, skin('#fff6e6'), [0, .36, 0], [1.3, .34, 1.3]), sph(.1, gloss('#e8343f'), [0, .46, 0])), p, [.22, 0, 0], s);
const house = (c, roof) => grp(box(1.35, 1.15, 1, skin(c), [0, -.3, 0], [0, 0, 0], .1), ext(poly([-.95, 0], [0, .85], [.95, 0]), 1.05, skin(roof), [0, .24, -.55], 1, [0, 0, 0], .07),
  box(.24, .5, .24, skin('#c56a4b'), [.5, .92, -.1], [0, 0, 0], .04), box(.38, .62, .1, skin('#7a4526'), [0, -.56, .5], [0, 0, 0], .05), sph(.04, metal('#ffd23f'), [.11, -.56, .57]),
  S2.map(k => [box(.3, .32, .06, gloss('#ffffff'), [k * .44, -.16, .5], [0, 0, 0], .04), box(.22, .24, .06, glow('#ffd76a', .9), [k * .44, -.16, .52], [0, 0, 0], .03)]), tor(.15, .03, gloss('#fff'), [0, .5, .58]), sph(.13, glow('#ffd76a', .9), [0, .5, .56], [1, 1, .2]));
const home = (a, b) => at(house(a, b), [0, -.02, 0], [.16, -.3, 0]);
const THINGS = {
  party: () => at(grp(cone(.62, 1.5, gloss('#ff4f8b')), [[-.3, -.3], [.2, -.45], [.08, .05], [-.06, .35], [.33, -.15]].map((a, i) => sph(.1, gloss(['#ffd23f', '#4fd1ff'][i % 2]), [a[0] * .9, a[1], (.75 - a[1]) * .38], [1, 1, .4])), sph(.2, skin('#ffd23f'), [0, .8, 0]), tor(.6, .09, skin('#4fd1ff'), [0, -.74, 0], [PI / 2, 0, 0])), [0, 0, 0], [.14, 0, -.16]),
  beanie: () => at(grp(M(new THREE.SphereGeometry(.85, 64, 40, 0, PI * 2, 0, PI / 2), skin('#2f86e6'), [0, -.3, 0], [1, 1.12, 1]), tor(.8, .2, skin('#ffffff'), [0, -.3, 0], [PI / 2, 0, 0]), tor(.76, .055, skin('#ffd23f'), [0, .1, 0], [PI / 2, 0, 0]), sph(.27, skin('#ff6b6b'), [0, .78, 0])), [0, -.1, 0], [.2, 0, -.1]),
  crown: () => at(grp(M(new THREE.CylinderGeometry(.78, .7, .5, 64, 1, true), metal('#ffc21a', { side: THREE.DoubleSide }), [0, -.35, 0]), [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * PI * 2 + PI / 2; return [cone(.32, .75, metal('#ffc21a'), [Math.cos(a) * .7, .12, Math.sin(a) * .7], [1, 1, .4], [0, -a + PI / 2, 0]), sph(.1, gloss(['#ff4f6d', '#35c3ff', '#5ee08a'][i % 3]), [Math.cos(a) * .7, .52, Math.sin(a) * .7])]; }), [-1, 0, 1].map(k => sph(.12, gloss(k ? '#35c3ff' : '#ff4f6d'), [k * .42, -.36, .76 - Math.abs(k) * .13], [1, 1, .5])), tor(.71, .06, metal('#ffdb6b'), [0, -.6, 0], [PI / 2, 0, 0])), [0, .05, 0], [.28, 0, 0]),
  sunhat: () => at(grp(lathe([[0, .62], [.35, .6], [.54, .4], [.6, 0], [.75, -.08], [1.15, -.14], [1.2, -.2], [.7, -.16], [.5, -.1]], skin('#f4d27a', { side: THREE.DoubleSide })), tor(.62, .09, skin('#ff5d7a'), [0, .06, 0], [PI / 2, 0, 0]), flower('#ffffff', '#ffb01f', [.3, .12, .64], [0, .4, 0], .14)), [0, -.1, 0], [.5, 0, -.1]),
  ball: () => at(grp(sph(.88, gloss('#ffffff')), ['#ff4f5e', '#2f9bff', '#ffd23f'].map((c, i) => M(new THREE.SphereGeometry(.888, 64, 48, i * PI * 2 / 3, PI / 3), gloss(c))), sph(.17, gloss('#fff'), [0, .86, 0], [1, .25, 1])), [0, 0, 0], [.75, .3, -.35]),
  kite: () => { const q = (a, b, c) => ext(poly([0, .12], a, b), .06, gloss(c), [0, 0, .07], 1, [0, 0, 0], .012); return at(grp(ext(poly([0, .95], [.78, .12], [0, -.95], [-.78, .12]), .08, gloss('#ffffff')), q([0, .9], [.72, .12], '#ff4f8b'), q([.72, .12], [0, -.88], '#ffd23f'), q([0, -.88], [-.72, .12], '#2f9bff'), q([-.72, .12], [0, .9], '#37cf7a'), tube([[0, -.95, .05], [.22, -1.15, .05], [-.02, -1.3, .05], [.25, -1.48, .05]], .025, skin('#fff')), [[.2, -1.14, '#ff4f8b'], [.04, -1.32, '#2f9bff']].map(a => S2.map(k => cone(.09, .18, gloss(a[2]), [a[0] + k * .09, a[1], .08], [1, 1, .5], [0, 0, k * PI / 2])))), [0, .24, 0], [0, -.25, -.28], .92); },
  drum: () => at(grp(cyl(.82, .82, .85, gloss('#ff4f5e'), [0, -.1, 0]), cyl(.8, .8, .06, skin('#fff6e0'), [0, .36, 0]), tor(.82, .08, metal('#ffc933'), [0, .34, 0], [PI / 2, 0, 0]), tor(.82, .08, metal('#ffc933'), [0, -.54, 0], [PI / 2, 0, 0]), Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6, b = a + (i % 2 ? -.48 : .48); return tube([[Math.cos(a) * .85, .3, Math.sin(a) * .85], [Math.cos(b) * .85, -.5, Math.sin(b) * .85]], .028, skin('#fff')); }), S2.map(k => [cap(.05, .95, skin('#e6b06a'), [k * .28, .72, .25], [1.1, 0, k]), sph(.12, skin('#fff'), [-k * .16, .62, .52])])), [0, -.1, 0], [.38, 0, 0]),
  boat: () => at(grp(M(new THREE.SphereGeometry(.95, 64, 40, 0, PI * 2, PI / 2, PI / 2), gloss('#ff5b4a'), [0, -.3, 0], [1, .62, .52]), cyl(.95, .95, .08, gloss('#ffffff'), [0, -.29, 0], [1, 1, .54]), cap(.045, 1.35, skin('#a4693a'), [0, .42, 0]), ext(poly([.07, 0], [.8, 0], [.62, .7, .07, 1.15]), .04, skin('#ffffff'), [0, -.12, 0]), ext(poly([-.07, 0], [-.6, 0], [-.45, .55, -.07, .88]), .04, skin('#ffd23f'), [0, -.1, 0]), cone(.1, .24, gloss('#2f9bff'), [.12, 1.08, 0], [1, 1, .4], [0, 0, -PI / 2])), [0, 0, 0], [.12, -.4, .05]),
  apple: () => at(grp(lathe([[0, -.62], [.3, -.72], [.66, -.42], [.82, .08], [.68, .52], [.34, .64], [.08, .5], [0, .46]], gloss('#f03a3f'), [0, -.05, 0]), tube([[0, .42, 0], [.03, .68, 0], [.13, .9, 0]], .05, skin('#7a4a28')), at(grp(sph(.3, gloss('#5fcf4f'), [.26, 0, 0], [1, .5, .22])), [.1, .74, 0], [.2, -.3, .5])), [0, -.05, 0], [.15, 0, -.08]),
  carrot: () => at(grp(lathe([[0, -1.05], [.12, -.95], [.36, -.1], [.45, .38], [.3, .58], [0, .6]], skin('#ff8a26')), [[-.5, .25], [-.15, .35], [.2, .42]].map(a => tor(a[1], .022, skin('#e06e12'), [0, a[0], 0], [PI / 2, 0, 0], PI * .8)), [-.5, 0, .5, -.2, .25].map((r, i) => cap(.09, .5, skin(i % 2 ? '#3fae4c' : '#5fd060'), [Math.sin(r) * .35, .86, i > 2 ? .12 : 0], [0, 0, -r]))), [-.05, -.05, 0], [.1, 0, -.5]),
  cupcake: () => at(grp(cyl(.66, .48, .72, gloss('#38b6ff'), [0, -.5, 0]), Array.from({ length: 18 }, (_, i) => { const a = i * PI / 9; return cap(.04, .6, gloss('#8fd9ff'), [Math.cos(a) * .58, -.5, Math.sin(a) * .58], [Math.sin(a) * .22, 0, -Math.cos(a) * .22]); }), tor(.45, .3, skin('#ff9ccb'), [0, -.04, 0], [PI / 2, 0, 0]), tor(.28, .25, skin('#ffb3d8'), [0, .26, 0], [PI / 2, 0, 0]), sph(.3, skin('#ffc7e2'), [0, .5, 0], [1, 1.15, 1]), sph(.18, gloss('#e8242f'), [0, .88, 0]), tube([[0, 1, 0], [.06, 1.14, 0], [.18, 1.2, 0]], .025, skin('#4b8b3b')), Array.from({ length: 14 }, (_, i) => cap(.028, .08, gloss(['#ffd23f', '#4fd1ff', '#7a5cff', '#fff'][i % 4]), [Math.cos(i * 2.4) * .66, .04 + (i % 3) * .06, Math.abs(Math.sin(i * 2.4)) * .66 + .03], [i, i * 2, i * 3]))), [0, -.12, 0], [.24, 0, 0]),
  icecream: () => at(grp(cone(.5, 1.25, skin('#e8a552'), [0, -.55, 0], 1, [PI, 0, 0]), [0, 1, 2].map(i => tor(.43 - i * .12, .02, skin('#c9842f'), [0, -.12 - i * .28, 0], [PI / 2, 0, 0])), tor(.46, .12, skin('#ff8fc4'), [0, .08, 0], [PI / 2, 0, 0]), sph(.54, skin('#ff8fc4'), [0, .3, 0]), sph(.42, skin('#fff0c9'), [0, .82, 0]), M(new THREE.SphereGeometry(.435, 48, 24, 0, PI * 2, 0, PI * .42), gloss('#7a3d20'), [0, .825, 0]), sph(.12, gloss('#e8242f'), [0, 1.27, 0])), [0, -.06, 0], [.12, 0, -.14], .95),
  car: () => at(grp(box(1.9, .52, .95, gloss('#ffc21a'), [0, -.2, 0], [0, 0, 0], .22), box(1.1, .52, .84, gloss('#ffc21a'), [-.06, .22, 0], [0, 0, 0], .2), S2.map(k => box(.44, .32, .87, gloss('#bfeaff'), [-.06 + k * .26, .24, 0], [0, 0, 0], .08)), [-.56, .56].map(x => [cyl(.3, .3, .24, skin('#2b2740'), [x, -.46, .42], 1, [PI / 2, 0, 0]), cyl(.15, .15, .26, metal('#e9edf7'), [x, -.46, .43], 1, [PI / 2, 0, 0])]), sph(.1, glow('#fff3b5', 1.2), [.93, -.16, .28]), sph(.08, gloss('#ff4f5e'), [-.93, -.14, .3])), [0, .05, 0], [.16, -.5, 0], .98),
  rocket: () => at(grp(lathe([[0, -.8], [.36, -.78], [.46, -.2], [.4, .4], [.2, .86], [0, 1.06]], gloss('#ffffff')), lathe([[.33, .55], [.2, .87], [0, 1.08]], gloss('#ff4f5e'), [0, .01, 0], 1.04), [0, PI, -PI / 2].map(a => at(grp(ext(poly([0, .3], [.5, .05, .46, -.5], [.2, -.2, 0, -.25]), .06, gloss('#ff4f5e'), [.36, -.42, -.03], 1, [0, 0, 0], .03)), [0, 0, 0], [0, a, 0])), sph(.2, gloss('#49c4ff'), [0, .28, .36], [1, 1, .35]), tor(.2, .05, metal('#ffc933'), [0, .28, .38]), cone(.24, .6, glow('#ff9d1f', 1.2), [0, -1.1, 0], 1, [PI, 0, 0]), cone(.13, .36, glow('#fff2a8', 1.4), [0, -1.02, .12], 1, [PI, 0, 0])), [0, .06, 0], [0, 0, -.42], .93),
  sub: () => at(grp(cap(.55, .85, gloss('#9a6bff'), [0, -.12, 0], [0, 0, PI / 2]), box(.5, .42, .44, gloss('#9a6bff'), [-.05, .52, 0], [0, 0, 0], .14), tube([[0, .7, 0], [0, 1.02, 0], [.1, 1.12, 0], [.26, 1.12, 0]], .07, metal('#ffc933')), [-.5, 0, .5].map(x => [sph(.17, glow('#ffe58a', .7), [x, -.06, .5], [1, 1, .3]), tor(.17, .045, metal('#ffc933'), [x, -.06, .52])]), sph(.14, metal('#ffc933'), [-1.03, -.12, 0]), [0, 1, 2].map(i => sph(.2, gloss('#ff7db5'), [-1.1, -.12 + Math.cos(i * 2.1) * .24, Math.sin(i * 2.1) * .24], [.3, 1, .6]))), [.06, 0, 0], [.12, -.28, .05], .95),
  balloon: () => at(grp(sph(.78, gloss('#ff5d5d'), [0, .38, 0], [1, 1.08, 1]), ['#ffd23f', '#49c4ff', '#ffd23f', '#49c4ff'].map((c, i) => M(new THREE.SphereGeometry(.787, 64, 48, i * PI / 2 + .3, PI / 4), gloss(c), [0, .38, 0], [1, 1.08, 1])), cone(.48, .4, gloss('#e84848'), [0, -.42, 0], 1, [PI, 0, 0]), box(.46, .36, .46, skin('#b97a3f'), [0, -1, 0], [0, 0, 0], .08), tor(.26, .045, skin('#8a5526'), [0, -.83, 0], [PI / 2, 0, 0]), S2.map(k => cap(.016, .3, skin('#6b4020'), [k * .2, -.7, .12], [0, 0, k * .1]))), [0, .06, 0], [.08, 0, 0], .93),
  bell: () => at(grp(lathe([[0, .72], [.25, .68], [.42, .4], [.5, -.1], [.82, -.52], [.84, -.62], [.7, -.6]], metal('#ffc21a', { side: THREE.DoubleSide })), sph(.17, metal('#d99a10'), [0, -.68, 0]), tor(.17, .06, metal('#ffc21a'), [0, .84, 0]), S2.map(k => sph(.24, gloss('#ff4f5e'), [k * .25, .62, .28], [1, .62, .5], [0, 0, k * .35])), sph(.1, gloss('#d93645'), [0, .6, .4])), [0, 0, 0], [.1, 0, -.2], 1.02),
  trumpet: () => at(grp(lathe([[.07, -1], [.075, 0], [.1, .35], [.26, .68], [.55, .86]], metal('#ffbf1f', { side: THREE.DoubleSide }), [0, 0, 0], 1, [0, 0, -PI / 2]), tube([[-.6, 0, 0], [-.45, -.38, 0], [.25, -.38, 0], [.3, 0, 0]], .07, metal('#ffbf1f')), [-.3, -.08, .14].map(x => [cyl(.085, .085, .55, metal('#ffd76a'), [x, -.08, .06]), cyl(.09, .09, .06, gloss('#ff4f8b'), [x, .28, .06])]), sph(.13, metal('#ffd76a'), [-1, 0, 0], [.7, 1, 1])), [.06, 0, 0], [.1, -.35, .25], 1.04),
  piano: () => at(grp(box(1.75, .42, .95, gloss('#7a5cff'), [0, -.34, 0], [0, 0, 0], .1), box(1.75, .85, .34, gloss('#8c70ff'), [0, .16, -.36], [0, 0, 0], .12), Array.from({ length: 7 }, (_, i) => box(.2, .09, .5, gloss('#ffffff'), [-.66 + i * .22, -.1, .18], [0, 0, 0], .03)), [0, 1, 3, 4, 5].map(i => box(.11, .1, .3, gloss('#2a2342'), [-.55 + i * .22, -.02, .09], [0, 0, 0], .03)), box(.6, .4, .03, skin('#fff6e0'), [0, .25, -.17], [-.1, 0, 0], .02), [-.12, .12].map(x => [sph(.05, flat('#3b2a66'), [x, .2, -.12]), cap(.012, .12, flat('#3b2a66'), [x + .045, .28, -.12])]), S2.map(k => box(.16, .42, .16, gloss('#6648e8'), [k * .72, -.72, .3], [0, 0, 0], .05))), [0, .12, 0], [.42, -.35, 0], .95),
  guitar: () => at(grp(sph(.55, gloss('#ff8a2e'), [0, -.62, 0], [1.05, .95, .34]), sph(.42, gloss('#ff8a2e'), [0, -.02, 0], [1, .95, .4]), sph(.17, flat('#4a2412'), [0, -.3, .19], [1, 1, .12]), tor(.18, .03, gloss('#ffe0a3'), [0, -.3, .19]), box(.16, 1.15, .1, skin('#7a4526'), [0, .58, .14], [0, 0, 0], .04), box(.28, .34, .1, skin('#5b3018'), [0, 1.2, .12], [0, 0, 0], .06), box(.36, .08, .08, skin('#5b3018'), [0, -.78, .2], [0, 0, 0], .03), [-.045, 0, .045].map(x => cap(.007, 1.8, flat('#fff7dd'), [x, .2, .22])), S2.map(k => [1.1, 1.28].map(y => sph(.05, metal('#ffd76a'), [k * .18, y, .12])))), [-.06, -.14, 0], [0, -.2, -.42], .9),
  hred: () => home('#ff6459', '#8e2f3f'), hblue: () => home('#46a4ff', '#274b9c'), hyellow: () => home('#ffd04a', '#d9822b'), hgreen: () => home('#5fd07c', '#23775a'),
  bun1: () => grp(bun([0, -.05, 0], 1.35)), bun2: () => grp([-.46, .46].map(x => bun([x, -.05, 0], .8))),
  bun3: () => grp(bun([0, .4, -.2], .74), S2.map(k => bun([k * .48, -.38, .1], .74))), bun4: () => grp(S2.map(k => [bun([k * .48, .4, -.2], .72), bun([k * .48, -.38, .1], .72)])),
  parcel: () => at(grp(box(1.5, 1.15, 1.2, skin('#d9a066'), [0, -.05, 0]), box(.24, 1.18, 1.23, gloss('#ff4f8b'), [0, -.05, 0], [0, 0, 0], .04), box(1.53, 1.18, .24, gloss('#ff4f8b'), [0, -.05, 0], [0, 0, 0], .04), S2.map(k => tor(.24, .085, gloss('#ff4f8b'), [k * .26, .68, 0], [0, 0, k * .45], PI * 2, [1, .7, 1])), sph(.14, gloss('#e03a76'), [0, .6, 0])), [0, -.05, 0], [.38, -.55, 0])
};

/* ---------- portrait camera ---------- */
function studio() {
  const s = new THREE.Scene(); s.environment = env;
  const key = new THREE.DirectionalLight('#fff0d8', 2.5); key.position.set(-3.2, 5.5, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 14 });
  const rim = new THREE.DirectionalLight('#8fb4ff', 3.2); rim.position.set(4, 3.5, -4); const rim2 = new THREE.DirectionalLight('#ff8fd0', 1.9); rim2.position.set(-4.5, 1.5, -3.5);
  const fill = new THREE.DirectionalLight('#ffd9f0', .5); fill.position.set(4, 0, 5); s.add(key, rim, rim2, fill); return s;
}
const free = s => s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); });
function shoot(model, o) {
  const N = o.size * 2; R.setPixelRatio(1); R.setSize(N, N); R.setClearColor(0, 0);
  const s = studio(); s.add(model); const c = new THREE.PerspectiveCamera(o.fov, 1, .1, 60); c.position.set(...o.cam); c.lookAt(...o.look); R.render(s, c);
  const k = document.createElement('canvas'); k.width = k.height = o.size; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, 0, 0, o.size, o.size); free(s); return k;
}

/* ---------- Lantern Bay backdrops ---------- */
const MODES = {
  dusk: { sky: ['#161a4a', '#4b2f86', '#d8629a', '#ffb26b'], fog: '#8a5aa8', sun: '#ffb98a', sunI: 1.7, amb: '#7f78d8', sea: '#3b4c9c', lit: 2.2, near: 22, far: 80 },
  fog: { sky: ['#23264f', '#3f4478', '#6d72a8', '#9aa0cc'], fog: '#7c82b4', sun: '#b7c0ff', sunI: .9, amb: '#8f96d6', sea: '#46508c', lit: 1.5, near: 9, far: 42 },
  dawn: { sky: ['#1668e0', '#2f9dff', '#ffc470', '#ff9d3c'], fog: '#ffc994', sun: '#ffd9a0', sunI: 2.6, amb: '#c8dcff', sea: '#3ba3d8', lit: .7, near: 30, far: 110 }
};
function bay(mode) {
  const T = MODES[mode], dawn = mode === 'dawn', s = new THREE.Scene(); s.fog = new THREE.Fog(T.fog, T.near, T.far); s.environment = env;
  const k = document.createElement('canvas'); k.width = 8; k.height = 512; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); T.sky.forEach((c, i) => g.addColorStop([0, .28, .46, .54][i], c)); x.fillStyle = g; x.fillRect(0, 0, 8, 512);
  const tx = new THREE.CanvasTexture(k); tx.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(120, 40, 40), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, fog: false, toneMapped: false })));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, soft = (c, o) => skin(c, { envMapIntensity: .28, sheen: .3, ...o });
  if (mode === 'dusk') for (let i = 0; i < 150; i++) { const a = -PI / 2 + (rnd() - .5) * 2.4, e = .2 + rnd() * .9, st = new THREE.Mesh(new THREE.SphereGeometry(.07 + rnd() * .13, 6, 6), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false })); st.position.set(Math.cos(a) * Math.cos(e) * 100, Math.sin(e) * 100, Math.sin(a) * Math.cos(e) * 100); s.add(st); }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(dawn ? 6 : 4.4, 40, 40), new THREE.MeshBasicMaterial({ color: '#fff2c8', fog: false })); orb.position.set(dawn ? 4 : 27, dawn ? 12 : 34, -95); s.add(orb);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 160, 200, 140), new THREE.MeshPhysicalMaterial({ color: T.sea, roughness: .22, metalness: .15, envMapIntensity: .5, clearcoat: .6 })), P = sea.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * .7 + P.getY(i) * .35) * .08 + Math.sin(P.getY(i) * 1.25 + P.getX(i) * .2) * .09);
  sea.geometry.computeVertexNormals(); sea.rotation.x = -PI / 2; sea.position.set(0, -.6, -45); s.add(sea);
  const G = dawn ? ['#3fae45', '#2f9a44', '#63c04e'] : ['#3d6f7c', '#355f78', '#4a7f86'], hill = (x, z, r, h, c) => s.add(sph(r, soft(c, { roughness: .9 }), [x, -.9, z], [1, h / r, .8]));
  hill(-19, -27, 13, 8, G[0]); hill(-8, -36, 12, 6.5, G[1]); hill(21, -30, 13, 9, G[0]); hill(9, -42, 12, 5, G[2]); hill(-34, -34, 14, 11, G[2]); hill(36, -38, 14, 12, G[1]);
  const pal = [['#ff6459', '#8e2f3f'], ['#46a4ff', '#274b9c'], ['#ffd04a', '#d9822b'], ['#5fd07c', '#23775a'], ['#ff9ac8', '#a53b78'], ['#b59aff', '#5a3fae']];
  [[-15.5, -17, 1.1, 1.9], [-11.8, -18, 1.2, 1.7], [-18.8, -19, 2.8, 1.9], [-14, -21, 3.6, 1.6], [-9, -21, 1.5, 1.5], [-21.5, -22, 5, 1.8], [-17, -24, 6, 1.6], [13.2, -19, 1.1, 1.8], [16.8, -19.5, 1.6, 1.9], [20.4, -20, 2.6, 1.8], [15, -23, 4, 1.6], [19, -24, 5.6, 1.6], [11, -23, 1.4, 1.4], [24, -23, 4.4, 1.8]].forEach((a, i) => {
    const h = house(...pal[(i + (i > 5 ? 2 : 0)) % 6]); h.traverse(o => { if (!o.material) return; if (o.material.emissiveIntensity > .5 && o.material.emissive.getHex()) o.material.emissiveIntensity = T.lit; else o.material.envMapIntensity = .25; });
    s.add(at(h, [a[0], a[2], a[1]], [0, a[0] < 0 ? .4 : -.4, 0], a[3]));
  });
  s.add(at(grp(cyl(.75, 1.15, 5.4, soft('#fff'), [0, 2.7, 0]), [1.1, 3.2].map(y => cyl(1.1 - y * .075 + .02, 1.16 - y * .075 + .04, .95, soft('#ff4f5e'), [0, y, 0])), cyl(1, 1, .2, soft('#3a3560'), [0, 5.45, 0]), cyl(.55, .55, .95, glow('#ffe27a', dawn ? .8 : 4), [0, 6, 0]), cone(.85, .85, soft('#ff4f5e'), [0, 6.9, 0])), [26.5, 5.3, -27], [0, 0, 0], 1.15));
  if (!dawn) S2.forEach(q => { const b = new THREE.Mesh(new THREE.ConeGeometry(10, 110, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false, fog: false })); b.position.set(26.5 + q * 55, 12.4, -27); b.rotation.z = q * PI / 2; s.add(b); });
  for (let i = 0; i < 26; i++) { const x = -27 + i * 2.15; if (Math.abs(x) > 9) s.add(at(grp(cone(.8, 1.7, soft(G[i % 3]), [0, 1.3, 0]), cone(.62, 1.4, soft(G[(i + 1) % 3]), [0, 2.1, 0]), cyl(.14, .18, .7, soft('#6b4030'), [0, .2, 0])), [x, Math.abs(x) * .28 - 1 + rnd() * 1.2, -25 - rnd() * 6], [0, 0, 0], .9 + rnd() * .5)); }
  const wood = dawn ? '#c98d55' : '#8a5a5c'; for (let i = 0; i < 26; i++) s.add(box(9.5, .22, .72, soft(new THREE.Color(wood).offsetHSL(0, 0, (rnd() - .5) * .07)), [0, -.15, 6 - i * .8], [0, 0, 0], .06));
  S2.forEach(q => {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const z = 2.5 - i * 4.1; s.add(cyl(.17, .2, 4.4, soft(wood), [q * 4.7, 1.4, z]), sph(.24, soft(wood), [q * 4.7, 3.65, z])); pts.push([q * 4.7, 3.5, z]); if (i < 4) pts.push([q * 4.7, 2.65, z - 2.05]);
      if (i) { s.add(at(grp(cyl(.3, .24, .52, glow('#ffc24a', T.lit * 1.15)), cyl(.34, .34, .09, soft('#33305a'), [0, .3, 0]), cyl(.3, .3, .09, soft('#33305a'), [0, -.3, 0])), [q * 4.7, 2.25, z + 2.05])); if (T.lit > 1) { const p = new THREE.PointLight('#ffb04a', 16, 9, 1.8); p.position.set(q * 4.3, 2.3, z + 2.05); s.add(p); } }
    }
    s.add(tube(pts, .035, soft('#33305a')));
  });
  [[-8, -10, .5], [9.5, -12, -.6], [3.4, -24, .3]].forEach(a => s.add(at(grp(THINGS.boat()), [a[0], .2, a[1]], [0, a[2], 0], 1.35)));
  const puff = new THREE.MeshStandardMaterial({ color: dawn ? '#ffffff' : mode === 'fog' ? '#b9bde4' : '#e59cc4', roughness: 1, fog: false, transparent: true, opacity: mode === 'fog' ? .8 : .92, emissive: mode === 'dusk' ? '#7a3c80' : '#6f74a8', emissiveIntensity: .35 });
  (mode === 'fog' ? [[-14, 4, -14, 3], [13, 3, -13, 3.4], [0, 9, -30, 5], [-22, 12, -34, 6], [22, 14, -34, 6], [-5, 1, -20, 2.6], [6, .6, -17, 2.4]] : [[-30, 25, -80, 5], [2, 32, -88, 5], [40, 20, -86, 4.4], [-52, 35, -88, 6], [-12, 17, -90, 3]]).forEach(a => [[0, 0, 1], [1.05, -.2, .72], [-1.05, -.2, .75], [.45, .55, .68], [-1.9, -.4, .45], [1.9, -.4, .45]].forEach(b => { const m = M(new THREE.SphereGeometry(1, 32, 24), puff, [a[0] + b[0] * a[3], a[1] + b[1] * a[3], a[2]], a[3] * b[2]); m.castShadow = m.receiveShadow = false; s.add(m); }));
  s.add(new THREE.HemisphereLight(T.amb, '#3a2a5c', dawn ? .95 : 1.25)); const sun = new THREE.DirectionalLight(T.sun, T.sunI); sun.position.set(dawn ? 6 : 14, 16, 12); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 26, bottom: -14, near: 1, far: 80 }); sun.shadow.bias = -.001; sun.shadow.normalBias = .05; sun.shadow.radius = 5; s.add(sun);
  return s;
}
function shootBay(mode, W, H) {
  R.setPixelRatio(1); R.setSize(W, H); const s = bay(mode), c = new THREE.PerspectiveCamera(W < H ? 62 : 42, W / H, .1, 300); c.position.set(0, 3.5, 12.5); c.lookAt(0, 4.6, -20);
  const cp = new EffectComposer(R, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); cp.addPass(new RenderPass(s, c)); cp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), mode === 'dawn' ? .18 : .5, .7, .82)); cp.addPass(new OutputPass()); cp.render();
  const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d').drawImage(R.domElement, 0, 0); free(s); cp.dispose(); return k;
}

/* ---------- run: ?only=glim,bay-dusk renders just those ---------- */
const log = t => { document.getElementById('log').textContent = t; }, out = document.getElementById('out');
const tick = () => new Promise(r => setTimeout(r));
const save = async (k, name, q, cls = '') => { const u = k.toDataURL(name.endsWith('jpg') ? 'image/jpeg' : 'image/webp', q), im = new Image(); im.src = u; im.title = name; im.className = cls; out.append(im); const r = await fetch('/save/' + name, { method: 'POST', body: u }); if (!r.ok) throw new Error('save failed ' + name); await tick(); };
const only = new URLSearchParams(location.search).get('only'), want = n => !only || only.split(',').some(x => n.startsWith(x));
const MOODS = { glim: ['happy', 'talk', 'closed', 'joy', 'think', 'no'], grumble: ['grumpy', 'sad', 'joy'] };
const CAM = { glim: { size: 460, fov: 26, cam: [0, 1.5, 8.6], look: [0, 1.17, 0] }, grumble: { size: 460, fov: 26, cam: [0, 1.2, 9], look: [0, .9, 0] } }, FRIEND = { size: 360, fov: 26, cam: [0, 1.5, 8.2], look: [0, 1.22, 0] };
try {
  for (const n of Object.keys(CAST)) if (want(n)) for (const m of MOODS[n] || ['happy', 'joy', 'no']) { log(n + ' ' + m); await save(shoot(CAST[n](m), CAM[n] || FRIEND), `${n}-${m}.webp`, .86); }
  for (const n of Object.keys(THINGS)) if (want(n)) { log(n); await save(shoot(grp(THINGS[n]()), { size: 220, fov: 24, cam: [0, .9, 6.6], look: [0, 0, 0] }), n + '.webp', .86); }
  for (const m of Object.keys(MODES)) if (want('bay-' + m)) { log(m); await save(shootBay(m, 1920, 1080), `bay-${m}.webp`, .8, 'bg'); await save(shootBay(m, 900, 1500), `bay-${m}-tall.webp`, .76, 'bg'); }
  if (want('og')) { const b = shootBay('dusk', 1200, 630), gl = shoot(CAST.glim('joy'), CAM.glim), x = b.getContext('2d'); x.drawImage(gl, 700, 90, 500, 500); x.font = '800 92px "Baloo 2", system-ui'; x.fillStyle = '#fff'; x.shadowColor = '#1b1440'; x.shadowBlur = 24; x.fillText('Glim and the', 60, 240); x.fillStyle = '#ffd23f'; x.fillText('Great Mix-Up', 60, 345); x.fillStyle = '#fff'; x.font = '700 40px "Baloo 2", system-ui'; x.fillText('A clue-grid logic adventure · Ages 6–9', 62, 425); await save(b, 'og.jpg', .86, 'bg'); }
  log('DONE');
} catch (e) { log('ERROR ' + e.message); throw e; }
