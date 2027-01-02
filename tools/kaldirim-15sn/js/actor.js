// Rocketbox insanları: klip karıştırma, kemik eki, çamur lekesi
import { T, img, NOISE } from './u.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
const mg = new T.LoadingManager(); mg.setURLModifier(u => /\.(tga|png|jpg|psd)$/i.test(u) ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' : u);
const F = new FBXLoader(mg); const clips = {}, base = {};
export async function loadClip(n) { const o = await F.loadAsync(`build/an/${n}.max.fbx`), c = o.animations[0]; const k = c.tracks.find(t => t.name === 'Bip01.position'), v = k.values, N = v.length / 3; const dz = v[v.length - 1] - v[2], dx = v[v.length - 3] - v[0], T0 = k.times[0], D = k.times[N - 1] - T0; c.travel = /walk/.test(n) ? dz / 100 : 0;
  const z0 = v[2], x0 = v[0]; for (let i = 0; i < N; i++) { const u = (k.times[i] - T0) / D; v[i * 3 + 2] -= z0 + (c.travel ? dz * u : 0); v[i * 3] -= x0 + (c.travel ? dx * u : 0); } clips[n] = c; return c; }
export async function loadBody(n, c) {
  const o = await F.loadAsync(`build/ch/${n}.fbx`); const tx = {};
  for (const k of ['body', 'head', 'opacity']) try { tx[k] = await img(`build/ch/${c}_${k}_color.${k === 'opacity' ? 'png' : 'jpg'}`, true); if (k !== 'opacity') tx[k + 'N'] = await img(`build/ch/${c}_${k}_normal.jpg`); } catch (e) { }
  const jobs = []; o.traverse(m => { if (m.isMesh) { const mk = x => { const k = /head/.test(x.name) ? 'head' : /opac/.test(x.name) ? 'opacity' : 'body'; const q = new T.MeshStandardMaterial({ map: tx[k], roughness: k === 'head' ? .55 : .82, normalMap: tx[k + 'N'] || null, envMapIntensity: .9 }); q.name = k; if (k === 'opacity') { q.alphaTest = .35; q.side = 2; q.roughness = .95; q.envMapIntensity = .35; } return q; }; m.material = Array.isArray(m.material) ? m.material.map(mk) : mk(m.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
  base[n] = o; return o;
}
const ax = new T.Quaternion(), pq = new T.Quaternion();
export class Actor {
  constructor(n) { this.o = clone(base[n]); this.o.scale.setScalar(.01); this.g = new T.Group(); this.g.add(this.o); this.mx = new T.AnimationMixer(this.o); this.A = {}; this.b = {}; this.o.traverse(x => { if (x.isBone || /^Bip01/.test(x.name)) this.b[x.name.replace('Bip01', '')] ||= x; }); this.uS = { value: new T.Vector4() }; this.rest = {}; for (const k in this.b) this.rest[k] = this.b[k].quaternion.clone(); }
  pose(L) { for (const k in this.A) this.A[k].setEffectiveWeight(0); let s = 0; L.forEach(l => s += l[2]); for (const [n, t, w] of L) { const c = clips[n]; const a = this.A[n] ||= (() => { const a = this.mx.clipAction(c); a.play(); return a; })(); a.enabled = true; a.paused = false; a.time = c.travel ? ((t % c.duration) + c.duration) % c.duration : T.MathUtils.clamp(t, 0, c.duration - .01); a.setEffectiveWeight(w / s); } this.mx.update(0); this.g.updateMatrixWorld(true); }
  rot(name, axis, ang) { const b = this.b[name]; if (!b || !ang) return; b.parent.getWorldQuaternion(pq); ax.setFromAxisAngle(axis, ang); const inv = pq.clone().invert(); b.quaternion.premultiply(inv.multiply(ax).multiply(pq)); b.updateMatrixWorld(true); }
  at(name) { return new T.Vector3().setFromMatrixPosition(this.b[name].matrixWorld); }
  stain(pantsBeige) { // çamur maskesi: bağlama pozundaki konuma göre
    const u = this.uS, e = this.eye || new T.Vector3(3.2, 169, 10);
    this.o.traverse(m => { if (!m.isMesh) return; const f = x => { const q = x.clone(), head = x.name !== 'body'; q.onBeforeCompile = s => { s.uniforms.uS = u;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(bindMatrix*vec4(position,1.)).xyz;');
      const hr = x.name === 'opacity'; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB;uniform vec4 uS;${NOISE}\nfloat splat(vec3 p,float s,float c){p/=s;vec3 b=floor(p),f=fract(p);float m=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 o=vec3(float(i),float(j),float(k)),h=vec3(h3(b+o),h3(b+o+5.3),h3(b+o+11.7));float r=h3(b+o+23.1);if(r<c){float q=.12+.42*r*h.x/max(c,.3);m=max(m,1.-smoothstep(q*.8,q,length(o+h-f)));}}return m;}`)
        .replace('#include <map_fragment>', `#include <map_fragment>\n${pantsBeige && !head ? 'if(vB.y>8.5&&vB.y<101.&&abs(vB.x)<32.){float l=dot(diffuseColor.rgb,vec3(.33));float k=1.-smoothstep(.05,.12,l);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.44,.34)*(.55+l*14.),k);}' : ''}
        vec3 sp=vB+vec3(n3(vB*.35),n3(vB*.35+7.),n3(vB*.35+13.))*3.-1.5;
        float z1=uS.x*(1.-smoothstep(22.,88.,vB.y));vec2 q=(vB.xy-vec2(3.,121.))/vec2(25.,36.);float z2=uS.y*exp(-dot(q,q)*.9)*smoothstep(-9.,-3.,vB.z)*step(90.,vB.y);z2=max(z2,uS.w*(1.-smoothstep(135.,152.,vB.y)));float ec=length((vec3(abs(vB.x),vB.yz)-vec3(${e.x.toFixed(2)},${e.y.toFixed(2)},${e.z.toFixed(2)}))*vec3(1.,1.25,.5));float z3=uS.z*smoothstep(150.,158.,vB.y)*smoothstep(1.7,2.5,ec);float z=max(z1,max(z2,z3));
        float md=0.,hl=0.;if(z>.01){float big=n3(sp*.16)*.5+n3(sp*.42)*.32+n3(vB*1.5)*.18;float th=mix(.98,.2,clamp(z,0.,1.));md=max(splat(sp,7.5,z*.85),max(splat(sp+31.,3.1,z*.8),splat(sp+71.,1.5,z*.55)));md=max(md,smoothstep(th,th+.04,big));hl=smoothstep(th-.16,th+.02,big)*.45;md*=smoothstep(1.7,2.5,ec);}
        float mn=n3(vB*1.3)*.6+n3(vB*4.)*.4;diffuseColor.rgb*=1.-hl*(1.-md);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.031,.017),vec3(.125,.082,.047),mn),md*.96);${hr ? 'md*=.0;' : ''}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38,md);'); }; q.customProgramCacheKey = () => 'st' + q.name + pantsBeige; return q; }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); });
  }
}
export { clips };
// Yürüyüşte ayağın yere bastığı an: {t, x, z} (gövdeye göre)
export function contact(a, clip, foot) { const D = clips[clip].duration; let best = null; for (let i = 0; i < 80; i++) { const t = i / 80 * D; a.g.position.set(0, 0, 0); a.g.rotation.y = 0; a.pose([[clip, t, 1]]); const p = a.at(foot + '_Toe0'), h = a.at(foot + '_Foot'); if (p.y < .05 && h.y < .125 && (!best || h.z > best.z)) best = { t, x: p.x * .5 + h.x * .5, z: p.z * .5 + h.z * .5 }; } return best; }
