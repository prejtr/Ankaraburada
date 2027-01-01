// Yürüyen karakter: adım listesinden ayak, gövde ve kol hareketi (iki kemikli ters kinematik)
import { THREE, seg, ease, lerp, clamp, between, mesh, std, tex, rng } from './lib.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cyl = (a, b) => new THREE.CylinderGeometry(a, b, 1, 20);
function shoeGeo(y0, y1, sole) {
  const s = new THREE.Shape();
  if (sole) { s.moveTo(-.1, y0); s.lineTo(.17, y0); s.quadraticCurveTo(.2, y0 + .006, .197, y1); s.lineTo(-.108, y1); s.closePath(); }
  else { s.moveTo(-.095, y0); s.lineTo(.18, y0); s.quadraticCurveTo(.195, .055, .15, .066); s.quadraticCurveTo(.08, .078, .045, .115); s.lineTo(-.085, .122); s.quadraticCurveTo(-.108, .08, -.095, y0); }
  const w = sole ? .078 : .062, g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .012, bevelThickness: .016, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
}
let wetTex;
export function makeWalker({ coat = 0xd5322d, pants = 0xd9c49b, hair = 0x3a241a, skin = 0xe9b48d, shoe = 0xf6f6f2, umbrella = 0, bag = 0x24406b, scarf = 0, skirt = 0, longHair = 0, cane = 0 } = {}) {
  wetTex ||= tex(128, 256, (c, w, h) => {
    const r = rng(9); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(.15, 'rgba(70,52,34,0)'); g.addColorStop(.55, 'rgba(70,52,34,.8)'); g.addColorStop(1, 'rgba(60,44,28,.95)');
    c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(66,48,30,.85)';
    for (let i = 0; i < 90; i++) { c.beginPath(); c.ellipse(r() * w, h * (.05 + r() * .7), 1 + r() * 6, 2 + r() * 9, 0, 0, 7); c.fill(); }
  });
  const G = new THREE.Group(), M = { coat: std(coat, .75), pants: std(pants, .85), hair: std(hair, .6), skin: std(skin, .6), shoe: std(shoe, .45), sole: std(0xffffff, .5), dark: std(0x1c1c22, .5), bag: std(bag, .7), red: std(0xd5322d, .5) };
  const wetM = new THREE.MeshStandardMaterial({ map: wetTex, transparent: true, roughness: .25, depthWrite: false });
  const foot = ['L', 'R'].map(() => {
    const f = new THREE.Group(); G.add(f);
    mesh(shoeGeo(.012, .03, true), M.sole, 0, 0, 0, f); mesh(shoeGeo(.036, .1), M.shoe, 0, 0, 0, f);
    for (const z of [-.06, -.085, -.11]) { const l = mesh(new THREE.BoxGeometry(.05, .006, .008), M.dark, 0, .108 + (z + .06) * .75, z, f); l.rotation.x = -.5; }
    for (const s of [-1, 1]) { const k = mesh(new THREE.BoxGeometry(.004, .012, .09), M.red, s * .048, .066, -.03, f); k.rotation.x = .35; }
    return f;
  });
  const legs = [0, 1].map(() => ({ th: mesh(cyl(.088, .074), M.pants, 0, 0, 0, G), sh: mesh(cyl(.075, .07), M.pants, 0, 0, 0, G), wet: mesh(cyl(.0775, .0725), wetM, 0, 0, 0, G), kn: mesh(new THREE.SphereGeometry(.076, 18, 14), M.pants, 0, 0, 0, G) }));
  legs.forEach(l => { l.wet.castShadow = false; });
  const body = new THREE.Group(); G.add(body);
  mesh(new THREE.SphereGeometry(.15, 20, 14), M.pants, 0, 0, 0, body).scale.set(1.05, .75, .85);
  const torso = mesh(new THREE.CapsuleGeometry(.155, .3, 8, 24), M.coat, 0, .27, 0, body); torso.scale.z = .78;
  mesh(new THREE.TorusGeometry(.148, .022, 10, 28), M.coat, 0, .035, 0, body).rotation.x = Math.PI / 2;
  const hood = mesh(new THREE.TorusGeometry(.085, .04, 12, 24), M.coat, 0, .53, .02, body); hood.rotation.x = Math.PI / 2 + .25;
  if (bag) { const b = mesh(new THREE.CapsuleGeometry(.1, .18, 6, 16), M.bag, 0, .3, .17, body); b.scale.set(1.15, 1, .7); mesh(new THREE.CapsuleGeometry(.06, .1, 5, 12), M.bag, 0, .22, .235, body).rotation.z = Math.PI / 2; }
  const head = new THREE.Group(); head.position.set(0, .72, -.01); body.add(head);
  mesh(new THREE.SphereGeometry(.142, 28, 22), M.skin, 0, 0, 0, head).scale.set(.95, 1.08, .95);
  const H = mesh(new THREE.SphereGeometry(.153, 28, 20, 0, 7, 0, 1.75), M.hair, 0, .025, .018, head); H.rotation.x = .38; H.visible = !scarf;
  const r = rng(4); for (let i = 0; i < (scarf ? 0 : 16); i++) { const a = r() * 6.3, q = r() * .1; mesh(new THREE.SphereGeometry(.045 + r() * .02, 10, 8), M.hair, Math.cos(a) * q, .135 - q * .25, Math.sin(a) * q - .01, head); }
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(.028, 12, 10), M.skin, s * .135, -.005, 0, head);
    mesh(new THREE.SphereGeometry(.028, 14, 12), std(0xffffff, .3), s * .05, .012, -.118, head).scale.z = .5;
    mesh(new THREE.SphereGeometry(.015, 12, 10), M.dark, s * .05, .01, -.132, head);
  }
  const brow = [-1, 1].map(s => mesh(new THREE.CapsuleGeometry(.007, .034, 4, 8), M.hair, s * .05, .058, -.128, head)); brow.forEach(b => b.rotation.z = Math.PI / 2);
  mesh(new THREE.SphereGeometry(.018, 12, 10), M.skin, 0, -.02, -.14, head);
  const smile = mesh(new THREE.TorusGeometry(.034, .006, 8, 16, Math.PI), M.dark, 0, -.045, -.122, head); smile.rotation.z = Math.PI;
  const oh = mesh(new THREE.SphereGeometry(.027, 14, 12), M.dark, 0, -.07, -.114, head); oh.scale.z = .5;
  if (scarf) { const q = std(scarf, .8); const a = mesh(new THREE.SphereGeometry(.172, 28, 20, 0, 7, 0, 2.3), q, 0, .012, .02, head); a.rotation.x = .98; mesh(new THREE.SphereGeometry(.1, 18, 14), q, 0, -.165, .015, head).scale.set(1.15, .6, 1.05); }
  if (longHair) { const a = mesh(new THREE.CapsuleGeometry(.12, .2, 8, 18), M.hair, 0, -.1, .07, head); a.scale.z = .62; }
  const sk = skirt ? mesh(new THREE.CylinderGeometry(.16, .25, .62, 28), std(skirt, .9), 0, -.28, 0, body) : null;
  const stick = cane ? mesh(new THREE.CylinderGeometry(.013, .011, 1, 10), std(0x5a3520, .5), 0, 0, 0, G) : null;
  const arms = [0, 1].map(() => ({ up: mesh(cyl(.055, .048), M.coat, 0, 0, 0, G), lo: mesh(cyl(.05, .042), M.coat, 0, 0, 0, G), el: mesh(new THREE.SphereGeometry(.05, 14, 10), M.coat, 0, 0, 0, G), sh: mesh(new THREE.SphereGeometry(.057, 16, 12), M.coat, 0, 0, 0, G), ha: mesh(new THREE.SphereGeometry(.043, 14, 12), M.skin, 0, 0, 0, G) }));
  const phone = mesh(new THREE.BoxGeometry(.075, .15, .012), M.dark, 0, 0, 0, G); phone.visible = false;
  let um; if (umbrella) { um = new THREE.Group(); G.add(um); const c = mesh(new THREE.SphereGeometry(.55, 8, 6, 0, 7, 0, 1.05), std(umbrella, .5, { side: 2, flatShading: true }), 0, -.18, 0, um); c.scale.y = .75; mesh(new THREE.CylinderGeometry(.01, .01, .8), M.dark, 0, -.2, 0, um); }

  const footAt = (A, t) => {
    let i = -1; while (i + 1 < A.length && A[i + 1].t <= t) i++;
    const a = A[Math.max(0, i)], b = A[i + 1]; if (i < 0 || !b) return { x: a.x, z: a.z, y: 0, p: 0 };
    const D = Math.min(b.sw || .4, b.t - a.t), k = seg(t, b.t - D, b.t), e = ease(k);
    return { x: lerp(a.x, b.x, e), z: lerp(a.z, b.z, e), y: (b.h || .11) * Math.sin(Math.PI * Math.pow(k, .85)), p: k > 0 && k < 1 ? (-.55 * Math.sin(Math.PI * Math.min(1, k * 1.7)) * (k < .59) + .35 * Math.sin(Math.PI * seg(k, .5, 1))) : 0 };
  };
  const tmp = { hip: V(), kn: V(), an: V(), d: V(), pole: V() };
  function update(P, t, o = {}) {
    const F = [footAt(P.L, t), footAt(P.R, t)];
    let px = 0, pz = 0, n = 0; for (let k = -3; k <= 3; k++) { const a = footAt(P.L, t + k * .07), b = footAt(P.R, t + k * .07); px += (a.x + b.x) / 2; pz += (a.z + b.z) / 2; n++; } px /= n; pz /= n;
    let jy = 0, crouch = 0; for (const j of P.J || []) { const k = seg(t, j.a, j.b); jy += j.h * 4 * k * (1 - k); crouch += .12 * Math.sin(Math.PI * seg(t, j.a - .25, j.a)) + .12 * Math.sin(Math.PI * seg(t, j.b, j.b + .3)); }
    const spread = Math.abs(F[0].z - F[1].z), py = .885 - spread * spread * .12 - crouch + jy * 1.0;
    const lean = o.lean || 0;
    F.forEach((f, i) => {
      const s = i ? 1 : -1, y = f.y + jy; foot[i].position.set(f.x, y + (f.dy || 0), f.z); foot[i].rotation.set(f.p, s * -.08, 0);
      tmp.hip.set(px + s * .085, py, pz); tmp.an.set(f.x, y + .115 + Math.max(0, -f.p) * .07, f.z + .035 + Math.min(0, f.p) * -.0);
      tmp.d.subVectors(tmp.an, tmp.hip); const L = Math.min(tmp.d.length(), .859), a = L / 2, h = Math.sqrt(Math.max(0, .43 * .43 - a * a)); tmp.d.normalize();
      tmp.pole.set(0, 0, -1).addScaledVector(tmp.d, tmp.d.z).normalize();
      tmp.kn.copy(tmp.hip).addScaledVector(tmp.d, a).addScaledVector(tmp.pole, h);
      const l = legs[i]; between(l.th, tmp.kn, tmp.hip); between(l.sh, tmp.an, tmp.kn); between(l.wet, tmp.an, tmp.kn); l.kn.position.copy(tmp.kn);
    });
    wetM.opacity = o.wet || 0; legs.forEach(l => l.wet.visible = (o.wet || 0) > .01);
    body.position.set(px, py + .03, pz); body.rotation.set(-.04 - lean - (o.stoop || 0), 0, (F[0].y - F[1].y) * .2);
    head.rotation.set(-(o.nod || 0), o.turn || 0, 0);
    const sh = o.shock || 0, sad = o.sad || 0; smile.rotation.z = sad > .5 ? 0 : Math.PI; smile.position.y = sad > .5 ? -.09 : -.045; smile.position.z = sad > .5 ? -.131 : -.122; smile.scale.setScalar(sad > .5 ? .8 : 1); smile.visible = sh < .5; oh.visible = sh >= .5; brow.forEach((b, i) => { b.position.y = .058 + sh * .022 + sad * .006; b.rotation.z = Math.PI / 2 + (i ? -1 : 1) * (sh * .3 + sad * .38); });
    arms.forEach((A, i) => {
      const s = i ? 1 : -1, sw = clamp((F[1 - i].z - pz) * 1.3, -.5, .5), S = V(px + s * .19, py + .46, pz - Math.sin(lean) * .4), up = o.armsUp || 0, ph = (i && o.phone) || 0;
      const E0 = V(px + s * .25, py + .22, pz + sw * .45), H0 = V(px + s * .24, py + .04 + Math.max(0, -sw) * .25, pz + sw - .08);
      const E1 = V(px + s * .36, py + .62, pz), H1 = V(px + s * .33 + Math.sin(t * 13 + i) * .03, py + .88, pz - .04);
      const E2 = V(px + .22, py + .28, pz - .18), H2 = V(px + .07, py + .42, pz - .36);
      if (o.push) { E0.set(px + s * .22, py + .2, pz - .14); H0.set(px + s * .17, py + .12, pz - .4); }
      const tip = i && stick ? footAt(P.C, t) : null; if (tip) { E0.set(px + .24, py + .2, pz - .05); H0.set(px + .24, py + .02, pz - .24); }
      const Ue = i && umbrella ? V(px + .24, py + .2, pz - .08) : null, Uh = Ue && V(px + .2, py + .42, pz - .2);
      const E = Ue || E0.lerp(E1, up).lerp(E2, ph), Hh = Uh || H0.lerp(H1, up).lerp(H2, ph);
      between(A.up, E, S); between(A.lo, Hh, E); A.el.position.copy(E); A.sh.position.copy(S); if (tip) between(stick, V(tip.x, tip.y, tip.z), V(Hh.x, Hh.y + .03, Hh.z)); A.ha.position.copy(Hh);
      if (i) { phone.visible = ph > .6; phone.position.set(Hh.x, Hh.y + .06, Hh.z - .03); phone.rotation.x = -.5; if (um) um.position.set(Hh.x, Hh.y + .62, Hh.z); }
    });
    return { x: px, y: py, z: pz, F };
  }
  return { G, head, body, update };
}
// Düz yürüyüş adımları üretir
export function steps(t0, z0, n, { T = .5, S = .62, x = () => 0, first = 0 } = {}) {
  const P = { L: [{ t: -99, x: x(z0) - .09, z: z0 }], R: [{ t: -99, x: x(z0) + .09, z: z0 }], J: [] };
  for (let i = 0; i < n; i++) { const z = z0 - S * (i + .5), s = (i + first) % 2; (s ? P.R : P.L).push({ t: t0 + T * (i + 1), x: x(z) + (s ? .09 : -.09), z }); }
  return P;
}
