// SAHNE 1: Uzaydan Dünya'ya, Türkiye 3B haritası, Ankara üzerinde bulut ve kar
import { THREE, ASPECT, clamp, ss, lerp, ease, rng, GLSL_NOISE, puffTexture, snowTexture, bgQuad } from './common.js';

const D2R = Math.PI / 180;
function latLon(lat, lon, r = 1) {
  const phi = (lon + 180) * D2R, la = lat * D2R;
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la), Math.sin(la), Math.sin(phi) * Math.cos(la)).multiplyScalar(r);
}
const ANK = { lat: 39.93, lon: 32.86 };
const KX = Math.cos(39 * D2R);
export const mapXY = (lon, lat) => new THREE.Vector2((lon - 35) * KX, -(lat - 39));

export class Globe {
  constructor(renderer, tex) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, ASPECT, 0.01, 200);
    const s = this.scene;
    // yıldızlar
    const r = rng(7), N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(80);
      pos.set([v.x, v.y, v.z], i * 3);
      const b = Math.pow(r(), 3) * 2.2 + 0.15, w = r();
      col.set([b * (0.85 + w * .15), b * .92, b * (1.05 - w * .1)], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    s.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: tex.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

    this.earth = new THREE.Group(); s.add(this.earth);
    const eg = new THREE.SphereGeometry(1, 160, 100);
    const em = new THREE.ShaderMaterial({
      uniforms: { day: { value: tex.day }, night: { value: tex.night }, spec: { value: tex.spec }, nrm: { value: tex.normal }, sun: { value: new THREE.Vector3(-1, .35, .55).normalize() } },
      vertexShader: `varying vec2 vUv;varying vec3 vN;varying vec3 vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform sampler2D day,night,spec,nrm;uniform vec3 sun;varying vec2 vUv;varying vec3 vN;varying vec3 vW;
      void main(){vec3 n=normalize(vN);vec3 tn=texture2D(nrm,vUv).xyz*2.-1.;
        vec3 up=vec3(0,1,0);vec3 t=normalize(cross(up,n));vec3 b=cross(n,t);vec3 N=normalize(n+ (t*tn.x+b*tn.y)*.35);
        float d=dot(N,sun);float dl=smoothstep(-.15,.25,d);
        vec3 c=pow(texture2D(day,vUv).rgb,vec3(2.2))*1.35;
        vec3 nl=pow(texture2D(night,vUv).rgb,vec3(2.2))*vec3(1.,.8,.55)*1.6;
        vec3 V=normalize(cameraPosition-vW);float sp=texture2D(spec,vUv).r;
        float s=pow(max(dot(reflect(-sun,n),V),0.),40.)*sp*.6;
        vec3 col=c*max(d,0.)*1.1+c*.03+nl*(1.-dl)+vec3(1.,.9,.75)*s*dl;
        float f=pow(1.-max(dot(n,V),0.),3.);col+=vec3(.35,.6,1.)*f*.5*dl;
        gl_FragColor=vec4(col,1.);}`,
    });
    this.earth.add(new THREE.Mesh(eg, em)); this.earthMat = em;
    const cm = new THREE.MeshLambertMaterial({ map: tex.clouds, transparent: true, opacity: .75, depthWrite: false });
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(1.008, 120, 80), cm);
    this.earth.add(this.clouds);
    const atm = new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      uniforms: { sun: { value: new THREE.Vector3(-1, .35, .55).normalize() } },
      vertexShader: `varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform vec3 sun;varying vec3 vN;varying vec3 vW;void main(){vec3 V=normalize(cameraPosition-vW);float i=pow(clamp(1.-abs(dot(-vN,V))*1.0,0.,1.),2.2);float l=smoothstep(-.4,.6,dot(-vN,sun)*-1.+.3);gl_FragColor=vec4(vec3(.3,.6,1.)*i*1.6*(.25+l),1.);}`,
    });
    this.earth.add(new THREE.Mesh(new THREE.SphereGeometry(1.06, 96, 64), atm));
    s.add(new THREE.DirectionalLight(0xffffff, 2.2).translateX(-5).translateY(2).translateZ(3));
    s.add(new THREE.AmbientLight(0x223344, .4));
    // Türkiye sınırı
    const pts = [];
    for (const poly of tex.trGeo) { const ring = poly[0]; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; pts.push(latLon(a[1], a[0], 1.003), latLon(b[1], b[0], 1.003)); } }
    const lg = new THREE.BufferGeometry().setFromPoints(pts);
    this.border = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.earth.add(this.border);
    this.trDir = latLon(39.0, 35.0).normalize();
  }
  update(T) {
    const p = ease(clamp(T / 3.2));
    this.earth.rotation.y = lerp(1.1, 0.0, easeOutQ(clamp(T / 3.3)));
    this.clouds.rotation.y = T * 0.01;
    this.earth.updateMatrixWorld();
    const tw = this.trDir.clone().applyMatrix4(new THREE.Matrix4().extractRotation(this.earth.matrixWorld));
    const dist = lerp(7.5, 1.95, p);
    const side = new THREE.Vector3(0, 1, 0).cross(tw).normalize();
    const camPos = tw.clone().multiplyScalar(dist).add(side.multiplyScalar(lerp(1.2, 0, p))).add(new THREE.Vector3(0, lerp(.8, -0.05, p), 0));
    this.camera.position.copy(camPos);
    this.camera.lookAt(tw.clone().multiplyScalar(lerp(0, 0.95, p)));
    this.border.material.opacity = ss(1.6, 2.6, T) * 0.9;
    this.earthMat.uniforms.sun.value.copy(tw).multiplyScalar(1.0).add(new THREE.Vector3(-0.9, 0.5, 0.2)).normalize();
  }
}
const easeOutQ = t => 1 - Math.pow(1 - t, 2.4);

export class TurkeyMap {
  constructor(renderer, tex) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, ASPECT, 0.05, 400);
    const s = this.scene;
    s.fog = new THREE.FogExp2(0x0a1220, 0.0);
    // maske tuvali: lon 22..48, lat 33..45
    this.LON0 = 10; this.LON1 = 60; this.LAT0 = 25; this.LAT1 = 53;
    const cw = 3000, ch = Math.round(cw * (28 / (50 * KX)));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const x = cv.getContext('2d');
    const toC = (lon, lat) => [(lon - this.LON0) / (this.LON1 - this.LON0) * cw, (this.LAT1 - lat) / (this.LAT1 - this.LAT0) * ch];
    x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch);
    x.filter = 'blur(3px)'; x.fillStyle = '#fff';
    for (const poly of tex.trGeo) { x.beginPath(); poly[0].forEach((p, i) => { const [a, b] = toC(p[0], p[1]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); }
    const trMask = new THREE.CanvasTexture(cv);
    const geo = new THREE.PlaneGeometry(50 * KX, 28, 1100, 780);
    geo.rotateX(-Math.PI / 2);
    const cx = (35 - (this.LON0 + this.LON1) / 2) * KX;
    geo.translate(-cx, 0, (39 - (this.LAT0 + this.LAT1) / 2)); // harita merkezi lon 35'e göre
    const mat = new THREE.ShaderMaterial({
      uniforms: { tr: { value: trMask }, spec: { value: tex.spec }, day: { value: tex.day }, time: { value: 0 }, glow: { value: 0 }, ank: { value: mapXY(ANK.lon, ANK.lat) }, ankGlow: { value: 0 }, fogD: { value: 0 } },
      vertexShader: `${GLSL_NOISE}
      uniform sampler2D tr,spec;varying vec2 vLL;varying float vH;varying float vTr;varying float vLand;varying vec3 vW;
      void main(){vec3 p=position;float lon=35.+p.x/${KX.toFixed(6)};float lat=39.-p.z;vLL=vec2(lon,lat);
        vec2 mu=vec2((lon-10.)/50.,(lat-25.)/28.);
        float trm=texture2D(tr,mu).r;vec2 gu=vec2((lon+180.)/360.,(lat+90.)/180.);
        float land=max(trm,1.-smoothstep(.25,.6,texture2D(spec,gu).r));
        vec2 q=p.xz*1.6;
        float f1=fbm(vec3(q,2.)),f2=fbm(vec3(q*3.1,5.));
        float h=(.55*f1*f1*1.6+.35*f2*f2+.1*fbm(vec3(q*8.,7.)))*smoothstep(.25,.75,land);
        h*=.6+.6*smoothstep(-8.,7.,p.x);
        vH=h;vTr=trm;vLand=land;p.y=h*.26;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `${GLSL_NOISE}
      uniform float time,glow,ankGlow,fogD;uniform vec2 ank;uniform sampler2D day;varying vec2 vLL;varying float vH;varying float vTr;varying float vLand;varying vec3 vW;
      void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.y<0.)n=-n;
        vec3 L=normalize(vec3(-.6,.7,.35));float d=max(dot(n,L),0.);
        vec2 gu=vec2((vLL.x+180.)/360.,(vLL.y+90.)/180.);vec3 sat=pow(texture2D(day,gu).rgb,vec3(2.2));
        float land=smoothstep(.35,.65,vLand);
        vec3 ground=sat*1.2*(.85+.3*fbm(vec3(vW.xz*9.,2.)));
        ground=mix(ground,vec3(dot(ground,vec3(.3,.5,.2))),.25);
        float snow=smoothstep(.62,.78,vH+fbm(vec3(vW.xz*6.,5.))*.12);ground=mix(ground,vec3(.8,.83,.88),snow*.8);
        vec3 V=normalize(cameraPosition-vW);float spc=pow(max(dot(reflect(-L,vec3(0,1,0)),V),0.),60.);
        vec3 sea=vec3(.006,.018,.04)+vec3(.01,.025,.05)*fbm(vec3(vW.xz*3.,time*.1))+vec3(.5,.45,.4)*spc*.25;
        vec3 col=mix(sea,ground*(.12+d*1.25),land);
        float other=1.-smoothstep(.3,.7,vTr);col=mix(col,col*vec3(.55,.6,.7),other*land*.6);
        float edge=1.-abs(vTr-.5)*2.;edge=smoothstep(.55,1.,edge);
        col+=vec3(1.,.82,.5)*edge*glow*1.8;
        float da=length(vW.xz-ank);col+=vec3(1.,.75,.4)*exp(-da*da*60.)*ankGlow*3.;
        float fd=1.-exp(-length(vW-cameraPosition)*fogD);col=mix(col,vec3(.05,.07,.1),fd);
        gl_FragColor=vec4(col,1.);}`,
      extensions: { derivatives: true },
    });
    this.terrain = new THREE.Mesh(geo, mat);
    s.add(this.terrain);
    this.mat = mat;
    // Ankara işaretçisi
    const a = mapXY(ANK.lon, ANK.lat);
    this.ank = new THREE.Vector3(a.x, 0.25, a.y);
    const ringM = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), ringM);
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.set(a.x, 0.3, a.y); s.add(this.ring);
    // bulutlar (hacimsel sprite kümeleri)
    const r = rng(11);
    this.puffs = [];
    const ptex = [puffTexture(3), puffTexture(5), puffTexture(9)];
    const cg = new THREE.Group(); s.add(cg); this.cloudGroup = cg;
    for (let i = 0; i < 480; i++) {
      const ang = r() * Math.PI * 2, rad = Math.pow(r(), 0.6) * 3.2;
      const px = a.x + Math.cos(ang) * rad * 1.3 + (r() - .5) * .6, pz = a.y + Math.sin(ang) * rad;
      const py = 0.95 + r() * 0.55 + Math.max(0, 1.2 - rad) * 0.35;
      const m = new THREE.SpriteMaterial({ map: ptex[i % 3], transparent: true, depthWrite: false, opacity: 0, fog: false });
      const sp = new THREE.Sprite(m);
      sp.position.set(px, py, pz);
      const sc = 0.45 + r() * 0.9;
      sp.userData = { base: sp.position.clone(), sc, rad, t0: 3.9 + rad * 0.45 + r() * 0.6, shade: 0.55 + (py - .9) * .6 + r() * .1, rot: r() * 6 };
      m.rotation = sp.userData.rot;
      cg.add(sp); this.puffs.push(sp);
    }
    // kar
    const SN = 2600, sp = new Float32Array(SN * 3), sd = new Float32Array(SN * 4);
    for (let i = 0; i < SN; i++) {
      const ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * 2.6;
      sd.set([a.x + Math.cos(ang) * rad * 1.2, a.y + Math.sin(ang) * rad, r(), 0.4 + r() * 0.6], i * 4);
    }
    const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.snowData = sd; this.snowGeo = sgeo;
    this.snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.022, map: tex.snow, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
    s.add(this.snow);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); s.add(this.sun);
  }
  update(T) {
    const s = this.scene;
    this.mat.uniforms.time.value = T;
    this.mat.uniforms.glow.value = ss(2.6, 3.4, T) * (1 - ss(5.5, 7, T) * 0.6);
    this.mat.uniforms.ankGlow.value = ss(3.8, 4.6, T) * (1 - ss(6.0, 7.0, T));
    // kamera: Türkiye üstünden Ankara'ya dalış
    const p = ease(clamp((T - 2.8) / 3.5));
    const a = this.ank;
    const cp = ease(clamp((T - 2.8) / 2.4));
    const center = new THREE.Vector3(lerp(0, a.x, cp), 0, lerp(0, a.z, cp));
    const h = lerp(43, 6.2, Math.pow(p, 0.8));
    const tilt = lerp(0.001, 0.75, ss(3.4, 6.3, T));
    const back = h * Math.tan(tilt) * 0.8;
    this.camera.position.set(center.x + lerp(0, 0.6, p), h, center.z + back + 0.001);
    this.camera.up.set(0, 0, -1).lerp(new THREE.Vector3(0, 1, 0), ss(3.2, 5.5, T)).normalize();
    this.camera.lookAt(center.x, 0.6 * p, center.z - lerp(0, 0.4, p));
    // halka
    const rp = ((T - 3.8) % 1.2) / 1.2;
    this.ring.scale.setScalar(0.08 + rp * 0.5);
    this.ring.material.opacity = (1 - rp) * ss(3.8, 4.3, T) * (1 - ss(5.6, 6.4, T)) * 0.9;
    // bulutlar
    for (const sp of this.puffs) {
      const u = sp.userData;
      const k = ss(u.t0, u.t0 + 1.4, T);
      sp.position.copy(u.base); sp.position.x += Math.sin(T * .3 + u.rot) * 0.08 + T * 0.03;
      sp.scale.setScalar(u.sc * lerp(0.4, 1, k));
      const sh = clamp(u.shade, .3, 1.0) * lerp(1.0, 0.62, ss(5, 7, T));
      sp.material.color.setRGB(sh, sh * 1.02, sh * 1.07);
      sp.material.opacity = k;
    }
    // kar
    const sd = this.snowData, pos = this.snowGeo.attributes.position.array;
    const so = ss(5.3, 6.2, T);
    for (let i = 0; i < sd.length / 4; i++) {
      const sp = sd[i * 4 + 3];
      const y = 1.0 - ((sd[i * 4 + 2] + T * 0.12 * sp) % 1) * 1.0;
      pos[i * 3] = sd[i * 4] + Math.sin(T * 1.3 + i) * 0.02; pos[i * 3 + 1] = y; pos[i * 3 + 2] = sd[i * 4 + 1];
    }
    this.snowGeo.attributes.position.needsUpdate = true;
    this.snow.material.opacity = so;
    this.mat.uniforms.fogD.value = ss(5.5, 7.5, T) * 0.12;
  }
}
