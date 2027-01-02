import * as T from 'three';
export { T };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
export const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export const mesh = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
export const box = (w, h, d, m, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p);
export const std = (c, r = .7, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o });
export function ctex(w, h, f, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); } return t; }
const tl = new T.TextureLoader();
export async function img(u, srgb, rx, ry) { const t = await tl.loadAsync(u); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (rx) t.repeat.set(rx, ry); return t; }
export const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// --- ıslak zemin: düzlem yansıması ---
export const mir = { rt: new T.WebGLRenderTarget(540, 960, { type: T.HalfFloatType }), cam: new T.PerspectiveCamera(), mat: new T.Matrix4() };
const uM = { value: mir.rt.texture }, uX = { value: mir.mat };
export function wet(m, k, pud = 1) { // k: ıslaklık, pud: birikinti
  m.onBeforeCompile = s => {
    s.uniforms.tM = uM; s.uniforms.xM = uX;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nwP=(modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP;uniform sampler2D tM;uniform mat4 xM;${NOISE}\nfloat pudM(){float a=n3(vec3(wP.xz*.55,3.))*.65+n3(vec3(wP.xz*1.7,9.))*.35;return smoothstep(.56,.66,a)*${pud.toFixed(2)};}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat pd=pudM();float wn=n3(vec3(wP.xz*2.3,1.));diffuseColor.rgb*=mix(.78,.5,pd);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*mix(.5,.95,wn),.05,pd);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pd*.9));')
      .replace('#include <opaque_fragment>', `vec4 mq=xM*vec4(wP,1.);vec2 mu=mq.xy/mq.w;vec3 wN=(vec4(normal,0.)*viewMatrix).xyz;mu+=wN.xz*mix(.05,.02,pd);float bl=mix(.022,.0025,pd);vec3 rf=vec3(0.);float rw=0.;for(int i=-3;i<=3;i++){float f=float(i)/3.;float w=1.-abs(f)*.6;rf+=min(texture2D(tM,mu+vec2(f*bl*.35,f*bl)).rgb,vec3(3.))*w;rw+=w;}rf/=rw;
      float nv=clamp(dot(normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz),0.,1.);float fr=.04+.96*pow(1.-nv,4.);float kk=clamp(mix(fr*.75*${k.toFixed(2)}*mix(.5,1.1,wn),fr*1.0+.06,pd),0.,.92)*step(.3,wN.y);outgoingLight=mix(outgoingLight,rf,kk);\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'w' + k + '_' + pud; return m;
}
export function mirror(gl, scene, cam, hide) { // y=0 düzlemine göre yansıt
  const c = mir.cam, p = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), d = new T.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), u = new T.Vector3(0, 1, 0).transformDirection(cam.matrixWorld);
  c.position.set(p.x, -p.y, p.z); c.up.set(u.x, -u.y, u.z).negate(); c.up.set(-u.x, u.y, -u.z); c.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  mir.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  hide.forEach(h => h.visible = false); gl.setRenderTarget(mir.rt); gl.render(scene, c); hide.forEach(h => h.visible = true);
}
