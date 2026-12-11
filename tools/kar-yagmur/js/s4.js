// SAHNE 4: Kamerayla takip edilen kar tanesi sıcak katmanda eriyip yağmur damlasına dönüşür
import { THREE, ASPECT, clamp, ss, lerp, ease, rng, GLSL_NOISE, flakeGeometry, meltBeads, makeEnv, bgQuad } from './common.js';
import { MAIN_FLAKE } from './s2.js';

export const MELT0 = 30.2, MELT1 = 35.0;
export class MacroMelt {
  constructor(renderer, tex) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, ASPECT, 0.05, 100);
    const s = this.scene;
    this.envCold = makeEnv(renderer, 0xa9c4e6, 0x4c6585, 0x1a2230, [{ p: [-4, 6, 5], w: 6, h: 3, c: 0xffffff, i: 6 }, { p: [5, -1, 3], w: 2, h: 5, c: 0x88aaff, i: 3 }]);
    this.envWarm = makeEnv(renderer, 0xe8c7a0, 0x8a5d3c, 0x2a1a10, [{ p: [-4, 6, 5], w: 6, h: 3, c: 0xfff0dd, i: 6 }, { p: [5, -1, 3], w: 2, h: 5, c: 0xffa860, i: 3 }]);
    s.environment = this.envCold;
    this.bg = bgQuad(`${GLSL_NOISE}uniform float time,warm,speed;varying vec2 vUv;
      void main(){vec2 p=vUv;
        vec3 cTop=mix(vec3(.30,.40,.55),vec3(.55,.42,.32),warm),cBot=mix(vec3(.06,.09,.14),vec3(.20,.11,.06),warm);
        vec3 c=mix(cBot,cTop,p.y);
        float n=fbm(vec3(p.x*3.,p.y*2.+time*speed,time*.05));c*=.8+n*.45;
        float st=0.;for(int i=0;i<3;i++){float fi=float(i);vec2 q=vec2(p.x*(30.+fi*14.),p.y*(1.5+fi*.6)+time*speed*(3.+fi*2.));
          vec2 id=floor(q);float h=hash12(id+fi*13.);vec2 f=fract(q);
          st+=step(.86,h)*smoothstep(.12,0.,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.5,f.y)*(.3+.3*fi);}
        c+=st*mix(vec3(.5,.6,.75),vec3(.7,.55,.4),warm)*.35;
        gl_FragColor=vec4(c,1.);}`, { time: { value: 0 }, warm: { value: 0 }, speed: { value: 0.25 } });
    s.add(this.bg);
    this.key = new THREE.DirectionalLight(0xffffff, 2.6); this.key.position.set(-3, 5, 4); s.add(this.key);
    this.rim = new THREE.DirectionalLight(0x88aaff, 2.0); this.rim.position.set(3, -1, -4); s.add(this.rim);
    s.add(new THREE.AmbientLight(0x707a88, .5));
    this.iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef7ff, roughness: 0.05, transmission: 0.5, thickness: 0.2, ior: 1.31, clearcoat: 1, clearcoatRoughness: 0.04,
      envMapIntensity: 1.7, emissive: 0x2a3b52, emissiveIntensity: 0.3, iridescence: 0.3, side: THREE.DoubleSide, transparent: false,
    });
    this.waterMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.0, transmission: 1, thickness: 1.2, ior: 1.333, envMapIntensity: 2.0, clearcoat: 1, specularIntensity: 1 });
    this.g = new THREE.Group(); s.add(this.g);
    this.flake = new THREE.Mesh(new THREE.BufferGeometry(), this.iceMat); this.g.add(this.flake);
    this.drop = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), this.waterMat); s.add(this.drop);
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), this.waterMat, 64); this.g.add(this.beads);
    // 0 °C sınır düzlemi (kameranın önünden yukarı geçer)
    this.zeroMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { o: { value: 0 } },
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float o;varying vec2 vUv;void main(){float e=exp(-pow((vUv.y-.5)*40.,2.));float g=smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x);gl_FragColor=vec4(vec3(1.,.95,.85)*(e*1.4+exp(-pow((vUv.y-.5)*8.,2.))*.06)*g*o,1.);}`,
    });
    this.zero = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), this.zeroMat); this.zero.rotation.x = -Math.PI / 2 + 0.12; s.add(this.zero);
    // çevredeki yağmur damlaları (son kısım)
    const r = rng(9), RN = 70;
    this.rain = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), this.waterMat, RN);
    this.rd = []; for (let i = 0; i < RN; i++) this.rd.push({ x: (r() - .5) * 5, z: -6 + r() * 5, ph: r(), s: 0.012 + r() * 0.02 });
    s.add(this.rain);
    this.lastM = -1; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion();
  }
  temp(T) { return lerp(-4, 0, ss(24.8, 28.9, T)) + lerp(0, 3, ss(28.9, 33.5, T)); }
  update(T) {
    const lt = T - 24.7;
    const warm = ss(28.2, 31.5, T);
    this.scene.environment = warm > 0.5 ? this.envWarm : this.envCold;
    const u = this.bg.material.uniforms; u.time.value = T; u.warm.value = warm;
    u.speed.value = lerp(0.22, 0.6, ss(35.2, 36.4, T));
    this.rim.color.setRGB(lerp(.53, 1, warm), lerp(.67, .6, warm), lerp(1, .35, warm));
    const m = ss(MELT0, MELT1, T);
    if (Math.abs(m - this.lastM) > 1e-4) { this.flake.geometry.dispose(); this.flake.geometry = flakeGeometry(MAIN_FLAKE, 1, m); this.lastM = m; }
    this.iceMat.transmission = lerp(0.5, 0.95, ss(0.05, 0.6, m));
    this.iceMat.roughness = lerp(0.05, 0.0, m);
    this.iceMat.emissiveIntensity = lerp(0.3, 0.02, ss(0, .5, m));
    this.iceMat.iridescence = lerp(0.3, 0, m);
    const tumble = 1 - ss(MELT0 + 1, MELT1, T) * 0.7;
    this.g.rotation.set(0.35 + Math.sin(lt * 0.45) * 0.18 * tumble, Math.sin(lt * 0.3) * 0.35 * tumble, lt * 0.12);
    const sc = 0.55 * lerp(1, 0.8, ss(MELT0 + 1.5, MELT1, T));
    this.g.scale.setScalar(sc);
    // su boncukları
    const bs = meltBeads(MAIN_FLAKE, m);
    for (let i = 0; i < 64; i++) {
      if (i < bs.length) { const b = bs[i]; this.m4.compose(new THREE.Vector3(b[0], b[1], 0), this.q, new THREE.Vector3(b[2], b[2], b[2] * 0.8)); }
      else this.m4.makeScale(0, 0, 0);
      this.beads.setMatrixAt(i, this.m4);
    }
    this.beads.instanceMatrix.needsUpdate = true;
    // ana damla
    const dr = 0.15 * ss(0.12, 0.85, m);
    const wob = Math.sin((T - MELT1) * 14) * Math.exp(-Math.max(0, T - MELT1) * 2.2) * 0.08 * ss(0.8, 1, m);
    this.drop.scale.set(dr * (1 + wob), dr * (1 - wob) * 0.96, dr * (1 + wob));
    this.drop.visible = dr > 0.002;
    // son: damla aşağı düşer
    const fallK = clamp((T - 36.0) / 1.4);
    const dy = -fallK * fallK * 4;
    this.drop.position.set(0, dy, 0); this.g.position.y = dy;
    this.flake.visible = m < 0.995;
    // 0 °C düzlemi geçişi
    const zp = clamp((T - 28.2) / 1.5);
    this.zero.position.set(0, lerp(-4.2, 4.2, zp), -0.6);
    this.zeroMat.uniforms.o.value = ss(28.1, 28.4, T) * (1 - ss(29.4, 29.8, T));
    // yağmur damlaları
    const ro = ss(34.8, 35.8, T);
    this.rd.forEach((d, i) => {
      const y = 4 - ((d.ph + T * 0.9) % 1) * 8;
      const s = d.s * ro + 1e-4;
      this.m4.compose(new THREE.Vector3(d.x, y, d.z), this.q, new THREE.Vector3(s, s * 0.95, s)); this.rain.setMatrixAt(i, this.m4);
    });
    this.rain.instanceMatrix.needsUpdate = true;
    // kamera
    const cz = lerp(4.6, 3.9, ease(clamp(lt / 5))) - lerp(0, 1.5, ease(ss(MELT0 + 0.5, MELT1, T))) + lerp(0, 0.8, ss(MELT1 + 0.4, 36.4, T));
    this.camera.position.set(Math.sin(lt * 0.15) * 0.25, 0.1 + dy * 0.25, cz);
    this.camera.lookAt(0, dy * 0.35, 0);
  }
}
