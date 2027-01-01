// Sahne akışı: renderAt(t) her kareyi yalnızca zamana göre çizer (önizleme ve MP4 aynı kareler)
import { THREE, seg, ease, lerp, clamp, back, kf, mesh, std, tex, rng } from './lib.js';
import { makeWalker, steps } from './walker.js';
import * as Wd from './world.js';
import { overlay } from './overlay.js';
const { scene, tx, tz, setTile, TS } = Wd;
export const W = 1080, H = 1920;
const TL = window.TL, LN = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const w = (id, s) => LN[id].words.find(x => x.w.startsWith(s)).s;
export const E = { kir: w('tas', 'Ama'), bas: w('bas', 'oynar'), koseB: w('ipucu', 'Köşesi'), kenar: w('ipucu', 'Kenarından'), sol: w('son', 'Sola'), sag: w('son', 'sağa'), sih: w('son', 'Sıhhiye'), tam: w('son', 'Tam'), sonT: w('son', 'son'), sp: w('son', 'taş.') + .28, over: w('son', 'taş.') + 1.15, bask: w('cta', 'Başkent'), sen: w('cta', 'Sen') };
const cv = document.getElementById('cv'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
window.setScale = s => gl.setSize(Math.round(W * s), Math.round(H * s), false); setScale(1);
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08;
const cam = new THREE.PerspectiveCamera(45, W / H, .03, 420);
const hero = makeWalker(); const rig = new THREE.Group(); rig.add(hero.G); scene.add(rig);

// --- su fışkırması ---
const NP = 900, dropM = new THREE.MeshStandardMaterial({ color: 0xd6eaf2, roughness: .02, metalness: 0, transparent: true, opacity: .58, envMapIntensity: 2.6, emissive: 0x9fc4d6, emissiveIntensity: .32, depthWrite: false });
const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), dropM, NP); drops.frustumCulled = false; drops.castShadow = false; scene.add(drops);
const D = (() => { const r = rng(31), a = []; for (let i = 0; i < NP; i++) { const jet = i < 560, j = i % 7; a.push({ jet, j, d: jet ? Math.floor(i / 7) / 80 * .34 : r() * .2, e: r(), u: r() - .5, v: r() - .5, w: r(), s: r() }); } return a; })();
const JET = [0, 1, 2, 3, 4, 5, 6].map(j => ({ e: -.9 + j * .3, vy: 2.5 + [0, .9, .3, 1.35, .7, 1.1, .2][j], vx: (j - 3) * .22, vo: .55 + (j % 3) * .2 }));
const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), vv = new THREE.Vector3(), mm = new THREE.Matrix4(), pp = new THREE.Vector3(), ss = new THREE.Vector3();
function splash(tau, S) { // S: konum, kenar yönü (ex,ez), dışa yön (ox,oz)
  drops.visible = tau > 0 && tau < 1.5; if (!drops.visible) return;
  for (let i = 0; i < NP; i++) {
    const p = D[i], k = JET[p.j], s = tau - p.d; let sc = 0;
    if (s > 0) {
      const e = (p.jet ? k.e + p.u * .05 : (p.e - .5) * 2) * .23, pw = (S.pw || 1) * (1 - p.d * .7), vy = (p.jet ? k.vy + p.v * .28 : .8 + p.w * 2.6) * pw, vx = p.jet ? k.vx + p.u * .16 : p.u * 1.7, vo = p.jet ? k.vo + p.v * .16 : .25 + p.w * .9;
      const y = vy * s - 4.9 * s * s;
      if (y > -.02) { pp.set(S.x + S.ex * (e + vx * s) + S.ox * vo * s, S.y + y, S.z + S.ez * (e + vx * s) + S.oz * vo * s); vv.set(S.ex * vx + S.ox * vo, vy - 9.8 * s, S.ez * vx + S.oz * vo); const sp = vv.length(); q.setFromUnitVectors(up, vv.divideScalar(sp)); sc = (p.jet ? .0055 + p.s * p.s * .0075 : .003 + p.s * p.s * .008) * (1 - s * .25); ss.set(sc, sc * (1 + sp * (p.jet ? 1.7 : .7)), sc); mm.compose(pp, q, ss); }
    }
    if (!sc) mm.makeScale(0, 0, 0); drops.setMatrixAt(i, mm);
  }
  drops.instanceMatrix.needsUpdate = true;
}
const wob = (s, a) => s < 0 ? 0 : s < .1 ? a * ease(s / .1) : s < .42 ? a * (1 - .12 * Math.sin((s - .1) * 20)) : a * Math.cos((s - .42) * 15) * Math.exp(-(s - .42) * 5);
// --- kare işaretler ---
const frT = tex(256, 256, c => { c.strokeStyle = '#fff'; c.lineWidth = 20; c.beginPath(); c.roundRect(16, 16, 224, 224, 26); c.stroke(); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(); });
const marks = Array.from({ length: 10 }, () => { const m = mesh(new THREE.PlaneGeometry(.52, .52).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: frT, transparent: true, depthWrite: false, toneMapped: false, fog: false }), 0, .02, 0, scene); m.castShadow = m.receiveShadow = false; m.renderOrder = 3; return m; }); let mk = 0;
const GR = 0x35d07f, RD = 0xff3b30; const mark = (i, j, c, a, rx = 0, rz = 0) => { if (a <= 0 || mk >= marks.length) return; const m = marks[mk++]; m.visible = true; m.position.set(tx(i), .022 + (rx || rz ? .035 : 0), tz(j)); m.rotation.set(rx, 0, rz); m.material.color.set(c); m.material.opacity = Math.min(1, a); m.scale.setScalar(1 + .35 * (1 - clamp(a))); };
// --- kesit seti (x=200) ---
const CX = 200, cut = new THREE.Group(); cut.position.set(CX, 0, 0); scene.add(cut);
const soil = (base, n, s) => tex(512, 256, (c, a, b) => { c.fillStyle = base; c.fillRect(0, 0, a, b); const r = rng(s); for (let i = 0; i < n; i++) { const v = r(); c.fillStyle = v < .5 ? `rgba(40,24,12,${r() * .35})` : `rgba(255,230,190,${r() * .28})`; c.beginPath(); c.ellipse(r() * a, r() * b, 1 + r() * 5, 1 + r() * 4, r() * 3, 0, 7); c.fill(); } });
const sand = std(0xffffff, .95, { map: soil('#c59a62', 1800, 2) }), earth = std(0xffffff, 1, { map: soil('#6e4a30', 1400, 8) }), conc = std(0xffffff, .9, { map: soil('#8d8b86', 1600, 5) });
mesh(new THREE.BoxGeometry(5, .5, 2.6), earth, 0, -.77, -1.3, cut); mesh(new THREE.BoxGeometry(5, .09, 2.6), conc, 0, -.475, -1.3, cut);
for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(2.24, .37, 2.6), sand, s * 1.38, -.245, -1.3, cut);
mesh(new THREE.BoxGeometry(.56, .37, 2.05), sand, 0, -.245, -1.575, cut);
const poolM = new THREE.MeshStandardMaterial({ color: 0x5f93a8, roughness: .05, metalness: .1, transparent: true, opacity: .84, envMapIntensity: 1.8, emissive: 0x1b4a60, emissiveIntensity: .5 });
const pool = mesh(new THREE.BoxGeometry(.535, 1, .54), poolM, 0, -.3, -.277, cut);
const cutT = []; for (let i = -4; i <= 4; i++) for (let k = 0; k < 5; k++) { const m = mesh(Wd.tileGeo, Wd.tileMat, i * TS, 0, -.25 - k * TS, cut); if (!i && !k) cutT.push(m); }
const loose = cutT[0];
const bdT = new THREE.CanvasTexture(document.createElement('canvas')); bdT.colorSpace = THREE.SRGBColorSpace;
const bd = mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ map: bdT, toneMapped: false, fog: false }), CX, 2.2, -5.2, scene); bd.castShadow = bd.receiveShadow = false;
// --- ipucu: sızan su ve kabarcık ---
const TIP = { a: [2, 62], b: [4, 65] };
const seep = Wd.puddle(tx(4) + .05, tz(65) + .3, .2); seep.position.y = .012; const bub = Array.from({ length: 16 }, () => mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xdfeaec, roughness: .02, transparent: true, opacity: .55, envMapIntensity: 2.5 }), 0, 0, 0, scene)); const br = rng(8), BB = bub.map((_, i) => ({ x: (i / 15 - .5) * .46, z: .245 + br() * .05, o: br(), s: .008 + br() * .014 }));
bub.forEach(b => b.castShadow = false);

// --- yürüyüşler ---
const snap = (P) => P;
const jL = (P, t, x, z, h = .13) => P.L.push({ t, x, z, h }), jR = (P, t, x, z, h = .13) => P.R.push({ t, x, z, h });
// 1) açılış: ayak (1. karede havada) oynak taşa iner
const P1 = { L: [{ t: -9, x: tx(3) - .05, z: -5.35 }], R: [{ t: -9, x: tx(3) + .12, z: -4.72 }], J: [] };
const HT = [3, 12]; jR(P1, .5, tx(3) + .06, -5.98); { let z = -5.98, s = 0, t = 1.25; while (t < 9) { z -= .33; (s ? P1.R : P1.L).push({ t, x: tx(3) + (s ? .1 : -.09), z }); s ^= 1; t += .5; } }
const P2 = steps(LN.kural.sceneStart - .6, -12, 16, { T: .48, S: .6, x: z => tx(2) + .25 + .25 * Math.sin(z * .6) });
// 3-4) kesit: karakter grubu döndürülür, -z -> +x
const P3 = { L: [{ t: -9, x: .33, z: .95 }], R: [{ t: -9, x: .16, z: .62 }], J: [] };
jL(P3, E.bas - .62, .36, .36); jR(P3, E.bas, .25, -.06);
jL(P3, E.bas + 2.2, .36, -.5);
// 6) oyun: sola kaç, sağa zıpla, finale koş, son taş
const P6 = { L: [{ t: -9, x: .16, z: -84 }], R: [{ t: -9, x: .34, z: -84 }], J: [] };
{ const a = E.sol; jL(P6, a - .15, .16, -84.5); jR(P6, a + .2, .2, -84.92); jL(P6, a + .5, -.75, -85.6, .2); jR(P6, a + .78, -.6, -86.0, .2); jL(P6, a + 1.15, -.86, -86.6);
  const b = E.sag + .5; jR(P6, b - .05, -.62, -86.9); P6.J.push({ a: b + .02, b: b + .6, h: .42 }); P6.L.push({ t: b + .6, x: .36, z: -88.3, h: .06, sw: .56 }); P6.R.push({ t: b + .6, x: .58, z: -88.2, h: .06, sw: .56 });
  let z = -88.2, t = b + 1.0, s = 0; const T1 = E.sp - .62, n = Math.floor((T1 - t) / .36), dz = (-100.2 + .62 - z) / n; for (let i = 0; i < n; i++) { z += dz; t += .36; (s ? P6.R : P6.L).push({ t, x: lerp(.4, 0, (i + 1) / n) + (s ? .09 : -.09), z, h: .17, sw: .5 }); s ^= 1; }
  (s ? P6.R : P6.L).push({ t: E.sp, x: tx(3) + .1, z: -100.02, h: .16 }); (s ? P6.L : P6.R).push({ t: E.sp + .75, x: tx(3) + (s ? -.14 : .34), z: -99.9, h: .1 }); P6.lastR = s; }
const LAST = [3, 200];
const P7 = { L: [{ t: -9, x: -.14, z: 0 }], R: [{ t: -9, x: .12, z: .05 }], J: [] };
const BAD6 = [[3, 171], [4, 171], [4, 172], [2, 175], [2, 176], [1, 175]];
const touched = [HT, TIP.a, TIP.b, LAST, ...BAD6];

const at = t => TL.lines.findIndex(l => t < l.sceneEnd) < 0 ? TL.lines.length - 1 : TL.lines.findIndex(l => t < l.sceneEnd);
const slow = (t, a, b, r) => t < a ? t : t < b ? a + (t - a) * r : a + (b - a) * r + (t - b); // ağır çekim
const pr = new THREE.Vector3();
function project(x, y, z) { pr.set(x, y, z).project(cam); return [(pr.x + 1) / 2 * W, (1 - pr.y) / 2 * H]; }
function setCam([p, l, f], sk = 0, t = 0) { cam.fov = f; cam.position.set(p[0] + Math.sin(t * 71) * sk, p[1] + Math.sin(t * 93) * sk, p[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function draw3D(id, t) {
  const L = LN[id], lt = t - L.sceneStart; mk = 0; marks.forEach(m => m.visible = false); drops.visible = false; seep.visible = id === 'ipucu'; bub.forEach(b => b.visible = false); hero.G.visible = true; rig.position.set(0, 0, 0); rig.rotation.y = 0; cut.visible = bd.visible = false; touched.forEach(a => setTile(...a)); hero.G.scale.setScalar(1);
  const O = {};
  if (id === 'hook') {
    const T = slow(t, .58, 2.1, .32), s = T - .5, a = wob(s, .17); setTile(...HT, { rx: -a, rz: a * .25, y: -Math.abs(a) * .05 });
    const h = hero.update(P1, T, { wet: seg(T, .62, .95), shock: seg(T, .6, .7) * (1 - seg(T, 2.6, 3)), nod: seg(T, .6, .8) * .35 });
    splash(s - .03, { x: tx(3) + .04, y: .01, z: tz(HT[1]) - .25, ex: 1, ez: 0, ox: 0, oz: -.55, pw: 1.0 });
    setCam(kf(t, [[0, [.62, .17, -7.15], [-.18, .3, -5.95], 42], [2.0, [.78, .2, -7.3], [-.2, .42, -5.95], 44], [3.5, [.75, 1.35, -11.0], [-.25, 1.55, -6.8], 48], [6, [.7, 1.45, -12.6], [-.25, 1.6, -7.6], 48]]), .004 * seg(t, .5, .55) * (1 - seg(t, .6, 1.1)), t);
    Wd.life(lt, -14); Wd.aim(-.2, -6.5, 6);
  } else if (id === 'kural') {
    const h = hero.update(P2, t); const z = h.z;
    setCam(kf(t, [[L.sceneStart, [h.x + .95, 1.35, z + 3.1], [h.x + .12, 1.0, z - 2.5], 50], [L.sceneEnd, [h.x + .7, 1.95, z + 3.5], [h.x + .1, .75, z - 2.5], 50]]));
    Wd.life(lt + 1, -19); Wd.aim(0, z - 2, 8);
  } else if (id === 'tas' && t < E.kir - .1) { // taşlara yukarıdan bakış
    hero.G.visible = false; const k = seg(t, L.sceneStart, E.kir);
    setCam([[lerp(-.5, .1, k), 1.75, lerp(-38, -39.1, k)], [lerp(-.45, .05, k), 0, lerp(-39.2, -40.3, k)], 50]);
    [[2, 78], [4, 79], [3, 80], [5, 78], [3, 78], [2, 80], [4, 81]].forEach((a, i) => mark(...a, GR, seg(t, 12.1 + i * .17, 12.3 + i * .17) * .9)); Wd.life(lt, -44, 0); Wd.aim(0, -40, 5);
  } else if (id === 'tas' || id === 'bas') { // kesit
    cut.visible = bd.visible = true; const T = slow(t, E.bas + .24, E.bas + 2.0, .22), s = T - E.bas, a = wob(s, .16);
    loose.rotation.set(0, 0, -a); loose.position.set(0, -Math.abs(a) * .1, -.25);
    const lv = lerp(.0, .2, ease(seg(t, E.kir + .9, E.kir + 2.2))) - .05 * ease(seg(s, .05, .4)); pool.scale.y = Math.max(.001, lv); pool.position.y = -.43 + lv / 2; pool.rotation.z = Math.sin(t * 5) * .012;
    rig.position.set(CX, 0, 0); rig.rotation.y = -Math.PI / 2;
    hero.G.visible = id === 'bas'; if (hero.G.visible) hero.update(P3, T, { wet: seg(s, .18, .6), shock: seg(s, .2, .3), nod: .4 * seg(s, .2, .4), lean: -.1 * seg(s, .2, .5) });
    if (t > E.bas) splash(s - .09, { x: CX, y: .01, z: -.03, ex: 1, ez: 0, ox: 0, oz: .1, pw: 1.12 });
    setCam(kf(t, [[E.kir - .1, [CX + .5, .55, 2.3], [CX, -.05, -.2], 42], [E.kir + 1.2, [CX + .12, .16, 1.72], [CX, -.12, -.2], 42], [L.id === 'bas' ? L.sceneStart - .3 : LN.bas.sceneStart - .3, [CX + .1, .2, 1.85], [CX, -.08, -.2], 42], [E.bas, [CX + .05, .45, 2.35], [CX - .02, .3, -.2], 44], [E.bas + 1.1, [CX - .1, .6, 2.75], [CX - .05, .62, -.2], 45], [E.bas + 2.6, [CX - .2, .85, 3.4], [CX, .78, -.2], 46]]), .004 * seg(s, 0, .05) * (1 - seg(s, .1, .4)), t);
    Wd.aim(CX, .8, 4);
  } else if (id === 'ipucu') {
    hero.G.visible = false; const ra = .17; setTile(...TIP.a, { rx: -ra * .75, rz: ra, y: .035 }); setTile(...TIP.b, { rx: -.035, rz: .01, y: 0 });
    const ax = tx(TIP.a[0]), az = tz(TIP.a[1]), bx = tx(TIP.b[0]), bz = tz(TIP.b[1]);
    setCam(kf(t, [[L.sceneStart, [.3, 1.45, -28.6], [-.2, 0, -31.2], 48], [E.koseB - .7, [.15, 1.35, -29.4], [-.3, 0, -31.3], 46], [E.koseB, [ax + .7, .36, az + 1.25], [ax + .03, .1, az], 48], [E.kenar - .25, [ax + .55, .32, az + 1.2], [ax + .03, .1, az], 48], [E.kenar + .45, [bx + .3, .55, bz + 1.35], [bx, .06, bz + .1], 48], [L.sceneEnd, [bx + .14, .5, bz + 1.25], [bx, .06, bz + .1], 48]]));
    const ok = [[3, 62], [1, 61], [4, 63], [2, 60], [3, 64], [1, 63]]; ok.forEach((a, i) => mark(...a, GR, seg(t, 21.2 + i * .16, 21.4 + i * .16) * (1 - seg(t, E.koseB - .2, E.koseB))));
    mark(...TIP.a, RD, seg(t, 22.3, 22.5) * (.8 + .2 * Math.sin(t * 9)) * (1 - seg(t, E.kenar, E.kenar + .3)), -ra * .75, ra); mark(...TIP.b, RD, seg(t, E.kenar + .6, E.kenar + .8) * (.75 + .25 * Math.sin(t * 9)));
    seep.scale.setScalar(lerp(.5, 1.15, seg(t, E.kenar, L.sceneEnd)));
    bub.forEach((b, i) => { const B = BB[i], k = ((t * .9 + B.o) % 1); b.visible = k < .85; b.position.set(bx + B.x, .008, bz + B.z); b.scale.setScalar(B.s * ease(Math.min(1, k * 1.5))); b.scale.y *= .8; });
    Wd.life(lt, -36, 0); Wd.aim(0, -31.5, 4);
  } else if (id === 'son') {
    const T = slow(t, E.sp + .2, E.over + .2, .3), s = T - E.sp, a = wob(s, .17); setTile(...LAST, { rx: -a, rz: a * .2, y: -Math.abs(a) * .05 });
    const win = seg(t, E.tam, E.tam + .4) * (1 - seg(T, E.sp - .05, E.sp + .1));
    const h = hero.update(P6, T, { armsUp: win, wet: seg(s, .1, .5), shock: seg(s, .05, .15), nod: .4 * seg(s, .2, .5) });
    BAD6.forEach((b, i) => { const a = Math.sin(t * 9 + i) * .02; setTile(...b, { rx: a, rz: a * .7, y: .008 }); mark(...b, RD, seg(t, i < 3 ? E.sol - .1 : E.sag - .1, (i < 3 ? E.sol : E.sag) + .1) * (.8 + .2 * Math.sin(t * 10)) * (1 - seg(t, E.sih, E.sih + .4))); });
    splash(s - .03, { x: tx(3) + .05, y: .01, z: tz(LAST[1]) - .25, ex: 1, ez: 0, ox: 0, oz: -.5, pw: 1.08 });
    const z = h.z, fx = h.x * .75;
    if (t < E.tam - .1) setCam(kf(t, [[L.sceneStart, [.4 + fx, 2.5, z + 3.1], [-.1 + fx, .35, z - 1.3], 52], [E.sih - .2, [.3 + fx, 2.5, z + 3.1], [-.1 + fx, .35, z - 1.4], 52], [E.sih + .8, [.3, 1.5, z + 3.3], [-.15, 1.75, z - 5], 54], [E.tam, [.3, 1.5, z + 3.3], [-.15, 1.8, z - 5], 54]]));
    else if (t < E.sonT - .15) setCam([[.75, .95, z - 2.9], [-.1, 1.12, z], 46]);
    else setCam(kf(t, [[E.sonT - .15, [.75, .2, -101.5], [0, .25, -100], 42], [E.sp + .3, [.7, .2, -101.45], [0, .4, -100], 42], [E.over + .3, [.5, .95, -103.6], [.05, 1.4, -100], 48]]), .004 * seg(s, 0, .05) * (1 - seg(s, .1, .4)), t);
    Wd.life(lt, -96); Wd.aim(0, z - 1, 7);
  } else { // cta: ıslak paçayla taşın fotoğrafını çekiyor
    setTile(...LAST, { rx: -.05, rz: .03, y: .004 }); mark(...LAST, RD, .55 + .3 * Math.sin(t * 5)); rig.position.set(tx(3) + .25, 0, -98.7);
    hero.update(P7, t, { wet: 1, phone: 1, nod: .32 * (1 - seg(t, E.sen - .3, E.sen)) , turn: 0 });
    setCam(kf(t, [[L.sceneStart, [-.9, 1.2, -102.9], [.12, 1.4, -98.9], 47], [L.sceneEnd, [-.35, 1.25, -102.6], [.12, 1.4, -98.9], 47]])); Wd.life(lt + 1, -78); Wd.aim(.2, -99, 6);
  }
}
export function flashAt(t) { return Math.max(0, .5 - Math.abs(t - .55) * 9) + Math.max(0, .5 - Math.abs(t - E.sp - .03) * 9); }
function renderAt(t) {
  t = clamp(t, 0, TL.total); const i = at(t), L = TL.lines[i];
  draw3D(L.id, t); gl.render(scene, cam); ctx.globalAlpha = 1; ctx.drawImage(gl.domElement, 0, 0, W, H);
  overlay(ctx, t, L.id, { TL, LN, E, project, W, H, CX, tx, tz, TIP, P6, hz: hero.update && 0 });
}
window.renderAt = renderAt;
export function init() {
  hero.G.visible = false; cut.visible = bd.visible = false; marks.forEach(m => m.visible = false); drops.visible = false; bub.forEach(b => b.visible = false); Wd.life(0, -20, 0); Wd.aim(0, -30, 14);
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(.05, 400, rt); cc.position.set(0, .7, -30); scene.add(cc); cc.update(gl, scene);
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromCubemap(rt.texture).texture; scene.environmentIntensity = .85; scene.remove(cc);
  // kesit arka planı: sokağın küçültülüp büyütülmüş (bulanık) karesi
  setCam([[.2, 1.5, -22], [-.5, 2.0, -32], 55]); gl.render(scene, cam); const a = document.createElement('canvas'); a.width = 27; a.height = 48; const x = a.getContext('2d'); x.imageSmoothingQuality = 'high'; const m = document.createElement('canvas'); m.width = 135; m.height = 240; const y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(gl.domElement, 0, 0, 135, 240); x.drawImage(m, 0, 0, 27, 48); const b = bdT.image; b.width = 540; b.height = 960; const z = b.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(a, 0, 0, 540, 960); bdT.needsUpdate = true;
  renderAt(0); return true;
}
