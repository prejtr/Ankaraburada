import { THREE, W, H, clamp, ss, dotTexture, snowTexture } from './common.js';
import { Post } from './post.js';
import { Globe, TurkeyMap } from './s1.js';
import { CloudMicro } from './s2.js';
import { CrossSection } from './s3.js';
import { MacroMelt } from './s4.js';
import { CityRain, Windshield } from './s5.js';
import { Overlay } from './overlay.js';

export const DURATION = 48.0;

async function loadTex(url, srgb = false) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export async function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const [day, night, spec, normal, clouds, geo] = await Promise.all([
    loadTex('assets/earth_atmos_2048.jpg'), loadTex('assets/earth_lights_2048.png'), loadTex('assets/earth_specular_2048.jpg'),
    loadTex('assets/earth_normal_2048.jpg'), loadTex('assets/earth_clouds_1024.png', true), fetch('assets/tr.geo.json').then(r => r.json()),
  ]);
  const tex = { day, night, spec, normal, clouds, dot: dotTexture(), snow: snowTexture(), trGeo: geo.features[0].geometry.coordinates };
  const post = new Post(renderer);
  const S = {
    globe: new Globe(renderer, tex),
    map: new TurkeyMap(renderer, tex),
    micro: new CloudMicro(renderer, tex),
    cross: new CrossSection(renderer, tex),
    macro: new MacroMelt(renderer, tex),
    city: new CityRain(renderer, tex),
    shield: new Windshield(renderer, tex),
  };
  const overlay = new Overlay(document.getElementById('ov'));
  // sahne zaman çizelgesi [başlangıç, bitiş]
  const TL = [
    ['globe', 0, 3.5], ['map', 2.8, 6.35], ['city', 5.75, 7.95], ['micro', 7.55, 16.5], ['cross', 16.2, 25.0],
    ['macro', 24.7, 37.4], ['city', 37.0, 40.5], ['shield', 40.1, 42.75], ['cross', 42.35, 48.01],
  ];
  const trans = { // geçiş türü (sonraki sahneye)
    globe: { mode: 0 }, map: { mode: 0 }, micro: { mode: 0 }, cross: { mode: 0 }, macro: { mode: 0 }, city: { mode: 0 }, shield: { mode: 0 },
  };
  function renderOne(name, T, target) {
    const sc = S[name];
    sc.update(T);
    if (sc.render) sc.render(renderer, target, T);
    else { renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sc.scene, sc.camera); }
  }
  function frame(T) {
    const act = TL.filter(([, a, b]) => T >= a && T < b);
    if (!act.length) act.push(TL[TL.length - 1]);
    let mixF = 0;
    renderOne(act[0][0], T, post.A);
    if (act.length > 1) {
      renderOne(act[1][0], T, post.B);
      mixF = ss(act[1][1], act[0][2], T);
    }
    let white = 0, fade = 0;
    white += Math.exp(-Math.pow((T - 7.75) / 0.18, 2)) * 0.85; // buluta giriş
    fade += 1 - ss(0, 0.35, T);
    const bloom = T > 37 && T < 42.8 ? 0.9 : 0.55;
    post.compose({ mixF, white, fade, time: T, bloom, mixMode: 0 });
    overlay.update(T, S);
  }
  return { frame, renderer, S };
}
