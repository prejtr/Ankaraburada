// Yağmur sonrası Kızılay kaldırımı: taşlar, dükkânlar, yol, Sıhhiye sonu
import { THREE, rng, tex, std, mesh, clamp } from './lib.js';
import { makeWalker, steps } from './walker.js';
export const TS = .5, NI = 8, J0 = -14, J1 = 250;
export const tx = i => (i - 3.5) * TS, tz = j => -j * TS;
const R = rng(77);
export const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe9b98f, 28, 120);
// gökyüzü
mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: 1, fog: false, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 p;void main(){vec3 n=normalize(p);float h=n.y;vec3 a=vec3(1.,.62,.33),b=vec3(.62,.55,.62),c=vec3(.13,.24,.42);vec3 k=mix(a,b,smoothstep(0.,.22,h));k=mix(k,c,smoothstep(.15,.7,h));float s=sin(n.x*9.+h*22.)*sin(n.z*7.-h*31.);k+=vec3(.10,.05,.03)*smoothstep(.1,.9,s)*smoothstep(.04,.2,h);gl_FragColor=vec4(k,1.);}' }), 0, 0, 0, scene).castShadow = false;
scene.add(new THREE.HemisphereLight(0xbcd0ee, 0x8a6a50, .9));
export const sun = new THREE.DirectionalLight(0xffc48a, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 50 }); scene.add(sun, sun.target);
export function aim(x, z, r = 7) { sun.target.position.set(x, 0, z); sun.position.set(x + 9, 13, z + 8); const c = sun.shadow.camera; if (c.right !== r) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.updateProjectionMatrix(); } }
// granit
const granite = (base, dark) => tex(256, 256, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 9000; i++) { const v = r(); c.fillStyle = v < .45 ? `rgba(40,42,48,${r() * .3})` : `rgba(255,250,240,${r() * .28})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h, g = c.createRadialGradient(x, y, 0, x, y, 60); g.addColorStop(0, 'rgba(30,32,38,.16)'); g.addColorStop(1, 'rgba(30,32,38,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  if (dark) return; });
const wetRough = tex(256, 256, (c, w, h) => { c.fillStyle = 'rgb(0,120,0)'; c.fillRect(0, 0, w, h); const r = rng(12); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 20 + r() * 60, g = c.createRadialGradient(x, y, 0, x, y, q); const v = r() < .5 ? 30 : 200; g.addColorStop(0, `rgba(0,${v},0,.7)`); g.addColorStop(1, `rgba(0,${v},0,0)`); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
wetRough.colorSpace = THREE.NoColorSpace;
const sh = new THREE.Shape(); { const a = TS / 2 - .018; sh.moveTo(-a, -a); sh.lineTo(a, -a); sh.lineTo(a, a); sh.lineTo(-a, a); sh.closePath(); }
export const tileGeo = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 });
tileGeo.rotateX(-Math.PI / 2); tileGeo.translate(0, -.06, 0);
{ const p = tileGeo.attributes.position, u = tileGeo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / TS + .5, p.getZ(i) / TS + .5 + (p.getY(i) < -.02 ? p.getY(i) : 0)); }
export const tileMat = new THREE.MeshStandardMaterial({ map: granite('#a3a5a8'), roughnessMap: wetRough, roughness: 1, metalness: .05, envMapIntensity: 1.15 });
const N = NI * (J1 - J0), tiles = new THREE.InstancedMesh(tileGeo, tileMat, N); tiles.receiveShadow = true; tiles.castShadow = true; tiles.frustumCulled = false; scene.add(tiles);
const o3 = new THREE.Object3D(), base = []; const col = new THREE.Color();
for (let j = J0, n = 0; j < J1; j++) for (let i = 0; i < NI; i++, n++) {
  const b = { x: tx(i), y: (R() - .5) * .005, z: tz(j), rx: (R() - .5) * .012, rz: (R() - .5) * .012 }; base.push(b);
  const v = .8 + R() * .3; if (i === 6) col.setRGB(1.35 * v, 1.0 * v, .22 * v); else col.setRGB(v, v * .985, v * .96); tiles.setColorAt(n, col);
}
export function setTile(i, j, tilt) { // tilt: {rx,rz,y}
  const n = (j - J0) * NI + i, b = base[n]; o3.position.set(b.x, b.y + (tilt ? tilt.y || 0 : 0), b.z); o3.rotation.set(tilt ? tilt.rx : b.rx, 0, tilt ? tilt.rz : b.rz); o3.updateMatrix(); tiles.setMatrixAt(n, o3.matrix); tiles.instanceMatrix.needsUpdate = true;
}
for (let j = J0; j < J1; j++) for (let i = 0; i < NI; i++) setTile(i, j);
// kabartmalı sarı şerit
{ const g = new THREE.CapsuleGeometry(.016, .36, 3, 8); g.rotateX(Math.PI / 2); const m = new THREE.InstancedMesh(g, std(0xe0aa2a, .4), (J1 - J0) * 4); let n = 0; for (let j = J0; j < J1; j++) for (let k = 0; k < 4; k++) { o3.position.set(tx(6) + (k - 1.5) * .105, 0, tz(j)); o3.rotation.set(0, 0, 0); o3.updateMatrix(); m.setMatrixAt(n++, o3.matrix); } m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
const LEN = (J1 - J0) * TS, MID = -(J0 + J1) / 2 * TS + .25;
mesh(new THREE.BoxGeometry(5.2, .2, LEN), std(0x2c2a2a, .35), 0, -.165, MID, scene); // taş altı harç
mesh(new THREE.BoxGeometry(.18, .24, LEN), std(0xc9c6bf, .5), 2.11, -.115, MID, scene); // bordür
const asp = tex(256, 256, (c, w, h) => { c.fillStyle = '#3c3e44'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 6000; i++) { c.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '190,195,205'},${r() * .25})`; c.fillRect(r() * w, r() * h, 2, 2); } }, [6, 60]);
mesh(new THREE.PlaneGeometry(13, LEN + 200).rotateX(-Math.PI / 2), std(0xffffff, .22, { map: asp, envMapIntensity: 1.2 }), 8.7, -.16, MID - 60, scene);
for (let k = 0; k < 40; k++) mesh(new THREE.PlaneGeometry(.14, 2.2).rotateX(-Math.PI / 2), std(0xf2f0e6, .4), 8.7, -.15, 4 - k * 5, scene);
mesh(new THREE.PlaneGeometry(40, 260).rotateX(-Math.PI / 2), std(0x8b8a88, .4), -8, -.1, -185 + 12, scene);
mesh(new THREE.PlaneGeometry(5, LEN).rotateX(-Math.PI / 2), std(0x8d8b88, .3, { map: tileMat.map }), 17.6, -.05, MID, scene);
// su birikintileri
const pud = new THREE.MeshStandardMaterial({ color: 0x59606a, roughness: .03, metalness: .55, transparent: true, opacity: .62, envMapIntensity: 1.6, depthWrite: false });
export function puddle(x, z, r, par = scene) { const s = new THREE.Shape(), q = rng(Math.abs(x * 91 + z * 37) | 0), a0 = q() * 6, K = 40; for (let i = 0; i <= K; i++) { const a = i / K * Math.PI * 2, k = r * (1 + .22 * Math.sin(a * 2 + a0) + .12 * Math.sin(a * 5 + a0 * 2)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k * 1.25, Math.sin(a) * k); } const m = mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), pud, x, .009, z, par); m.castShadow = false; return m; }
for (let k = 0; k < 46; k++) puddle(-1.7 + R() * 2.6, 2 - k * 2.6, .1 + R() * .28);
// binalar
const facade = (wall, win, s) => tex(512, 512, (c, w, h) => { c.fillStyle = wall; c.fillRect(0, 0, w, h); const r = rng(s), cw = w / 5, ch = h / 4; for (let y = 0; y < 4; y++) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, y * ch + ch - 8, w, 8); for (let x = 0; x < 5; x++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x * cw + 14, y * ch + 20, cw - 28, ch - 46); const lit = r() < .35; c.fillStyle = lit ? '#ffd58c' : win; c.fillRect(x * cw + 18, y * ch + 24, cw - 36, ch - 54); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x * cw + 18, y * ch + 24, (cw - 36) / 2 - 2, ch - 54); if (r() < .3) { c.fillStyle = '#d8d8d4'; c.fillRect(x * cw + cw - 42, y * ch + ch - 30, 30, 20); } } } });
const F = [['#d9c8ab', '#46566a', 1], ['#b9a08a', '#3c4a5e', 2], ['#e6ddcf', '#50637a', 3], ['#a8b0b4', '#35485e', 4], ['#cf9f7c', '#3d4b60', 5]].map(a => std(0xffffff, .8, { map: facade(...a) }));
const roof = std(0x6d6660, .9);
function building(x, z, w, d, h, m) { const g = new THREE.BoxGeometry(d, h, w), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(w / 8)), u.getY(i) * h / 12); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; mesh(g, [m, m, roof, roof, m, m], x, h / 2 + 3.2, z, scene); }
const sign = (txt, bg, fg) => tex(512, 96, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = '800 66px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 6); });
const shopIn = s => tex(512, 320, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe9b8'); g.addColorStop(1, '#e7a257'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(s); for (let y = 0; y < 3; y++) { c.fillStyle = '#8a5a35'; c.fillRect(20, 100 + y * 75, w - 200, 9); for (let x = 30; x < w - 200; x += 26) { c.fillStyle = `hsl(${r() * 360},50%,${45 + r() * 25}%)`; const k = 20 + r() * 36; c.fillRect(x, 100 + y * 75 - k, 20, k); } } c.fillStyle = '#6b4a3a'; c.fillRect(w - 160, 40, 130, h); c.fillStyle = '#ffdf9f'; c.fillRect(w - 148, 54, 106, h); c.fillStyle = '#3b3330'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h); c.fillRect(w - 178, 0, 8, h); });
const SH = [['SİMİT', '#c8271f', '#fff'], ['ECZANE', '#f4f4f0', '#c8271f'], ['KİTAP', '#1f4a6b', '#ffe7b0'], ['DÖNER', '#e8a21c', '#3a1a10'], ['ÇİÇEK', '#2f6b43', '#fff'], ['KAHVE', '#4b2d20', '#ffe2b8'], ['BÜFE', '#245aa0', '#fff'], ['TERZİ', '#6d2f55', '#fff']];
const IN = [1, 2, 3].map(s => new THREE.MeshStandardMaterial({ map: shopIn(s), emissiveMap: shopIn(s), emissive: 0xffffff, emissiveIntensity: .75, roughness: .15 }));
const aw = [0xd5322d, 0xf3ead8, 0x2d6a8a, 0xe2a52a].map(c => std(c, .8));
for (let k = 0, z = 8; z > -104; k++, z -= 5) {
  const S = SH[k % SH.length]; mesh(new THREE.BoxGeometry(.3, 3.4, 5), std(0x574c46, .6), -2.6, 1.55, z, scene);
  const p = mesh(new THREE.PlaneGeometry(4.4, 2.5).rotateY(Math.PI / 2), IN[k % 3], -2.44, 1.3, z, scene); p.castShadow = false;
  const st = sign(...S), sg = mesh(new THREE.BoxGeometry(.14, .62, 4.5), [new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: .45 }), ...Array(5).fill(std(0x333333))], -2.4, 2.95, z, scene);
  if (k % 2) { const a = mesh(new THREE.BoxGeometry(1.0, .05, 4.5), aw[k % 4], -1.98, 2.48, z, scene); a.rotation.z = -.28; }
}
for (let k = 0, z = 6; z > -100; k++) { const w = 9 + R() * 5; building(-7.6, z - w / 2 + 4, w - .15, 10, 12 + R() * 9, F[k % 5]); z -= w; }
for (let k = 0, z = 16; z > -180; k++) { const w = 10 + R() * 7; building(25, z - w / 2, w - .2, 10, 11 + R() * 14, F[(k + 2) % 5]); mesh(new THREE.BoxGeometry(10, 3.4, w), std(0xa77f55, .5, { emissive: 0xc98238, emissiveIntensity: .35 }), 25, 1.5, z - w / 2, scene); z -= w; }
// ağaç, lamba
const bark = std(0x5b4636, .9), leaf = [0xc77a2b, 0xb5902f, 0x8d8a35].map(c => std(c, .85));
const lampM = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffcf86, emissiveIntensity: 2.2 }), iron = std(0x1e2226, .4, { metalness: .5 });
for (let k = 0; k < 13; k++) {
  const z = 2 - k * 8.4, g = new THREE.Group(); g.position.set(1.72, 0, z); if (k < 11) scene.add(g);
  mesh(new THREE.BoxGeometry(.62, .03, .62), std(0x4a3a2c, 1), 0, .01, 0, g); mesh(new THREE.CylinderGeometry(.06, .1, 2.6, 10), bark, 0, 1.3, 0, g);
  for (let i = 0; i < 9; i++) mesh(new THREE.IcosahedronGeometry(.5 + R() * .35, 1), leaf[(R() * 3) | 0], (R() - .3) * 1.5, 2.9 + R() * 1.3, (R() - .5) * 1.7, g);
  const l = new THREE.Group(); l.position.set(1.8, 0, z - 4.2); scene.add(l); mesh(new THREE.CylinderGeometry(.045, .07, 4, 12), iron, 0, 2, 0, l); mesh(new THREE.CylinderGeometry(.12, .15, .5, 12), iron, 0, .25, 0, l); mesh(new THREE.CapsuleGeometry(.03, .9, 4, 8), iron, 0, 3.7, 0, l).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(.17, 16, 12), lampM, s * .5, 3.88, 0, l); mesh(new THREE.ConeGeometry(.15, .14, 12), iron, s * .5, 4.08, 0, l); }
}
// tabela + metro
const board = (w, h, t, x, y, z, ry = 0) => { const b = mesh(new THREE.BoxGeometry(w, h, .08), [iron, iron, iron, iron, new THREE.MeshStandardMaterial({ map: t, roughness: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }), new THREE.MeshStandardMaterial({ map: t, roughness: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 })], x, y, z, scene); b.rotation.y = ry; return b; };
export const dirTex = (a, b, bg = '#12508f') => tex(768, 256, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 130px "Baloo 2"'; c.fillText(a, w / 2, h / 2 + (b ? -28 : 12)); if (b) { c.font = '700 54px "Baloo 2"'; c.fillText(b, w / 2, h * .78); } });
board(1.5, .5, dirTex('KIZILAY', ''), -1.35, 2.75, -3.2); mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 10), iron, -2.0, 1.3, -3.25, scene); mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 10), iron, -.7, 1.3, -3.25, scene);
export const FIN = -101;
for (const s of [-2.15, 2.0]) mesh(new THREE.CylinderGeometry(.08, .1, 4.2, 14), iron, s, 2.1, FIN, scene);
board(4.3, 1.35, dirTex('SIHHİYE', '', '#c8271f'), -.08, 3.7, FIN);
{ const chk = tex(512, 64, (c) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#fff' : '#1b1b1f'; c.fillRect(x * 32, y * 32, 32, 32); } }); const p = mesh(new THREE.PlaneGeometry(4, .5).rotateX(-Math.PI / 2), std(0xffffff, .4, { map: chk }), 0, .012, FIN, scene); p.castShadow = false; }
// Hitit Güneşi (Sıhhiye anıtı, sadeleştirilmiş)
{ const g = new THREE.Group(), br = std(0xb07a35, .32, { metalness: .75 }); g.position.set(-2.6, 0, FIN - 15); scene.add(g); g.scale.setScalar(1.2);
  mesh(new THREE.BoxGeometry(3.4, 1.1, 1.6), std(0xd8cfc0, .6), 0, .55, 0, g); mesh(new THREE.BoxGeometry(2.6, .7, 1.2), std(0xc9bfae, .6), 0, 1.45, 0, g);
  mesh(new THREE.TorusGeometry(1.75, .13, 12, 48), br, 0, 3.9, 0, g); for (const s of [-1, 1]) { const c = mesh(new THREE.TorusGeometry(.75, .09, 10, 20, 2.3), br, s * 1.55, 2.3, 0, g); c.rotation.z = s > 0 ? -1.4 : 2.2; }
  for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8); mesh(new THREE.ConeGeometry(.11, .42, 8), br, Math.cos(a) * 2.02, 3.9 + Math.sin(a) * 2.02, 0, g).rotation.z = a - Math.PI / 2; }
  const deer = (x, y, s) => { const d = new THREE.Group(); d.position.set(x, y, 0); d.scale.setScalar(s); g.add(d); const b = mesh(new THREE.CapsuleGeometry(.2, .55, 6, 12), br, 0, 0, 0, d); b.rotation.z = Math.PI / 2; for (const lx of [-.3, -.2, .22, .32]) mesh(new THREE.CylinderGeometry(.045, .035, .75, 8), br, lx, -.45, 0, d); mesh(new THREE.CapsuleGeometry(.09, .35, 5, 10), br, .42, .32, 0, d).rotation.z = -.5; mesh(new THREE.CapsuleGeometry(.08, .18, 5, 10), br, .62, .55, 0, d).rotation.z = -1.3; for (const q of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.36, .032, 8, 16, 2.4), br, .48 + q * .1, .95, q * .06, d); h.rotation.z = q > 0 ? -.9 : 1.6; } };
  deer(0, 3.35, 1.15); deer(-.95, 3.1, .62); deer(.95, 3.1, .62); mesh(new THREE.BoxGeometry(3, .1, .22), br, 0, 2.45, 0, g); }
// trafik
const glass = std(0x20303d, .1), rubber = std(0x17181a, .8), tailM = new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 1.6 }), headM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0cc, emissiveIntensity: 2 });
function car(c) { const g = new THREE.Group(); scene.add(g); const m = std(c, .25, { metalness: .2 }); const s = new THREE.Shape(); s.moveTo(-2, .3); s.lineTo(2, .3); s.lineTo(2.02, .8); s.lineTo(1.05, .95); s.lineTo(.45, 1.45); s.lineTo(-1.1, 1.48); s.lineTo(-1.75, 1.0); s.lineTo(-2.02, .9); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelSize: .08, bevelThickness: .1, bevelSegments: 3 }); e.translate(0, 0, -.75); e.rotateY(Math.PI / 2); mesh(e, m, 0, 0, 0, g); mesh(new THREE.BoxGeometry(1.74, .34, 1.5), glass, 0, 1.2, .35, g); for (const x of [-.8, .8]) for (const z of [-1.25, 1.25]) mesh(new THREE.CylinderGeometry(.33, .33, .22, 18).rotateZ(Math.PI / 2), rubber, x, .33, z, g); for (const x of [-.6, .6]) { mesh(new THREE.BoxGeometry(.35, .13, .05), headM, x, .72, -2.1, g); mesh(new THREE.BoxGeometry(.35, .13, .05), tailM, x, .82, 2.1, g); } return g; }
const busT = tex(1024, 256, (c, w, h) => { c.fillStyle = '#f2f3f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d5fae'; c.fillRect(0, 180, w, 76); c.fillStyle = '#22313e'; c.fillRect(20, 40, w - 40, 100); c.fillStyle = '#ffdf9c'; for (let i = 0; i < 7; i++) c.fillRect(34 + i * 140, 48, 122, 84); c.fillStyle = '#fff'; c.font = '800 60px "Baloo 2"'; c.fillText('EGO', 460, 238); });
function bus() { const g = new THREE.Group(); scene.add(g); const s = new THREE.MeshStandardMaterial({ map: busT, roughness: .3 }), p = std(0xf2f3f4, .3); mesh(new THREE.BoxGeometry(2.4, 2.7, 10), [s, s, p, p, p, p], 0, 1.75, 0, g); mesh(new THREE.BoxGeometry(2.2, 1.3, .06), glass, 0, 2.1, -5, g); mesh(new THREE.BoxGeometry(2.2, .9, .06), glass, 0, 2.3, 5, g); for (const x of [-.9, .9]) { mesh(new THREE.BoxGeometry(.3, .25, .08), tailM, x, 1, 5.02, g); mesh(new THREE.BoxGeometry(.4, .2, .08), headM, x, .8, -5.02, g); for (const z of [-3.2, 3]) mesh(new THREE.CylinderGeometry(.48, .48, .3, 20).rotateZ(Math.PI / 2), rubber, x * 1.18, .48, z, g); } return g; }
const V = [[bus(), 4.6, -3.2, 20], [car(0xb9352c), 4.4, -6, 4], [car(0xe8e6e0), 7.2, -7.5, 50], [car(0x2c4a68), 10.4, 7, 10], [car(0xf0b429), 10.4, 7, 46], [car(0x555a60), 13.2, 8.5, 80], [bus(), 13.2, 5, 30]];
// yayalar
const PP = [{ coat: 0x3d5a73, pants: 0x2d3038, hair: 0x6b4a2c, umbrella: 0xe2a52a, shoe: 0x30302f }, { coat: 0x6f7d54, pants: 0x3d3a44, hair: 0x15110f, shoe: 0x5a3a28, bag: 0 }, { coat: 0x8a5a7a, pants: 0x242a3a, hair: 0x9b8f86, umbrella: 0x2b8a8a, shoe: 0x222222, bag: 0 }].map(makeWalker); PP.forEach(p => scene.add(p.G));
const PW = steps(0, 0, 110, { T: .55, S: .58 });
export function life(t, zc, show = 1) {
  for (const [g, x, v, o] of V) { const L = 130; let z = ((o + v * t) % L + L) % L; g.position.set(x, -.16, zc + 30 - z); g.rotation.y = v > 0 ? 0 : Math.PI; }
  PP.forEach((p, i) => { p.G.visible = show && i < 3; if (!show) return; const to = i === 1; p.G.rotation.y = to ? 0 : Math.PI; const off = [-13, -7, -21][i]; p.G.position.set([-1.6, -1.35, .95][i], 0, zc + off - (to ? 0 : 0)); p.update(PW, 2 + i * .37 + t % 50); });
}
