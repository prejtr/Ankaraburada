// Sahne akışı: renderAt(t) her kareyi yalnızca zamana göre çizer (önizleme ve MP4 aynı kareler)
import { THREE, between, seg, ease, lerp, clamp, back, kf, mesh, std, tex, rng } from './lib.js';
import { makeWalker, steps } from './walker.js';
import * as Wd from './world.js';
import { overlay } from './overlay.js';
const { scene, tx, tz, setTile, TS } = Wd;
export const W = 1080, H = 1920;
const TL = window.TL, LN = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const w = (id, s) => LN[id].words.find(x => x.w.startsWith(s)).s;
export const E = { ayak: w('sabah', 'Ayakkabın') - .1, kir: w('tas', 'Hangisinin'), su: w('tas', 'su'), bas: w('bas', 'oynuyor'), gun: w('sonra', 'Ve'), teyze: w('empati', 'teyzeyi'), bebek: w('empati', 'Bebek') - .15, anne: w('empati', 'anneyi'), nerede: w('cta', 'En'), yaz: w('cta', 'yorumlara') };
const cv = document.getElementById('cv'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
window.setScale = s => gl.setSize(Math.round(W * s), Math.round(H * s), false); setScale(1);
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08;
const cam = new THREE.PerspectiveCamera(45, W / H, .03, 420);
const hero = makeWalker(); const rig = new THREE.Group(); rig.add(hero.G); scene.add(rig);

// --- su fışkırması ---
const NP = 900, dropM = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: .02, metalness: 0, transparent: true, opacity: .58, envMapIntensity: 2.6, emissive: 0xb09a78, emissiveIntensity: .3, depthWrite: false });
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
// --- kesit seti (x=200) ---
const CX = 200, cut = new THREE.Group(); cut.position.set(CX, 0, 0); scene.add(cut);
const soil = (base, n, s) => tex(512, 256, (c, a, b) => { c.fillStyle = base; c.fillRect(0, 0, a, b); const r = rng(s); for (let i = 0; i < n; i++) { const v = r(); c.fillStyle = v < .5 ? `rgba(40,24,12,${r() * .35})` : `rgba(255,230,190,${r() * .28})`; c.beginPath(); c.ellipse(r() * a, r() * b, 1 + r() * 5, 1 + r() * 4, r() * 3, 0, 7); c.fill(); } });
const sand = std(0xffffff, .95, { map: soil('#c59a62', 1800, 2) }), earth = std(0xffffff, 1, { map: soil('#6e4a30', 1400, 8) }), conc = std(0xffffff, .9, { map: soil('#8d8b86', 1600, 5) });
mesh(new THREE.BoxGeometry(5, .5, 2.6), earth, 0, -.77, -1.3, cut); mesh(new THREE.BoxGeometry(5, .09, 2.6), conc, 0, -.475, -1.3, cut);
for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(2.24, .37, 2.6), sand, s * 1.38, -.245, -1.3, cut);
mesh(new THREE.BoxGeometry(.56, .37, 2.05), sand, 0, -.245, -1.575, cut);
const poolM = new THREE.MeshStandardMaterial({ color: 0x56716f, roughness: .05, metalness: .1, transparent: true, opacity: .84, envMapIntensity: 1.8, emissive: 0x1d2f2e, emissiveIntensity: .5 });
const pool = mesh(new THREE.BoxGeometry(.535, 1, .54), poolM, 0, -.3, -.277, cut);
const cutT = []; for (let i = -4; i <= 4; i++) for (let k = 0; k < 5; k++) { const m = mesh(Wd.tileGeo, Wd.tileMat, i * TS, 0, -.25 - k * TS, cut); if (!i && !k) cutT.push(m); }
const loose = cutT[0];
const bdT = new THREE.CanvasTexture(document.createElement('canvas')); bdT.colorSpace = THREE.SRGBColorSpace;
const bd = mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ map: bdT, toneMapped: false, fog: false }), CX, 2.2, -5.2, scene); bd.castShadow = bd.receiveShadow = false;
// --- teyze, anne, bebek arabası ---
const teyze = makeWalker({ coat: 0x7d4f63, pants: 0x3a3438, hair: 0x9a9490, shoe: 0x2b2422, bag: 0, scarf: 0x3f6f8c, skirt: 0x4a4250, cane: 1 }), anne = makeWalker({ coat: 0x2f7f86, pants: 0x3f5878, hair: 0x4a2a1a, bag: 0, longHair: 1 });
scene.add(teyze.G, anne.G); teyze.G.scale.setScalar(.92);
const pus = new THREE.Group(); scene.add(pus); { const fr = std(0x2b2e34, .4, { metalness: .4 }), fb = std(0x3c6ea5, .8), rub = std(0x1b1c1f, .8), rod = (x0, y0, z0, x1, y1, z1) => { const m = mesh(new THREE.CylinderGeometry(.013, .013, 1, 10), fr, 0, 0, 0, pus); between(m, new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); };
  for (const x of [-.19, .19]) { rod(x, .1, -.34, x * .95, .98, .36); rod(x, .1, .26, x, .58, -.02); for (const z of [-.34, .26]) mesh(new THREE.CylinderGeometry(.1, .1, .045, 24).rotateZ(Math.PI / 2), rub, x * 1.12, .1, z, pus); }
  rod(-.19, .98, .36, .19, .98, .36); rod(-.19, .1, .26, .19, .1, .26); rod(-.19, .1, -.34, .19, .1, -.34);
  const bs = mesh(new THREE.CapsuleGeometry(.17, .3, 8, 20).rotateX(Math.PI / 2), fb, 0, .52, -.08, pus); bs.scale.y = .7; mesh(new THREE.SphereGeometry(.215, 24, 16, 0, Math.PI * 2, 0, 1.45), fb, 0, .66, .08, pus).rotation.x = .45;
  mesh(new THREE.SphereGeometry(.09, 20, 16), std(0xf0c3a0, .6), 0, .7, -.07, pus); mesh(new THREE.SphereGeometry(.096, 20, 14, 0, 7, 0, 1.3), std(0xf2b93b, .9), 0, .715, -.055, pus).rotation.x = .3; for (const q of [-1, 1]) mesh(new THREE.SphereGeometry(.011, 10, 8), fr, q * .033, .705, -.157, pus); mesh(new THREE.CapsuleGeometry(.13, .2, 6, 16).rotateX(Math.PI / 2), std(0xfbe3c0, .9), 0, .6, -.2, pus).scale.y = .55; }

// --- yürüyüşler ---
const HT = [3, 12], TT = [3, 126], AT = [3, 146], ST = [3, 196];
const P1 = { L: [{ t: -9, x: tx(3) - .05, z: -5.35 }, { t: 1.45, x: tx(3) - .12, z: -6.0 }], R: [{ t: -9, x: tx(3) + .12, z: -4.72 }, { t: .5, x: tx(3) + .06, z: -5.98, h: .13 }], J: [] };
const P2 = steps(LN.sabah.sceneStart - 1, -11, 16, { T: .48, S: .6, x: z => tx(2) + .2 }), P2b = steps(LN.tas.sceneStart - .8, -36, 12, { T: .52, S: .55, x: () => -.15 });
const P3 = { L: [{ t: -9, x: .33, z: .95 }, { t: E.bas - .62, x: .36, z: .36, h: .13 }], R: [{ t: -9, x: .16, z: .62 }, { t: E.bas, x: .25, z: -.06, h: .13 }], J: [] };
const P4 = { L: [{ t: -9, x: -.11, z: 0 }], R: [{ t: -9, x: .13, z: .03 }], J: [] }; for (let i = 0; i < 5; i++) P4.R.push({ t: LN.sonra.start + .25 + i * .3, x: .13 + (i % 2 ? .04 : -.01), z: .03 - (i % 2 ? .1 : 0), h: .1, sw: .28 });
const P5 = steps(E.teyze - 4 * .62, tz(TT[1]) + 4 * .3 + .55, 4, { T: .62, S: .3, x: () => tx(3) - .22 }); P5.C = [{ t: -99, x: tx(3) + .02, z: tz(TT[1]) + 1.2 }, { t: E.teyze - 1.5, x: tx(3) + .02, z: tz(TT[1]) + .62, sw: .5 }, { t: E.teyze, x: tx(3) + .02, z: tz(TT[1]) - .1, sw: .5 }];
const P6 = steps(E.anne - 6 * .46, tz(AT[1]) + 1.15 + 6 * .5, 6, { T: .46, S: .5, x: () => tx(3) });
const PW = steps(LN.yere.sceneStart - 1.2, 0, 24, { T: .55, S: .56 }), P7 = { L: [{ t: -9, x: -.13, z: 0 }], R: [{ t: -9, x: .12, z: .04 }], J: [] };
const touched = [HT, TT, AT, ST];

const at = t => TL.lines.findIndex(l => t < l.sceneEnd) < 0 ? TL.lines.length - 1 : TL.lines.findIndex(l => t < l.sceneEnd);
const slow = (t, a, b, r) => t < a ? t : t < b ? a + (t - a) * r : a + (b - a) * r + (t - b); // ağır çekim
const pr = new THREE.Vector3();
function project(x, y, z) { pr.set(x, y, z).project(cam); return [(pr.x + 1) / 2 * W, (1 - pr.y) / 2 * H]; }
function setCam([p, l, f], sk = 0, t = 0) { cam.fov = f; cam.position.set(p[0] + Math.sin(t * 71) * sk, p[1] + Math.sin(t * 93) * sk, p[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
const shake = (s, a = .004) => a * seg(s, 0, .05) * (1 - seg(s, .1, .45));
function draw3D(id, t) {
  const L = LN[id], lt = t - L.sceneStart; drops.visible = false; hero.G.visible = hero.body.visible = true; rig.position.set(0, 0, 0); rig.rotation.y = 0; cut.visible = bd.visible = teyze.G.visible = anne.G.visible = pus.visible = false; touched.forEach(a => setTile(...a));
  if (id === 'hook') {
    const T = slow(t, .58, 2.1, .32), s = T - .5, a = wob(s, .17); setTile(...HT, { rx: -a, rz: a * .25, y: -Math.abs(a) * .05 });
    hero.update(P1, T, { wet: seg(T, .62, .95), shock: seg(T, .6, .7) * (1 - seg(t, 2.9, 3.1)), sad: +(t > 3), nod: seg(T, .6, .8) * .5 });
    splash(s - .03, { x: tx(3) + .04, y: .01, z: tz(HT[1]) - .25, ex: 1, ez: 0, ox: 0, oz: -.55, pw: 1.0 });
    setCam(kf(t, [[0, [.62, .17, -7.15], [-.18, .3, -5.95], 42], [1.9, [.78, .2, -7.3], [-.2, .42, -5.95], 44], [3.1, [.7, 1.0, -8.5], [-.25, 1.05, -5.95], 46], [4.4, [.65, 1.05, -8.3], [-.25, 1.1, -5.95], 46]]), shake(t - .5), t);
    Wd.life(lt, -14); Wd.aim(-.2, -6.5, 6);
  } else if (id === 'sabah') {
    const h = hero.update(P2, t), z = h.z, k = seg(t, L.sceneStart, L.sceneEnd);
    if (t < E.ayak) setCam([[h.x + .85 - k * .3, 1.35, z - 2.9], [h.x, 1.22, z], 46]);
    else { const q = ease(seg(t, E.ayak + .55, E.ayak + 1.5)); setCam([[h.x + .95, lerp(.22, .75, q), z - lerp(1.0, 1.35, q)], [h.x, lerp(.2, .62, q), z - .05], 46]); }
    Wd.life(lt + 1, -4); Wd.aim(0, z - .5, 6);
  } else if (id === 'tas' && t < E.kir - .1) { // kendi gözünden: yere bakarak yürümek
    hero.body.visible = false; const h = hero.update(P2b, t), b = Math.sin(t * Math.PI / .52) * .012;
    setCam([[h.x + b, 1.66 + Math.abs(b), h.z - .2], [h.x + b * 2, 0, h.z - .95], 62]); Wd.life(lt, -44, 0); Wd.aim(0, h.z - .5, 4);
  } else if (id === 'tas' || id === 'bas') { // kesit
    cut.visible = bd.visible = true; const T = slow(t, E.bas + .24, E.bas + 2.4, .22), s = T - E.bas, a = wob(s, .16);
    loose.rotation.set(0, 0, -a); loose.position.set(0, -Math.abs(a) * .1, -.25);
    const lv = lerp(.06, .22, ease(seg(t, E.kir + .2, E.su + .4))) - .05 * ease(seg(s, .05, .4)); pool.scale.y = Math.max(.001, lv); pool.position.y = -.43 + lv / 2; pool.rotation.z = Math.sin(t * 5) * .012;
    rig.position.set(CX, 0, 0); rig.rotation.y = -Math.PI / 2;
    hero.G.visible = id === 'bas'; if (hero.G.visible) hero.update(P3, T, { wet: seg(s, .18, .6), shock: seg(s, .2, .3), nod: .4 * seg(s, .2, .4), lean: -.1 * seg(s, .2, .5) });
    if (t > E.bas) splash(s - .09, { x: CX, y: .01, z: -.03, ex: 1, ez: 0, ox: 0, oz: .1, pw: 1.12 });
    setCam(kf(t, [[E.kir - .1, [CX + .5, .55, 2.3], [CX, -.05, -.2], 42], [E.kir + 1.2, [CX + .12, .16, 1.72], [CX, -.12, -.2], 42], [LN.bas.sceneStart - .3, [CX + .1, .2, 1.85], [CX, -.08, -.2], 42], [E.bas, [CX + .05, .45, 2.35], [CX - .02, .3, -.2], 44], [E.bas + 1.4, [CX - .1, .6, 2.75], [CX - .05, .62, -.2], 45], [E.bas + 3.2, [CX - .2, .85, 3.4], [CX, .78, -.2], 46]]), shake(s), t);
    Wd.aim(CX, .8, 4);
  } else if (id === 'sonra') { // ıslak paça, sonra yüz
    rig.position.set(-.2, 0, -52); const up = seg(t, E.gun - .7, E.gun + .3);
    hero.update(P4, t, { wet: 1, sad: 1, nod: .5 - .5 * ease(seg(t, E.gun + .2, E.gun + .9)) });
    setCam(kf(t, [[L.sceneStart, [.55, .3, -53.25], [-.18, .24, -52], 44], [E.gun - .7, [.45, .34, -53.3], [-.18, .28, -52], 44], [E.gun + .3, [.35, 1.35, -54.1], [-.18, 1.28, -52], 42], [L.sceneEnd, [.3, 1.4, -53.9], [-.18, 1.32, -52], 42]]));
    Wd.life(lt + 1, -38); Wd.aim(-.2, -52, 5);
  } else if (id === 'empati') {
    hero.G.visible = false;
    if (t < E.bebek) {
      const s = t - E.teyze, a = wob(s, .12), z = tz(TT[1]); setTile(...TT, { rx: -a, rz: a * .3, y: 0 }); teyze.G.visible = true;
      // ölçek .92: konumu taşa göre düzelt
      teyze.G.position.set(tx(3) * .08, 0, z * .08); teyze.update(P5, t, { stoop: .2, nod: -.05, sad: 1, shock: seg(s, .1, .25) * (1 - seg(s, .9, 1)) });
      splash(s * .75 - .03, { x: tx(3) + .1, y: .01, z: z - .25, ex: 1, ez: 0, ox: 0, oz: -.3, pw: .62 });
      setCam(kf(t, [[L.sceneStart, [1.0, 1.15, z - 2.9], [-.3, .78, z + .7], 46], [E.bebek, [.7, .9, z - 2.5], [-.28, .6, z + .4], 47]])); Wd.life(lt, z + 8, 0); Wd.aim(0, z, 5);
    } else {
      const s = t - E.anne, a = wob(s, .12), z = tz(AT[1]); setTile(...AT, { rx: -a, rz: a * .3, y: 0 }); anne.G.visible = pus.visible = true;
      const h = anne.update(P6, t, { push: 1, sad: 1, shock: seg(s, .1, .25), nod: .2 }); pus.position.set(h.x, .03 * Math.sin(Math.PI * seg(s, -.05, .25)), h.z - .78); pus.rotation.x = -.09 * Math.sin(Math.PI * seg(s, -.05, .4)) - .035 * seg(s, .1, .4);
      splash(s * .75 - .03, { x: tx(3) + .1, y: .01, z: z - .25, ex: 1, ez: 0, ox: 0, oz: -.3, pw: .68 });
      setCam(kf(t, [[E.bebek, [1.5, 1.2, z - 2.9], [-.2, .7, z + 1.0], 47], [L.sceneEnd, [1.15, 1.0, z - 2.5], [-.22, .6, z + .55], 48]])); Wd.life(lt, z - 2, 0); Wd.aim(0, z + .3, 5);
    }
  } else if (id === 'yere') { // herkes yere bakarak yürüyor
    Wd.life(lt, -94, 0); const A = [[Wd.people[0], -1.35, -103, 0], [Wd.people[1], .1, -104.6, .21], [Wd.people[2], 1.15, -102.4, .37], [anne, -.75, -107, .1]];
    A.forEach(([p, x, z, o]) => { p.G.visible = true; p.G.position.set(x, 0, z); p.G.rotation.y = Math.PI; p.update(PW, t + o, { nod: .5, sad: 1 }); });
    rig.position.set(-.45, 0, -101.3); rig.rotation.y = Math.PI; hero.update(PW, t + .3, { nod: .5, sad: 1, wet: 1 });
    setCam(kf(t, [[L.sceneStart, [.3, 1.5, -92.2], [-.1, 1.45, -101], 48], [L.sceneEnd, [.15, 1.15, -92.6], [-.1, 1.25, -101], 48]])); Wd.aim(0, -99, 7);
  } else { // soru
    setTile(...ST, { rx: -.05, rz: .03, y: .004 }); rig.position.set(tx(3) + .25, 0, -98.7);
    hero.update(P7, t, { wet: 1, sad: +(t < E.yaz - .2), nod: .45 * (1 - ease(seg(t, L.start + .3, L.start + .9))) });
    setCam(kf(t, [[L.sceneStart, [-.9, 1.2, -102.7], [.12, 1.35, -98.9], 46], [L.sceneEnd, [-.35, 1.25, -102.1], [.12, 1.35, -98.9], 46]])); Wd.life(lt + 1, -78); Wd.aim(.2, -99, 6);
  }
  if (id !== 'yere') anne.G.rotation.y = 0, anne.G.position.set(0, 0, 0);
}
function renderAt(t) {
  t = clamp(t, 0, TL.total); const i = at(t), L = TL.lines[i];
  draw3D(L.id, t); gl.render(scene, cam); ctx.globalAlpha = 1; ctx.drawImage(gl.domElement, 0, 0, W, H);
  overlay(ctx, t, L.id, { TL, LN, E, project, W, H, CX });
}
window.renderAt = renderAt;
export function init() {
  hero.G.visible = false; cut.visible = bd.visible = false; drops.visible = false; teyze.G.visible = anne.G.visible = pus.visible = false; Wd.life(0, -20, 0); Wd.aim(0, -30, 14);
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(.05, 400, rt); cc.position.set(0, .7, -30); scene.add(cc); cc.update(gl, scene);
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromCubemap(rt.texture).texture; scene.environmentIntensity = .85; scene.remove(cc);
  // kesit arka planı: sokağın küçültülüp büyütülmüş (bulanık) karesi
  setCam([[.2, 1.5, -22], [-.5, 2.0, -32], 55]); gl.render(scene, cam); const a = document.createElement('canvas'); a.width = 27; a.height = 48; const x = a.getContext('2d'); x.imageSmoothingQuality = 'high'; const m = document.createElement('canvas'); m.width = 135; m.height = 240; const y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(gl.domElement, 0, 0, 135, 240); x.drawImage(m, 0, 0, 27, 48); const b = bdT.image; b.width = 540; b.height = 960; const z = b.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(a, 0, 0, 540, 960); bdT.needsUpdate = true;
  renderAt(0); return true;
}
