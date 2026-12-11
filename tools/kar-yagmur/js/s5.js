// SAHNE 5: Yağmurlu Ankara gecesi (Atakule, Anıtkabir, Ankara Kalesi) + araç camına düşen damlalar
import { THREE, ASPECT, clamp, ss, lerp, ease, rng, GLSL_NOISE, bgQuad, dotTexture } from './common.js';

const FOG = `float fogF(float d){return 1.-exp(-pow(d*0.0021,2.));}`;
const FOGK = `float fogK(float d,float k){return 1.-exp(-pow(d*0.0021*k,2.));}`;
const FOGC = 'vec3(.085,.075,.075)';

function skyQuad() {
  return bgQuad(`${GLSL_NOISE}uniform float time,heavy;uniform mat4 projInv,camMat;varying vec2 vUv;
    void main(){vec2 ndc=vUv*2.-1.;vec3 d=normalize((camMat*vec4((projInv*vec4(ndc,1.,1.)).xyz,0.)).xyz);
      float y=d.y;vec3 hor=vec3(.20,.13,.10),top=vec3(.025,.03,.045);
      vec3 c=mix(hor,top,smoothstep(-.02,.45,abs(y)));
      vec2 sp=d.xz/max(abs(y),.08);float n=fbm(vec3(sp*.6+vec2(time*.03,0.),time*.04));
      c+=vec3(.16,.09,.06)*n*smoothstep(.0,.35,abs(y))*(1.-smoothstep(.35,.9,abs(y)))*1.2;
      c=mix(c,vec3(.13,.12,.13)*(.6+.8*n),heavy*smoothstep(.02,.3,y));
      gl_FragColor=vec4(c,1.);}`, { time: { value: 0 }, heavy: { value: 0.4 }, projInv: { value: new THREE.Matrix4() }, camMat: { value: new THREE.Matrix4() } });
}

function litMat(opts) { // basit sis ve ışıklı malzeme
  return new THREE.ShaderMaterial({
    uniforms: { fk: { value: opts.fk || 1 }, base: { value: new THREE.Color(opts.base) }, flood: { value: new THREE.Color(opts.flood || 0xffffff) }, floodH: { value: opts.floodH || 30 }, y0: { value: opts.y0 || 0 }, emis: { value: opts.emis || 0 }, bands: { value: opts.bands || 0 }, time: { value: 0 } },
    vertexShader: `varying vec3 vW;varying vec3 vN;varying vec3 vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);
      #ifdef USE_INSTANCING
      w=modelMatrix*instanceMatrix*vec4(position,1.);
      #endif
      vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${FOGK}uniform vec3 base,flood;uniform float fk,floodH,y0,emis,bands,time;varying vec3 vW;varying vec3 vN;varying vec3 vL;
      void main(){vec3 n=normalize(vN);float hgt=vW.y-y0;
        float fl=exp(-max(hgt,0.)/floodH);float side=.55+.45*max(dot(n,normalize(vec3(.3,.2,1.))),0.);
        vec3 c=base*flood*fl*side*1.4+base*.03;
        if(bands>0.){float b=step(.55,fract(hgt*bands));c+=flood*b*emis;}else c+=flood*emis;
        float d=length(vW-cameraPosition);c=mix(c,${FOGC},fogK(d,fk));gl_FragColor=vec4(c,1.);}`,
  });
}

export class CityRain {
  constructor(renderer, tex) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, ASPECT, 0.1, 3000);
    const s = this.scene;
    this.sky = skyQuad(); s.add(this.sky);
    const r = rng(2026);
    // binalar
    const NB = 260;
    const bmat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec3 vW;varying vec3 vN;varying vec3 vS;varying float vId;void main(){
        vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);
        vS=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vId=float(gl_InstanceID);
        gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `${GLSL_NOISE}${FOG}varying vec3 vW;varying vec3 vN;varying vec3 vS;varying float vId;
        void main(){vec3 n=normalize(vN);vec3 c=vec3(.035,.035,.04);
          if(abs(n.y)<.5){float u=abs(n.x)>.5?vS.z:vS.x;float v=vW.y;
            float ww=1.5+hash12(vec2(vId,1.))*1.2;vec2 g=vec2(u/ww,v/3.2);vec2 id=floor(g);vec2 f=fract(g);
            float win=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.78);
            float h=hash12(id+vId*7.31);float lit=step(.68,h)*step(1.5,v);
            c=vec3(.03,.03,.035)*(.7+.6*hash12(vec2(vId,4.)))+vec3(.02,.015,.012)*hash12(floor(vec2(u*.5,v*.33))+vId);
            vec3 wc=mix(vec3(1.,.72,.42),vec3(.75,.85,1.),step(.86,h));
            c+=win*(lit*wc*(.35+.6*hash12(id*1.7+vId))+ (1.-lit)*vec3(.025,.03,.04));
            c+=vec3(.25,.16,.1)*exp(-max(vW.y,0.)*.12)*.35;}
          float d=length(vW-cameraPosition);c=mix(c,${FOGC},fogF(d));gl_FragColor=vec4(c,1.);}`,
    });
    const bld = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), bmat, NB);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    let k = 0;
    for (const side of [-1, 1]) {
      let z = 30;
      while (z > -230 && k < NB / 2 * (side + 2) - 2) {
        const w = 10 + r() * 14, d = 12 + r() * 10, h = 12 + Math.pow(r(), 1.5) * 38;
        m4.compose(new THREE.Vector3(side * (17 + w / 2 + r() * 2), 0, z - w / 2), q, new THREE.Vector3(w * .5 + d * .5, h, w));
        bld.setMatrixAt(k++, m4); z -= w + 1 + r() * 5;
      }
    }
    // arka plan blokları
    while (k < NB) {
      const x = (r() - .5) * 700, z = -240 - r() * 500;
      if (Math.abs(x - 30) < 30 && z > -340) continue;
      if (Math.abs(x + 55) < 130 && Math.abs(z + 420) < 110) continue;
      if (Math.abs(x + 75) < 210 && z < -560) continue;
      const w = 12 + r() * 20, h = 10 + Math.pow(r(), 2) * 45;
      m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(w, h, w * (0.6 + r())));
      bld.setMatrixAt(k++, m4);
    }
    s.add(bld);
    // zemin (yansıma)
    this.reflRT = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType });
    this.mirrorCam = this.camera.clone();
    this.texMat = new THREE.Matrix4();
    this.groundMat = new THREE.ShaderMaterial({
      uniforms: { refl: { value: this.reflRT.texture }, texMat: { value: this.texMat }, time: { value: 0 }, wet: { value: 1 } },
      vertexShader: `uniform mat4 texMat;varying vec4 vR;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=texMat*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `${GLSL_NOISE}${FOG}uniform sampler2D refl;uniform float time,wet;varying vec4 vR;varying vec3 vW;
        void main(){vec2 p=vW.xz;
          float pud=smoothstep(.52,.62,fbm(vec3(p*.12,3.)));
          vec2 rip=vec2(vnoise(vec3(p*3.,time*4.)),vnoise(vec3(p*3.+9.,time*4.)))-.5;
          vec2 uv=vR.xy/vR.w;uv+=rip*mix(.012,.004,pud);
          vec3 rc=vec3(0.);float wsum=0.;
          for(int i=-3;i<=3;i++){float fi=float(i);float wgt=exp(-fi*fi*.25);rc+=texture2D(refl,uv+vec2(0.,fi*mix(.006,.0015,pud))).rgb*wgt;wsum+=wgt;}
          rc/=wsum;
          vec3 asph=vec3(.018,.018,.02)*(.7+.6*fbm(vec3(p*2.,1.)));
          float lane=step(abs(abs(vW.x)-.15),.1)*step(.5,fract(vW.z/9.))*step(abs(vW.x),.3);
          float lane2=step(abs(abs(vW.x)-6.),.1)*step(.5,fract(vW.z/6.));
          asph+=vec3(.5)*(lane+lane2)*.35;
          float fres=mix(.35,.85,pud)*wet;
          vec3 c=asph+rc*fres;
          float d=length(vW-cameraPosition);c=mix(c,${FOGC},fogF(d));gl_FragColor=vec4(c,1.);}`,
    });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), this.groundMat);
    s.add(this.ground);
    // sokak lambaları
    const glowTex = dotTexture(128, 0.15);
    this.glowTex = glowTex;
    const poleM = new THREE.MeshBasicMaterial({ color: 0x0c0c0e });
    for (let z = 10; z > -230; z -= 22) {
      for (const sd of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 9, 8), poleM); pole.position.set(sd * 12.5, 4.5, z); s.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.12), poleM); arm.position.set(sd * 11.4, 9, z); s.add(arm);
        const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        g.position.set(sd * 10.4, 8.85, z); g.scale.setScalar(2.4); s.add(g);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 8.8, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .6, .3).multiplyScalar(0.018), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        cone.position.set(sd * 10.4, 4.45, z); s.add(cone);
      }
    }
    // Atakule
    const ak = new THREE.Group(); ak.position.set(32, 0, -300); s.add(ak);
    const prof = [[4.6, 0], [4.2, 10], [3.6, 80], [3.6, 88], [6.5, 91], [10.5, 95], [11.2, 99], [10.4, 104], [6, 107], [2, 108], [0.01, 108]].map(p => new THREE.Vector2(p[0], p[1]));
    const akShaft = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 4).concat([new THREE.Vector2(0.01, 88)]), 48), litMat({ base: 0xdedad2, flood: 0xfff2de, floodH: 40, emis: 0.04, fk: 0.5 }));
    ak.add(akShaft);
    const akTop = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(3), 64), litMat({ base: 0x8fa6b4, flood: 0xd8f0ff, floodH: 1e3, emis: 0.7, bands: 1.1, y0: 0, fk: 0.5 }));
    ak.add(akTop);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 18, 12), litMat({ base: 0xdddddd, flood: 0xffffff, floodH: 1e3, emis: 0.2, fk: 0.5 })); sp.position.y = 117; ak.add(sp);
    this.akRed = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(3, 0.15, 0.1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.akRed.position.set(32, 126.5, -300); this.akRed.scale.setScalar(6); s.add(this.akRed);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.5, .8, 1).multiplyScalar(.18), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(32, 99, -300); halo.scale.setScalar(34); s.add(halo);
    // Anıtkabir (tepe üzerinde sütunlu Şeref Holü)
    const an = new THREE.Group(); an.position.set(-55, 0, -420); an.rotation.y = 0.15; an.scale.setScalar(1.15); s.add(an);
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), litMat({ base: 0x2a2018, flood: 0x8a6040, floodH: 30, fk: 0.6 }));
    hill.scale.set(150, 22, 110); an.add(hill);
    const stone = litMat({ base: 0xf0e4cc, flood: 0xffdcaa, floodH: 30, y0: 22, emis: 0.12, fk: 0.35 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 52), stone); plinth.position.y = 24; an.add(plinth);
    const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(58, 3, 40), stone); plinth2.position.y = 28.5; an.add(plinth2);
    const cella = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 22), litMat({ base: 0x9a8d78, flood: 0xffcf8a, floodH: 20, y0: 30, emis: 0.02, fk: 0.5 })); cella.position.y = 37; an.add(cella);
    const colG = new THREE.CylinderGeometry(0.85, 0.95, 14, 14);
    const cols = [];
    for (let i = 0; i < 14; i++) { const x = -24 + i * (48 / 13); cols.push([x, 15.5], [x, -15.5]); }
    for (let i = 1; i < 7; i++) { const zz = -15.5 + i * (31 / 7); cols.push([-24, zz], [24, zz]); }
    const ci = new THREE.InstancedMesh(colG, stone, cols.length);
    cols.forEach((c, i) => { m4.compose(new THREE.Vector3(c[0], 37, c[1]), q, new THREE.Vector3(1, 1, 1)); ci.setMatrixAt(i, m4); });
    an.add(ci);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(52, 3.4, 35), stone); roof.position.y = 45.6; an.add(roof);
    const attic = new THREE.Mesh(new THREE.BoxGeometry(40, 2.2, 24), stone); attic.position.y = 48.4; an.add(attic);
    // Ankara Kalesi (yüksek tepe, surlar ve kuleler)
    const kl = new THREE.Group(); kl.position.set(-75, 0, -680); s.add(kl);
    const khill = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), litMat({ base: 0x16120f, flood: 0x4a3420, floodH: 50 }));
    khill.scale.set(200, 72, 140); kl.add(khill);
    const wallM = litMat({ base: 0xc8a67a, flood: 0xffb46a, floodH: 25, y0: 66, emis: 0.15, fk: 0.35 });
    const NW = 22;
    for (let i = 0; i < NW; i++) {
      const a = -1.1 + i * (2.2 / (NW - 1)), R = 70;
      const x = Math.sin(a) * R, z = Math.cos(a) * R * 0.6 + 10;
      const hy = 72 * Math.sqrt(Math.max(0, 1 - (x / 200) ** 2 - (z / 140) ** 2));
      const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 2.5), wallM); wall.position.set(x, hy + 3, z); wall.rotation.y = a; kl.add(wall);
      for (let c = -1; c <= 1; c++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 2.5), wallM); cr.position.set(x + Math.cos(a) * c * 2.6, hy + 8.4, z - Math.sin(a) * c * 2.6); cr.rotation.y = a; kl.add(cr); }
      if (i % 4 === 0) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 15, 16), wallM); tw.position.set(x, hy + 5, z + 1); kl.add(tw); }
    }
    // tepelerdeki şehir ışıkları
    const LN = 2400, lp = new Float32Array(LN * 3), lc = new Float32Array(LN * 3);
    for (let i = 0; i < LN; i++) {
      const x = (r() - .5) * 1400, z = -350 - r() * 700;
      const y = Math.max(0, 40 * Math.sin(x * 0.004 + 1) + 30 * Math.sin(z * 0.006)) * r() + 2;
      lp.set([x, y, z], i * 3); const w = r(); lc.set(w > .8 ? [1, 1, 1] : [1, .65, .3], i * 3);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    s.add(new THREE.Points(lg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: tex.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 })));
    // arabalar
    this.cars = [];
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.3, 4.4), new THREE.MeshBasicMaterial({ color: 0x050506 })); body.position.y = 0.75; g.add(body);
      const onc = i % 2 === 0;
      for (const sx of [-0.7, 0.7]) {
        const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: onc ? new THREE.Color(3, 3, 2.7) : new THREE.Color(3, .1, .05), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        l.position.set(sx, 0.75, onc ? 2.25 : -2.25); l.scale.setScalar(onc ? 1.8 : 1.0); g.add(l);
      }
      g.userData = { onc, x: onc ? -4.2 - (i % 4 === 0 ? 3.4 : 0) : 4.0 + (i % 3 === 0 ? 3.2 : 0), z0: -20 - i * 26 - r() * 10, v: onc ? 11 + r() * 3 : -(7 + r() * 3) };
      s.add(g); this.cars.push(g);
    }
    // yağmur çizgileri
    const RN = 9000; this.rainN = RN;
    this.rainSeed = new Float32Array(RN * 4);
    for (let i = 0; i < RN; i++) this.rainSeed.set([(r() - .5) * 50, -r() * 70, r(), 0.8 + r() * 0.4], i * 4);
    this.rainGeo = new THREE.BufferGeometry(); this.rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 6), 3));
    this.rain = new THREE.LineSegments(this.rainGeo, new THREE.LineBasicMaterial({ color: 0xaab8cc, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.rain.frustumCulled = false; s.add(this.rain);
    // kar (giriş sahnesi)
    const SN = 9000; this.snowN = SN; this.snowSeed = new Float32Array(SN * 4);
    for (let i = 0; i < SN; i++) this.snowSeed.set([(r() - .5) * 140, r(), -r() * 160, 0.6 + r() * 0.8], i * 4);
    this.snowGeo = new THREE.BufferGeometry(); this.snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3), 3));
    this.snow = new THREE.Points(this.snowGeo, new THREE.PointsMaterial({ size: 0.55, map: tex.snow, color: 0xdfe8f2, transparent: true, depthWrite: false, opacity: 0.9 }));
    this.snow.frustumCulled = false; s.add(this.snow);
    // su halkaları
    const RIP = 500;
    this.ripMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aK;varying vec2 vUv;varying float vK;void main(){vUv=uv;vK=aK;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv;varying float vK;void main(){float d=length(vUv-.5)*2.;float ring=exp(-pow((d-.8)*12.,2.));gl_FragColor=vec4(vec3(.7,.6,.5)*ring*(1.-vK)*.55,1.);}`,
    });
    this.rip = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.ripMat, RIP);
    this.ripK = new Float32Array(RIP); this.rip.geometry.setAttribute('aK', new THREE.InstancedBufferAttribute(this.ripK, 1));
    this.ripSeed = []; for (let i = 0; i < RIP; i++) this.ripSeed.push([(r() - .5) * 22, -r() * 30, r(), 0.5 + r() * 0.3]);
    this.rip.frustumCulled = false; s.add(this.rip);
    this.m4 = m4; this.q = q;
  }
  update(T) {
    const snowMode = T < 20;
    this.snow.visible = snowMode; this.rain.visible = !snowMode; this.rip.visible = !snowMode;
    this.groundMat.uniforms.wet.value = snowMode ? 0.35 : 1;
    this.sky.material.uniforms.heavy.value = snowMode ? 1 : 0.4;
    let cz;
    if (snowMode) {
      const lt = T - 5.75;
      const up = ss(6.9, 7.9, T);
      cz = 70 - lt * 9;
      this.camera.position.set(6, lerp(62, 48, clamp(lt / 2)) + up * 25, cz);
      this.camera.lookAt(lerp(22, 20, up), lerp(28, 140, up * up), cz - lerp(300, 120, up));
      this.camera.updateMatrixWorld();
      const pos = this.snowGeo.attributes.position.array, sd = this.snowSeed;
      for (let i = 0; i < this.snowN; i++) {
        const sp = sd[i * 4 + 3];
        const y = 100 - ((sd[i * 4 + 1] + T * 0.05 * sp) % 1) * 100;
        pos[i * 3] = sd[i * 4] + Math.sin(T * 0.7 * sp + i) * 1.2 + 6; pos[i * 3 + 1] = y; pos[i * 3 + 2] = cz + 10 + sd[i * 4 + 2];
      }
      this.snowGeo.attributes.position.needsUpdate = true;
      this.sky.material.uniforms.time.value = T; this.groundMat.uniforms.time.value = T;
      return;
    }
    const lt = T - 37.0;
    const dn = ease(clamp(lt / 2.6));
    cz = lerp(40, 2, dn) - lt * 1.5;
    this.camera.position.set(lerp(6, 1.2, dn), lerp(42, 1.55, dn), cz);
    this.camera.lookAt(lerp(22, 3, dn), lerp(30, 10, dn), cz - lerp(300, 60, dn));
    this.camera.updateMatrixWorld();
    const u = this.sky.material.uniforms; u.time.value = T;
    this.groundMat.uniforms.time.value = T;
    this.akRed.material.opacity = 0.35 + 0.65 * (Math.sin(T * 4) > 0 ? 1 : 0.2);
    for (const c of this.cars) { const d = c.userData; c.position.set(d.x, 0, d.z0 + d.v * lt + cz * 0.0 + (d.onc ? 0 : -lt * 2)); }
    // yağmur
    const pos = this.rainGeo.attributes.position.array, sd = this.rainSeed;
    for (let i = 0; i < this.rainN; i++) {
      const x = sd[i * 4], z = cz + sd[i * 4 + 1] * (0.4 + sd[i * 4 + 2] * 0.6) - 1, sp = sd[i * 4 + 3];
      const y = 22 - ((sd[i * 4 + 2] * 7.3 + T * 1.1 * sp) % 1) * 22;
      pos.set([x, y, z, x + 0.06, y + 0.55, z], i * 6);
    }
    this.rainGeo.attributes.position.needsUpdate = true;
    // halkalar
    const V = new THREE.Vector3(), S = new THREE.Vector3();
    this.ripSeed.forEach((s, i) => {
      const k = (s[2] + T / s[3]) % 1;
      V.set(s[0], 0.02, cz - 2 + s[1]);
      const sz = 0.05 + k * 0.45; this.m4.compose(V, this.q, S.set(sz, 1, sz)); this.rip.setMatrixAt(i, this.m4); this.ripK[i] = k;
    });
    this.rip.instanceMatrix.needsUpdate = true; this.rip.geometry.attributes.aK.needsUpdate = true;
  }
  render(renderer, target, T) {
    const cam = this.camera, mc = this.mirrorCam;
    mc.copy(cam);
    mc.position.set(cam.position.x, -cam.position.y, cam.position.z);
    const tgt = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); tgt.y = -tgt.y;
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); up.y = -up.y;
    mc.up.copy(up); mc.lookAt(tgt); mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix);
    this.texMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    const su = this.sky.material.uniforms;
    const vis = [this.rip.visible, this.rain.visible, this.snow.visible];
    this.ground.visible = false; this.rip.visible = false; this.rain.visible = false; this.snow.visible = false;
    su.projInv.value.copy(mc.projectionMatrixInverse); su.camMat.value.copy(mc.matrixWorld);
    renderer.setRenderTarget(this.reflRT); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(this.scene, mc);
    this.ground.visible = true; [this.rip.visible, this.rain.visible, this.snow.visible] = vis;
    su.projInv.value.copy(cam.projectionMatrixInverse); su.camMat.value.copy(cam.matrixWorld);
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(this.scene, cam);
  }
}

export class Windshield {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.q = bgQuad(`${GLSL_NOISE}uniform float time;varying vec2 vUv;
      vec3 bokeh(vec2 uv,float t){vec3 c=mix(vec3(.02,.018,.02),vec3(.10,.06,.045),smoothstep(.2,.65,uv.y)*smoothstep(1.,.55,uv.y));
        for(int L=0;L<3;L++){float fl=float(L);float sc=7.+fl*5.;vec2 g=vec2(uv.x*sc*.5625,uv.y*sc)+vec2(t*(.08+fl*.05),0.);
          vec2 id=floor(g);vec2 f=fract(g)-.5;
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j);vec2 cid=id+o;float h=hash12(cid+fl*31.);
            if(h<.84)continue;vec2 pos=o+vec2(hash12(cid*1.3),hash12(cid*2.1))-.5-f;
            float rad=.28+.22*hash12(cid*3.7);float d=length(pos);
            float disk=smoothstep(rad,rad*.82,d)*(.6+.4*smoothstep(rad*.4,rad,d));
            float k=hash12(cid*5.1);vec3 col=k<.6?vec3(1.,.55,.2):k<.88?vec3(1.,.88,.72):vec3(1.,.15,.07);
            float yb=smoothstep(.15,.45,uv.y)*smoothstep(.95,.6,uv.y);
            c+=col*disk*(.5+.7*hash12(cid*9.))*yb*(1.2-fl*.25);}}
        return c;}
      void main(){vec2 uv=vUv;float t=time;vec3 c=bokeh(uv,t)*.8;
        vec2 a=vec2(uv.x*.5625,uv.y);vec3 add=vec3(0.);
        // sabit damlalar
        for(int L=0;L<2;L++){float fl=float(L);float sc=16.+fl*14.;vec2 g=a*sc;vec2 id=floor(g);vec2 f=fract(g)-.5;
          float h=hash12(id+fl*7.);float born=h*3.2;
          if(t>born){vec2 p=vec2(hash12(id*1.7),hash12(id*2.3))-.5;p*=.6;float rad=(.12+.22*hash12(id*4.1))*smoothstep(born,born+.15,t);
            vec2 d=f-p;float dl=length(d*vec2(1.,.9));
            if(dl<rad){vec2 n=d/rad;vec2 ruv=uv-n*vec2(.06,.1)*(1.-fl*.4);vec3 rc=bokeh(vec2(ruv.x,1.-ruv.y)*.6+.2,t)*1.5+vec3(.16,.11,.08);
              float rim=smoothstep(rad*.6,rad,dl);c=mix(c,rc*(1.-rim*.6)+vec3(.9,.8,.7)*pow(max(0.,-n.y-.1),6.)*.0+vec3(1.)*smoothstep(.2,.0,length(n-vec2(-.3,.35)))*.25,1.);}}}
        // kayan damlalar
        for(int i=0;i<7;i++){float fi=float(i);float x=fract(hash12(vec2(fi,3.))+.07)*.56;float sp=.12+.12*hash12(vec2(fi,5.));
          float y=1.1-fract(hash12(vec2(fi,9.))+t*sp)*1.3;vec2 d=a-vec2(x,y);
          float tr=smoothstep(.006,.0,abs(d.x+sin(a.y*40.+fi)*.002))*step(0.,d.y)*smoothstep(.25,0.,d.y);
          c=mix(c,bokeh(uv+vec2(.01,0.),t)*.9,tr*.6);
          float dl=length(d*vec2(1.,.8));if(dl<.018){vec2 n=d/.018;c=bokeh(uv-n*.08,t)*1.9+vec3(1.)*smoothstep(.3,0.,length(n-vec2(-.3,.4)))*.3;}}
        c*=mix(.35,1.,smoothstep(.0,.22,uv.y));
        gl_FragColor=vec4(c,1.);}`, { time: { value: 0 } });
    this.scene.add(this.q);
  }
  update(T) { this.q.material.uniforms.time.value = T - 40.1 + 0.6; }
}
