import * as THREE from '../assets/three.module.min.js';
export { THREE };
export const W = 1080, H = 1920, ASPECT = W / H;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const GLSL_NOISE = `
float hash13(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vnoise(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
`;

// ---------- Kar kristali (dendrit) geometrisi ----------
export function flakeDesign(seed) {
  const r = rng(seed);
  const br = [];
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const t = 0.22 + (i / (n - 1)) * 0.66 + (r() - .5) * 0.05;
    const len = (1 - t) * (0.55 + r() * 0.35) + 0.04;
    br.push({ t, len: len * 0.85, w: 0.03 + r() * 0.014, sub: r() > .6 });
  }
  return { br, w: 0.045 + r() * 0.012, plate: 0.12 + r() * 0.05, th: 0.012, tipPlate: r() > .5 };
}

export function flakeGeometry(d, g = 1, melt = 0) {
  const P = [];
  const th = d.th * (1 + melt * 2.2);
  const wMul = 1 + melt * 1.6;
  function branch(ax, ay, bx, by, w) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    if (L < 0.004) return;
    const ux = dx / L, uy = dy / L, px = -uy, py = ux;
    const hw = Math.min(w * 0.5, L * 0.5);
    const ridge = th * 1.9;
    const o = [
      [ax, ay, ridge],
      [ax + ux * hw + px * hw, ay + uy * hw + py * hw, th],
      [bx - ux * hw + px * hw, by - uy * hw + py * hw, th],
      [bx, by, ridge],
      [bx - ux * hw - px * hw, by - uy * hw - py * hw, th],
      [ax + ux * hw - px * hw, ay + uy * hw - py * hw, th],
    ];
    const A = o[0], B = o[3];
    const top = [[A, o[1], o[2]], [A, o[2], B], [A, B, o[4]], [A, o[4], o[5]]];
    for (const tri of top) { tri.forEach(v => P.push(v[0], v[1], v[2])); }
    for (const tri of top) { [tri[0], tri[2], tri[1]].forEach(v => P.push(v[0], v[1], -v[2])); }
    for (let i = 0; i < 6; i++) {
      const a = o[i], b = o[(i + 1) % 6];
      P.push(a[0], a[1], a[2], b[0], b[1], -b[2], b[0], b[1], b[2]);
      P.push(a[0], a[1], a[2], a[0], a[1], -a[2], b[0], b[1], -b[2]);
    }
  }
  function hexPlate(cx, cy, R, rot) {
    if (R < 0.004) return;
    const ridge = th * 2.1;
    const pts = [];
    for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
    for (let i = 0; i < 6; i++) {
      const a = pts[i], b = pts[(i + 1) % 6];
      P.push(cx, cy, ridge, a[0], a[1], th, b[0], b[1], th);
      P.push(cx, cy, -ridge, b[0], b[1], -th, a[0], a[1], -th);
      P.push(a[0], a[1], th, b[0], b[1], -th, b[0], b[1], th);
      P.push(a[0], a[1], th, a[0], a[1], -th, b[0], b[1], -th);
    }
  }
  const mArm = 1 - ss(0.22, 0.88, melt);
  const plateR = d.plate * Math.min(1, g * 4) * (1 + melt * 0.6) * (1 - ss(0.7, 1, melt));
  hexPlate(0, 0, plateR, 0);
  const armLen = Math.max(0, g) * mArm;
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a);
    const rot = (x, y) => [x * ca - y * sa, x * sa + y * ca];
    if (armLen > 0.02) {
      const [bx, by] = rot(armLen, 0);
      branch(0, 0, bx, by, d.w * wMul);
    }
    for (const b of d.br) {
      const base = b.t * armLen;
      const avail = g - b.t;
      if (avail <= 0.01) continue;
      const mb = 1 - ss(0.02 + 0.3 * (1 - b.t), 0.45 + 0.3 * (1 - b.t), melt);
      const len = Math.min(b.len, avail * 0.95) * mb * mArm;
      if (len < 0.01) continue;
      for (const s of [1, -1]) {
        const ang = s * Math.PI / 3;
        const ex = base + Math.cos(ang) * len, ey = Math.sin(ang) * len;
        const [x0, y0] = rot(base, 0), [x1, y1] = rot(ex, ey);
        branch(x0, y0, x1, y1, b.w * wMul);
        if (b.sub && len > 0.12) {
          const sb = base + Math.cos(ang) * len * 0.55, sy = Math.sin(ang) * len * 0.55;
          const sl = len * 0.32;
          const [s0x, s0y] = rot(sb, sy), [s1x, s1y] = rot(sb + sl, sy);
          branch(s0x, s0y, s1x, s1y, b.w * 0.7 * wMul);
        }
      }
    }
    if (d.tipPlate && g > 0.9 && armLen > 0.3) {
      const [tx, ty] = rot(armLen * 0.97, 0);
      hexPlate(tx, ty, 0.05 * ss(0.9, 1, g) * mArm, a);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.computeVertexNormals();
  return geo;
}

// melt sırasında eklem noktalarında biriken su boncukları (konum + yarıçap)
export function meltBeads(d, melt) {
  const out = [];
  const mArm = 1 - ss(0.22, 0.88, melt);
  const r0 = ss(0.08, 0.4, melt) * (1 - ss(0.62, 0.9, melt));
  if (r0 <= 0.001) return out;
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3;
    for (const b of d.br) {
      const R = b.t * mArm;
      out.push([Math.cos(a) * R, Math.sin(a) * R, 0.035 * r0 * (0.7 + b.t)]);
    }
    out.push([Math.cos(a) * mArm * 0.95, Math.sin(a) * mArm * 0.95, 0.045 * r0]);
  }
  return out;
}

// ---------- Ortam haritası ----------
export function makeEnv(renderer, top, horizon, bottom, spots = []) {
  const sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(horizon) }, bot: { value: new THREE.Color(bottom) } },
    vertexShader: `varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 top,hor,bot;varying vec3 vP;void main(){float y=vP.y;vec3 c=y>0.?mix(hor,top,pow(y,.6)):mix(hor,bot,pow(-y,.5));gl_FragColor=vec4(c,1.);}`,
  });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  for (const s of spots) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(Math.max(s.w, s.h) * 0.5, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(s.c).multiplyScalar(s.i || 1), side: THREE.DoubleSide }));
    p.position.set(...s.p); p.lookAt(0, 0, 0); sc.add(p);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(sc, 0.02);
  pm.dispose();
  return rt.texture;
}

// ---------- Doku üreticileri ----------
export function puffTexture(seed = 1, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const r = rng(seed);
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), .7) * size * 0.27;
    const px = size / 2 + Math.cos(a) * d, py = size / 2 + Math.sin(a) * d * 0.8;
    const rad = size * (0.08 + r() * 0.16);
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function dotTexture(size = 64, hard = 0.0) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(hard, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
export function snowTexture(size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = size * 0.04;
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(size / 2 - Math.cos(a) * size * .32, size / 2 - Math.sin(a) * size * .32); x.lineTo(size / 2 + Math.cos(a) * size * .32, size / 2 + Math.sin(a) * size * .32); x.stroke(); }
  return new THREE.CanvasTexture(c);
}

// tam ekran arka plan dörtgeni
export function bgQuad(fragment, uniforms) {
  const m = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.9999,1.);}`,
    fragmentShader: fragment,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  q.frustumCulled = false; q.renderOrder = -1000;
  return q;
}

// 3B noktayı ekran pikseline çevir
const _v = new THREE.Vector3();
export function toScreen(p, cam) {
  _v.copy(p).project(cam);
  return { x: (_v.x * .5 + .5) * W, y: (-_v.y * .5 + .5) * H, vis: _v.z < 1 };
}
