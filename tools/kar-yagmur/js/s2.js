// SAHNE 2: Bulutun içi — su damlacıkları, su buharı birikimi, büyüyen altıgen kar kristali
import { THREE, ASPECT, clamp, ss, lerp, ease, rng, GLSL_NOISE, flakeDesign, flakeGeometry, makeEnv, bgQuad } from './common.js';

export const MAIN_FLAKE = flakeDesign(20261211);

export class CloudMicro {
  constructor(renderer, tex) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, ASPECT, 0.05, 100);
    const s = this.scene;
    this.env = makeEnv(renderer, 0xb8c8dc, 0x6f8095, 0x2a3442, [
      { p: [-4, 6, 5], w: 6, h: 3, c: 0xffffff, i: 6 }, { p: [5, 2, -3], w: 3, h: 6, c: 0x9fc4ff, i: 2.5 },
    ]);
    s.environment = this.env;
    this.bg = bgQuad(`${GLSL_NOISE}
      uniform float time;varying vec2 vUv;
      void main(){vec2 p=vUv;vec3 c=mix(vec3(.035,.05,.075),vec3(.20,.25,.32),pow(p.y,1.3));
        float n=fbm(vec3(p*vec2(2.2,3.6),time*.06))*.6+fbm(vec3(p*vec2(5.,8.)+3.,time*.1))*.4;
        c*=.75+n*.55;
        float ray=pow(max(0.,1.-abs((p.x-.1)*1.2-(1.-p.y)*.45-.05)*2.4),3.)*(.5+.5*fbm(vec3(p.x*12.,p.y*2.,time*.2)));
        c+=vec3(.55,.62,.72)*ray*.35*p.y;
        gl_FragColor=vec4(c,1.);}`, { time: { value: 0 } });
    s.add(this.bg);
    s.add(new THREE.DirectionalLight(0xfff4e8, 2.4).translateX(-3).translateY(5).translateZ(4));
    s.add(new THREE.DirectionalLight(0x8fb6ff, 1.2).translateX(4).translateY(-1).translateZ(-3));
    s.add(new THREE.AmbientLight(0x8090a0, .5));

    this.iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4faff, roughness: 0.04, metalness: 0, transmission: 0.75, thickness: 0.15, ior: 1.31,
      clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, emissive: 0x1a2a40, emissiveIntensity: 0.12,
      iridescence: 0.35, iridescenceIOR: 1.3, side: THREE.DoubleSide, specularIntensity: 1,
    });
    this.flake = new THREE.Mesh(new THREE.BufferGeometry(), this.iceMat);
    this.flakeG = new THREE.Group(); this.flakeG.add(this.flake); this.flake.scale.setScalar(0.62); s.add(this.flakeG);
    // çevredeki diğer kristaller
    this.others = [];
    const r = rng(42);
    const spots = [[-1.55, 1.9, -1.6, 0.42], [1.6, -1.5, -1.2, 0.5], [1.25, 2.4, -2.6, 0.38], [-1.4, -2.3, -2.2, 0.45]];
    spots.forEach((sp, i) => {
      const d = flakeDesign(100 + i * 7);
      const m = new THREE.Mesh(new THREE.BufferGeometry(), this.iceMat);
      m.position.set(sp[0], sp[1], sp[2]); m.scale.setScalar(sp[3]);
      m.userData = { d, base: m.position.clone(), rot: r() * 6, sp: 0.6 + r() * 0.5, lag: r() * 0.15 };
      s.add(m); this.others.push(m);
    });
    // birleşecek kristaller
    this.joiners = [0, 1].map(i => {
      const d = flakeDesign(300 + i * 13);
      const m = new THREE.Mesh(flakeGeometry(d, 1, 0), this.iceMat);
      m.scale.setScalar(0.4);
      m.userData = { d, from: new THREE.Vector3(i ? 2.6 : -2.6, i ? 0.9 : -0.6, 0.2), to: new THREE.Vector3(i ? 0.5 : -0.48, i ? 0.28 : -0.3, -0.1) };
      s.add(m); return m;
    });
    // su damlacıkları
    this.dropMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.6, ior: 1.33, envMapIntensity: 1.4, specularIntensity: 1, clearcoat: 0.5 });
    const N = 340;
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 18), this.dropMat, N);
    this.dropData = [];
    for (let i = 0; i < N; i++) {
      const p = new THREE.Vector3((r() - .5) * 6, (r() - .5) * 9, -4.5 + r() * 6.2);
      if (p.length() < 1.15) p.multiplyScalar(1.15 / p.length() + 0.3);
      this.dropData.push({ p, r: 0.022 + Math.pow(r(), 2) * 0.05, ph: r() * 6, sp: 0.1 + r() * 0.2 });
    }
    s.add(this.drops);
    // su buharı akışı (damlacıklardan kristale)
    const VN = 900; this.vData = [];
    const vp = new Float32Array(VN * 3);
    for (let i = 0; i < VN; i++) {
      const a = Math.floor(r() * 6) * Math.PI / 3 + (r() - .5) * 0.5;
      this.vData.push({ start: new THREE.Vector3((r() - .5) * 5, (r() - .5) * 7, (r() - .5) * 2), end: new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.3 + r() * 0.7), ph: r(), sp: 0.25 + r() * 0.3 });
    }
    this.vGeo = new THREE.BufferGeometry(); this.vGeo.setAttribute('position', new THREE.BufferAttribute(vp, 3));
    this.vapor = new THREE.Points(this.vGeo, new THREE.PointsMaterial({ size: 0.012, map: tex.dot, color: 0xcfe6ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.add(this.vapor);
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion();
    this.labelPts = { drop: this.dropData.reduce((best, d) => (Math.abs(d.p.x - 1.0) + Math.abs(d.p.y + 1.6) + Math.abs(d.p.z - 0.6) < Math.abs(best.p.x - 1.0) + Math.abs(best.p.y + 1.6) + Math.abs(best.p.z - 0.6) ? d : best)) };
    this.lastG = -1;
  }
  growth(T) { return lerp(0.04, 1, ease(clamp((T - 8.6) / 5.6))); }
  update(T) {
    const lt = T - 7.55;
    this.bg.material.uniforms.time.value = T;
    const g = this.growth(T);
    if (Math.abs(g - this.lastG) > 1e-4) { this.flake.geometry.dispose(); this.flake.geometry = flakeGeometry(MAIN_FLAKE, g, 0); this.lastG = g; }
    const fall = ss(14.6, 16.5, T);
    const fallY = -Math.pow(clamp((T - 14.9) / 1.6), 2) * 3.2;
    this.flakeG.rotation.set(0.55 + Math.sin(lt * 0.3) * 0.12 + fall * 0.5, -0.35 + lt * 0.05, lt * 0.06);
    this.flakeG.position.set(0, fallY, 0);
    for (const m of this.others) {
      const u = m.userData, gg = lerp(0.1, 1, ease(clamp((T - 8.8 - u.lag * 4) / 5.5)));
      if (!m.userData.lg || Math.abs(gg - m.userData.lg) > 2e-3) { m.geometry.dispose(); m.geometry = flakeGeometry(u.d, gg, 0); m.userData.lg = gg; }
      m.rotation.set(0.7 + Math.sin(lt * .2 + u.rot) * .2, u.rot + lt * 0.07 * u.sp, lt * 0.05);
      m.position.copy(u.base); m.position.y += Math.sin(lt * .4 + u.rot) * 0.05 - Math.pow(clamp((T - 14.4) / 2.0), 2) * 2.4;
    }
    this.joiners.forEach((m, i) => {
      const u = m.userData, k = ease(clamp((T - 13.6) / 1.6));
      m.visible = T > 13.4;
      m.position.lerpVectors(u.from, u.to, k);
      m.position.applyEuler(new THREE.Euler(0, 0, 0));
      m.position.y += fallY;
      m.rotation.set(0.8 + i * .3, 0.3 - i * 0.5 + lt * 0.08, lt * 0.1 + i);
    });
    // damlacıklar: Bergeron süreci — kristal büyürken damlacıklar küçülür
    const shrinkK = ss(9.0, 14.5, T);
    this.dropData.forEach((d, i) => {
      const near = 1 - clamp((d.p.length() - 1.0) / 3.5);
      const rr = d.r * (1 - shrinkK * 0.55 * near);
      const p = d.p.clone(); p.x += Math.sin(lt * d.sp + d.ph) * 0.06; p.y += Math.cos(lt * d.sp * 1.3 + d.ph) * 0.06 + lt * 0.015;
      p.y += fallY * 0.0;
      this.m4.compose(p, this.q, new THREE.Vector3(rr, rr, rr)); this.drops.setMatrixAt(i, this.m4);
      if (d === this.labelPts.drop) this.dropNow = p;
    });
    this.drops.instanceMatrix.needsUpdate = true;
    // buhar
    const pos = this.vGeo.attributes.position.array;
    this.vData.forEach((v, i) => {
      const k = (v.ph + lt * v.sp) % 1;
      const e = v.end.clone().multiplyScalar(g).applyEuler(this.flakeG.rotation);
      const p = v.start.clone().lerp(e, k * k);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    });
    this.vGeo.attributes.position.needsUpdate = true;
    this.vapor.material.opacity = ss(9.2, 10.2, T) * (1 - ss(13.8, 14.6, T)) * 0.55;
    // kamera
    const cp = ease(clamp(lt / 8.8));
    this.camera.position.set(lerp(0.5, -0.25, cp), lerp(0.45, -0.15, cp) + fallY * 0.55, lerp(5.6, 4.1, cp));
    this.camera.lookAt(0, fallY * 0.75, 0);
    this.iceMat.emissiveIntensity = 0.12 + Math.sin(T * 2.0) * 0.02;
  }
}
