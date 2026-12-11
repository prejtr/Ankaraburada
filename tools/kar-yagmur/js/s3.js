// SAHNE 3 ve 6: Atmosferin dikey kesiti — soğuk üst katman, 0 °C sınırı, sıcak alt katman
import { THREE, ASPECT, clamp, ss, lerp, ease, rng, GLSL_NOISE, flakeDesign, flakeGeometry, makeEnv, puffTexture, bgQuad } from './common.js';

export const TOP = 2.6, BOT = -2.6, HW = 1.3, HD = 0.7;
export const tempAt = y => -12 + (TOP - y) / (TOP - BOT) * 16;
export const Y0 = TOP - 12 / 16 * (TOP - BOT); // 0 °C seviyesi

export class CrossSection {
  constructor(renderer, tex) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, ASPECT, 0.05, 100);
    const s = this.scene;
    this.env = makeEnv(renderer, 0x8aa0c0, 0x334455, 0x10141a, [{ p: [-4, 6, 5], w: 5, h: 3, c: 0xffffff, i: 5 }]);
    s.environment = this.env;
    this.bg = bgQuad(`${GLSL_NOISE}uniform float time;varying vec2 vUv;
      void main(){vec2 p=vUv;vec3 c=mix(vec3(.02,.03,.05),vec3(.07,.10,.16),p.y);
      c+=vec3(.05,.07,.1)*fbm(vec3(p*3.,time*.05));
      vec2 q=p-vec2(.5,.45);c+=vec3(.06,.09,.14)*exp(-dot(q,q)*6.);gl_FragColor=vec4(c,1.);}`, { time: { value: 0 } });
    s.add(this.bg);
    s.add(new THREE.DirectionalLight(0xffffff, 2).translateX(-3).translateY(5).translateZ(4));
    s.add(new THREE.AmbientLight(0x667788, .6));
    // hacimsel atmosfer bloğu (ışın yürütme)
    this.volMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 }, pulse: { value: 0 }, y0: { value: Y0 }, alpha: { value: 1 } },
      vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `${GLSL_NOISE}
      uniform float time,pulse,y0,alpha;varying vec3 vW;
      vec2 box(vec3 ro,vec3 rd,vec3 b){vec3 m=1./rd;vec3 n=m*ro;vec3 k=abs(m)*b;vec3 t1=-n-k;vec3 t2=-n+k;return vec2(max(max(t1.x,t1.y),t1.z),min(min(t2.x,t2.y),t2.z));}
      void main(){vec3 ro=cameraPosition;vec3 rd=normalize(vW-ro);vec2 t=box(ro,rd,vec3(${HW},${TOP},${HD}));
        float t0=max(t.x,0.);float dt=(t.y-t0)/36.;vec3 acc=vec3(0.);float tr=1.;
        for(int i=0;i<36;i++){vec3 p=ro+rd*(t0+dt*(float(i)+.5));
          float temp=-12.+(${TOP}-p.y)/${(TOP - BOT).toFixed(2)}*16.;
          float n=fbm(vec3(p.x*1.4,p.y*1.1-time*.15,p.z*1.4+time*.05));
          float dens=(.15+n*.45)*.75;
          vec3 cold=mix(vec3(.05,.18,.75),vec3(.25,.6,1.),smoothstep(-12.,-1.,temp));
          vec3 warm=mix(vec3(1.,.55,.2),vec3(.95,.3,.05),smoothstep(0.,4.,temp));
          vec3 c=temp<0.?cold:warm*(1.+pulse*1.2);
          float iso=exp(-pow(fract((temp+12.)/4.+.5)-.5,2.)*1600.)*.25;
          float z=exp(-temp*temp*14.)*(1.6+pulse*2.);
          c+=vec3(1.)*(iso+z);
          float a=1.-exp(-dens*dt*1.1);acc+=tr*a*c;tr*=1.-a;}
        gl_FragColor=vec4(acc*alpha,(1.-tr)*alpha);}`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const vol = new THREE.Mesh(new THREE.BoxGeometry(HW * 2, TOP * 2, HD * 2), this.volMat);
    vol.renderOrder = 5; s.add(vol);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(HW * 2, TOP - BOT, HD * 2)), new THREE.LineBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.35 }));
    s.add(edges);
    // 0 °C düzlemi
    this.zeroMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const zp = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), this.zeroMat); zp.rotation.x = -Math.PI / 2; zp.position.y = Y0; s.add(zp);
    const zl = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-HW, Y0, -HD), new THREE.Vector3(HW, Y0, -HD), new THREE.Vector3(HW, Y0, HD), new THREE.Vector3(-HW, Y0, HD)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    s.add(zl);
    // zemin + küçük şehir
    const ground = new THREE.Mesh(new THREE.BoxGeometry(HW * 2, 0.32, HD * 2), new THREE.MeshStandardMaterial({ color: 0x2b2620, roughness: 0.9 }));
    ground.position.y = BOT - 0.16; s.add(ground);
    const r = rng(5);
    const bm = new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.6, emissive: 0xffb060, emissiveIntensity: 0.0 });
    const NB = 70, bld = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bm, NB);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < NB; i++) {
      const h = 0.04 + Math.pow(r(), 2) * 0.22, w = 0.05 + r() * 0.07;
      m4.compose(new THREE.Vector3((r() - .5) * HW * 1.9, BOT + h / 2, (r() - .5) * HD * 1.9), new THREE.Quaternion(), new THREE.Vector3(w, h, w * (0.7 + r() * .6)));
      bld.setMatrixAt(i, m4);
      bld.setColorAt(i, new THREE.Color().setHSL(0.6, 0.05, 0.25 + r() * 0.2));
    }
    s.add(bld);
    // pencere ışıkları
    const LN = 260, lp = new Float32Array(LN * 3);
    for (let i = 0; i < LN; i++) lp.set([(r() - .5) * HW * 1.9, BOT + 0.02 + r() * 0.15, (r() - .5) * HD * 1.9], i * 3);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    s.add(new THREE.Points(lg, new THREE.PointsMaterial({ size: 0.018, color: 0xffc070, map: tex.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    // bulut tavanı
    const pt = [puffTexture(13), puffTexture(17)];
    this.puffs = [];
    for (let i = 0; i < 70; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt[i % 2], transparent: true, depthWrite: false, opacity: 0.9, rotation: r() * 6 }));
      sp.position.set((r() - .5) * HW * 2.6, TOP + 0.05 + r() * 0.5, (r() - .5) * HD * 2.4);
      const sc = 0.9 + r() * 1.0; sp.scale.setScalar(sc);
      const sh = 0.35 + r() * 0.35; sp.material.color.setRGB(sh, sh * 1.03, sh * 1.1);
      sp.userData = { base: sp.position.clone(), ph: r() * 6 }; sp.renderOrder = 10;
      s.add(sp); this.puffs.push(sp);
    }
    // düşen kar / yağmur
    this.iceMat = new THREE.MeshPhysicalMaterial({ color: 0xf2f8ff, roughness: 0.1, metalness: 0, clearcoat: 1, envMapIntensity: 1.5, emissive: 0x6080a0, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    this.waterMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.03, transmission: 0.0, envMapIntensity: 2.2, emissive: 0x335577, emissiveIntensity: 0.4, clearcoat: 1 });
    const FN = 46;
    const fg = flakeGeometry(flakeDesign(77), 1, 0);
    this.fl = new THREE.InstancedMesh(fg, this.iceMat, FN);
    this.dr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), this.waterMat, FN);
    this.fd = [];
    for (let i = 0; i < FN; i++) this.fd.push({ x: (r() - .5) * HW * 1.7, z: (r() - .5) * HD * 1.6, ph: r(), sc: 0.045 + r() * 0.03, rot: r() * 6, sp: 0.8 + r() * 0.4 });
    s.add(this.fl, this.dr);
    // izlenen kar tanesi
    this.track = new THREE.Mesh(flakeGeometry(flakeDesign(20261211), 1, 0), this.iceMat);
    this.trackDrop = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), this.waterMat);
    s.add(this.track, this.trackDrop);
    this.trackPos = new THREE.Vector3();
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
  }
  fallY(ph, t, sp) { // kar yavaş, 0 °C altında yağmur hızlı
    const v1 = 0.42 * sp, v2 = 1.25 * sp;
    const t1 = (TOP - Y0) / v1, t2 = (Y0 - BOT) / v2, cyc = t1 + t2;
    const tau = ((ph * cyc + t) % cyc + cyc) % cyc;
    return tau < t1 ? TOP - tau * v1 : Y0 - (tau - t1) * v2;
  }
  meltK(y) { return clamp((Y0 - y) / 0.55); }
  recap(T) { return T > 40; }
  update(T) {
    const rec = this.recap(T);
    const lt = rec ? T - 42.35 : T - 16.2;
    this.bg.material.uniforms.time.value = T;
    this.volMat.uniforms.time.value = T;
    const pulse = rec ? ss(43.0, 43.6, T) * 0.5 : ss(23.0, 23.5, T) * (1 - ss(24.2, 25, T) * 0.4);
    this.volMat.uniforms.pulse.value = pulse;
    this.zeroMat.opacity = 0.14 + pulse * 0.3;
    const m4 = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3();
    this.fd.forEach((f, i) => {
      const y = this.fallY(f.ph, T * 0.9, f.sp);
      const k = this.meltK(y);
      this.e.set(0.9 + Math.sin(T + f.rot), f.rot + T * 0.5, T * 0.3 + f.rot); this.q.setFromEuler(this.e);
      V.set(f.x + Math.sin(T * .8 + f.rot) * 0.03, y, f.z);
      const fs = f.sc * (1 - ss(0, 1, k)) + 1e-4; m4.compose(V, this.q, S.set(fs, fs, fs)); this.fl.setMatrixAt(i, m4);
      const ds = 0.014 * ss(0.3, 1, k) + 1e-4; m4.compose(V, this.q, S.set(ds, ds * 1.0, ds)); this.dr.setMatrixAt(i, m4);
    });
    this.fl.instanceMatrix.needsUpdate = true; this.dr.instanceMatrix.needsUpdate = true;
    for (const p of this.puffs) { p.position.copy(p.userData.base); p.position.x += Math.sin(T * .2 + p.userData.ph) * 0.05; }
    // izlenen tane
    let ty;
    if (!rec) ty = lerp(TOP - 0.15, Y0 + 0.02, ease(clamp((T - 16.6) / 6.8)));
    else ty = lerp(TOP - 0.3, BOT + 0.3, clamp((T - 42.5) / 2.6) ** 1.25);
    const tk = this.meltK(ty);
    this.trackPos.set(rec ? 0.2 : -0.15, ty, HD * 0.2);
    this.track.position.copy(this.trackPos);
    this.track.rotation.set(0.9, T * 0.4, T * 0.25);
    const tsz = rec ? 0.2 : 0.24;
    this.track.scale.setScalar(tsz * (1 - ss(0, 1, tk)) + 1e-4);
    this.trackDrop.position.copy(this.trackPos);
    this.trackDrop.scale.setScalar(0.06 * ss(0.3, 1, tk) + 1e-4);
    this.trackTemp = tempAt(ty);
    // kamera
    if (!rec) {
      const p = ease(clamp(lt / 8.8));
      this.camera.position.set(lerp(4.2, 2.2, p), lerp(1.6, 0.2, p), lerp(13.0, 11.0, p));
      this.camera.lookAt(0.5, lerp(0.1, -0.2, p), 0);
    } else {
      const p = ease(clamp(lt / 5.6));
      this.camera.position.set(lerp(-3.6, -2.6, p), lerp(0.8, 0.5, p), lerp(11.5, 12.5, p));
      this.camera.lookAt(0.3, lerp(0.0, 0.1, p), 0);
    }
  }
}
