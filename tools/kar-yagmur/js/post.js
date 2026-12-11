import { THREE, W, H } from './common.js';

const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export class Post {
  constructor(renderer, scale = 1) {
    this.r = renderer;
    const w = Math.round(W * scale), h = Math.round(H * scale);
    const mk = (ww, hh, s = 0) => new THREE.WebGLRenderTarget(ww, hh, { type: THREE.HalfFloatType, samples: s, depthBuffer: s > 0 || ww === w });
    this.A = mk(w, h, 4); this.B = mk(w, h, 4);
    this.b1 = mk(w >> 2, h >> 2); this.b2 = mk(w >> 2, h >> 2);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.quad);
    this.bright = new THREE.ShaderMaterial({
      uniforms: { a: { value: null }, b: { value: null }, mixF: { value: 0 }, thr: { value: 1.0 } }, vertexShader: VS,
      fragmentShader: `uniform sampler2D a,b;uniform float mixF,thr;varying vec2 vUv;
      void main(){vec3 c=mix(texture2D(a,vUv).rgb,texture2D(b,vUv).rgb,mixF);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(thr,thr*2.,l),1.);}`,
    });
    this.blur = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VS,
      fragmentShader: `uniform sampler2D t;uniform vec2 dir;varying vec2 vUv;
      void main(){vec3 s=texture2D(t,vUv).rgb*.227;
      s+=(texture2D(t,vUv+dir*1.38).rgb+texture2D(t,vUv-dir*1.38).rgb)*.316;
      s+=(texture2D(t,vUv+dir*3.23).rgb+texture2D(t,vUv-dir*3.23).rgb)*.07;gl_FragColor=vec4(s,1.);}`,
    });
    this.final = new THREE.ShaderMaterial({
      uniforms: {
        a: { value: null }, b: { value: null }, bl: { value: null }, mixF: { value: 0 }, bloom: { value: .6 },
        expo: { value: 1 }, fade: { value: 0 }, white: { value: 0 }, time: { value: 0 }, vig: { value: .35 }, mixMode: { value: 0 },
      }, vertexShader: VS,
      fragmentShader: `uniform sampler2D a,b,bl;uniform float mixF,bloom,expo,fade,white,time,vig,mixMode;varying vec2 vUv;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
      void main(){
        float m=mixF;
        if(mixMode>.5){float n=h(floor(vUv*vec2(54.,96.)))*.25;m=smoothstep(n,n+.75,mixF);}
        vec3 c=mix(texture2D(a,vUv).rgb,texture2D(b,vUv).rgb,m);
        c+=texture2D(bl,vUv).rgb*bloom;
        c=aces(c*expo);
        c=mix(c,vec3(.93,.95,.97),white);
        vec2 q=vUv-.5;q.x*=.62;c*=1.-vig*dot(q,q)*2.2;
        c=pow(c,vec3(1./2.2));
        c+= (h(vUv*vec2(1080.,1920.)+fract(time*7.13)*100.)-.5)*.035;
        c*=1.-fade;
        gl_FragColor=vec4(c,1.);}`,
    });
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  compose(o) {
    const r = this.r;
    this.bright.uniforms.a.value = this.A.texture; this.bright.uniforms.b.value = this.B.texture;
    this.bright.uniforms.mixF.value = o.mixF; this.bright.uniforms.thr.value = o.thr ?? 0.9;
    this.pass(this.bright, this.b1);
    const px = 1 / this.b1.width, py = 1 / this.b1.height;
    for (let i = 0; i < 2; i++) {
      this.blur.uniforms.t.value = this.b1.texture; this.blur.uniforms.dir.value.set(px * (1 + i), 0); this.pass(this.blur, this.b2);
      this.blur.uniforms.t.value = this.b2.texture; this.blur.uniforms.dir.value.set(0, py * (1 + i)); this.pass(this.blur, this.b1);
    }
    const u = this.final.uniforms;
    u.a.value = this.A.texture; u.b.value = this.B.texture; u.bl.value = this.b1.texture;
    u.mixF.value = o.mixF; u.bloom.value = o.bloom ?? .6; u.expo.value = o.expo ?? 1; u.fade.value = o.fade ?? 0;
    u.white.value = o.white ?? 0; u.time.value = o.time; u.vig.value = o.vig ?? .35; u.mixMode.value = o.mixMode ?? 0;
    this.pass(this.final, null);
  }
}
