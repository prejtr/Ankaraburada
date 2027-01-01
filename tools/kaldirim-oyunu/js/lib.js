import * as THREE from '../assets/three.module.min.js';
export { THREE };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = k => k * k * (3 - 2 * k);
export const lerp = (a, b, k) => a + (b - a) * k;
export const back = k => { const c = 1.9; k = k - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
export function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
export const std = (color, roughness = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
export function between(m, a, b) { // Y ekseni a->b olacak şekilde yerleştir (birim boy)
  d.subVectors(b, a); const L = d.length() || 1e-4;
  m.position.addVectors(a, b).multiplyScalar(.5); m.scale.y = L; m.quaternion.setFromUnitVectors(Y, d.divideScalar(L));
}
export function mesh(g, m, x = 0, y = 0, z = 0, par) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par && par.add(o); return o;
}
export function kf(t, K) { // kamera anahtar kareleri: [t, konum, bakış, açı]
  if (t <= K[0][0]) return K[0].slice(1); const n = K.length - 1; if (t >= K[n][0]) return K[n].slice(1);
  const i = K.findIndex(k => t < k[0]) - 1, a = K[i], b = K[i + 1], k = ease(seg(t, a[0], b[0]));
  return [a[1].map((v, j) => lerp(v, b[1][j], k)), a[2].map((v, j) => lerp(v, b[2][j], k)), lerp(a[3], b[3], k)];
}
