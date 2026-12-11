import { THREE, W, H, clamp, ss, toScreen } from './common.js';
import { TOP, BOT, HW, HD, Y0 } from './s3.js';

const fmt = t => { const v = Math.round(t); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' °C'; };
const win = (T, a, b, f = 0.35) => ss(a, a + f, T) * (1 - ss(b - f, b, T));

export class Overlay {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div id="title"><span>Kar neden bazen</span><span>yağmura dönüşür?</span></div>
      <div id="hud"></div>
      <div id="loc"><b>ANKARA</b><i></i></div>
      <div id="tags"></div>
      <div id="thermo"><div class="tube"><div class="fill"></div></div><div class="bulb"></div><div class="val"></div></div>
      <div id="tempbig"><small>Sıcaklık</small><b></b></div>
      <div id="sub"><span></span></div>
      <div id="final"><p class="l1">Karın yağması için sadece<br><em class="c">soğuk hava</em> yetmez.</p><p class="l2">Atmosferin her katmanındaki<br><em class="w">sıcaklık</em> da önemlidir.</p></div>`;
    this.$ = id => root.querySelector(id);
    this.tagPool = [];
    this.subs = window.SUBS || [];
  }
  tag(i, text, x, y, o, cls = '') {
    let el = this.tagPool[i];
    if (!el) { el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<i></i><span></span>'; this.$('#tags').appendChild(el); this.tagPool[i] = el; }
    el.className = 'tag ' + cls;
    el.querySelector('span').textContent = text;
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    el.style.opacity = o.toFixed(3);
    el.style.display = o > 0.002 ? 'block' : 'none';
  }
  update(T, S) {
    const $ = this.$;
    // başlık
    const to = win(T, 0.55, 7.3, 0.5);
    const tt = $('#title'); tt.style.opacity = to; tt.style.transform = `translateY(${(1 - ss(0.55, 1.4, T)) * 30}px)`;
    tt.style.letterSpacing = (2 + ss(0.5, 7, T) * 3).toFixed(2) + 'px';
    // etiketler
    const tags = [];
    if (T > 2.8 && T < 8) {
      const m = S.map;
      const p1 = toScreen(new THREE.Vector3(1.5, 0.6, 0.8), m.camera); tags.push(['TÜRKİYE', p1.x, p1.y, win(T, 3.1, 4.6), 'big']);
      const p2 = toScreen(m.ank.clone().add(new THREE.Vector3(0, 0.1, 0)), m.camera); tags.push(['ANKARA', p2.x, p2.y, win(T, 3.9, 6.5), 'pin']);
    }
    if (T > 7.5 && T < 16.6) {
      const s = S.micro;
      if (s.dropNow) { const p = toScreen(s.dropNow, s.camera); tags.push(['Su damlacığı', p.x, p.y, win(T, 8.7, 11.7), 'pin']); }
      const tip = new THREE.Vector3(Math.cos(Math.PI / 3), Math.sin(Math.PI / 3), 0).multiplyScalar(s.growth(T) * 0.85 * 0.62).applyEuler(s.flakeG.rotation).add(s.flakeG.position);
      const p = toScreen(tip, s.camera); tags.push(['Buz kristali', p.x, p.y, win(T, 11.3, 14.3), 'pin']);
      const pc = toScreen(s.flakeG.position.clone().add(new THREE.Vector3(0.9, 0.5, 0)), s.camera); tags.push(['Kar tanesi', pc.x, pc.y, win(T, 14.7, 16.2), 'pin']);
    }
    const crossOn = (T > 16.2 && T < 25) ? win(T, 17.0, 24.9) : (T > 42.35 ? win(T, 42.8, 44.6) : 0);
    if (crossOn > 0) {
      const c = S.cross;
      [-12, -8, -4, 0, 4].forEach(t => {
        const y = TOP - (t + 12) / 16 * (TOP - BOT);
        const p = toScreen(new THREE.Vector3(-HW, y, HD), c.camera);
        tags.push([fmt(t), p.x, p.y, crossOn, t === 0 ? 'scale zero' : (t < 0 ? 'scale cold' : 'scale warm')]);
      });
      if (T < 26) {
        const pc = toScreen(new THREE.Vector3(HW, TOP - 0.7, HD), c.camera); tags.push(['Soğuk hava', pc.x, pc.y, win(T, 17.6, 24.9), 'zone cold']);
        const pw = toScreen(new THREE.Vector3(HW, BOT + 0.6, HD), c.camera); tags.push(['Sıcak hava', pw.x, pw.y, win(T, 19.4, 24.9), 'zone warm']);
      }
    }
    if (T > 24.7 && T < 37.4) {
      const m = S.macro;
      const pz = toScreen(m.zero.position.clone().add(new THREE.Vector3(-0.9, 0, 0.6)), m.camera); tags.push(['0 °C sınırı', pz.x, pz.y, win(T, 28.3, 29.6, 0.2), 'zone zero']);
      const pd = toScreen(m.drop.position.clone().add(new THREE.Vector3(0.13, 0.1, 0)), m.camera); tags.push(['Yağmur damlası', pd.x, pd.y, win(T, 34.7, 36.3), 'pin']);
    }
    tags.forEach((t, i) => this.tag(i, ...t));
    for (let i = tags.length; i < this.tagPool.length; i++) this.tagPool[i].style.display = 'none';
    // HUD
    const hud = $('#hud');
    const ho = win(T, 8.1, 14.5);
    hud.style.opacity = ho; hud.innerHTML = '<b>BULUTUN İÇİ</b><span>yaklaşık −15 °C</span>';
    // konum etiketi
    $('#loc').style.opacity = win(T, 37.5, 40.0);
    // termometre
    const th = $('#thermo');
    const tho = (T > 16.2 && T < 25) ? win(T, 17.4, 24.9) : 0;
    th.style.opacity = tho;
    if (tho > 0) {
      const v = S.cross.trackTemp ?? -12;
      const f = clamp((v + 12) / 16);
      th.querySelector('.fill').style.height = (f * 100).toFixed(1) + '%';
      const k = clamp((v + 12) / 12); const col = v < 0 ? `rgb(${Math.round(80 + k * 175)},${Math.round(170 + k * 85)},255)` : (v < 1 ? '#fff' : '#ff8a3d');
      th.querySelector('.fill').style.background = col; th.querySelector('.bulb').style.background = col;
      th.querySelector('.val').textContent = fmt(v);
    }
    // büyük sıcaklık göstergesi (makro sahne)
    const tb = $('#tempbig');
    const tbo = (T > 24.7 && T < 37.4) ? win(T, 25.3, 35.6) : 0;
    tb.style.opacity = tbo;
    if (tbo > 0) {
      const v = S.macro.temp(T);
      tb.querySelector('b').textContent = fmt(v);
      tb.querySelector('b').style.color = v < -0.5 ? '#9fd4ff' : v < 0.5 ? '#ffffff' : '#ffa45c';
    }
    // altyazı
    const sub = this.subs.find(s => T >= s[0] && T < s[1]);
    const se = $('#sub');
    const so = T < 44.35 ? 1 : 0;
    if (sub && so) { se.firstChild.textContent = sub[2]; se.style.opacity = 1; } else se.style.opacity = 0;
    // final
    const fo = ss(44.35, 45.0, T);
    const fe = $('#final'); fe.style.opacity = fo;
    fe.querySelector('.l1').style.transform = `translateY(${(1 - ss(44.35, 45.1, T)) * 24}px)`;
    fe.querySelector('.l2').style.opacity = ss(45.3, 46.0, T);
    fe.querySelector('.l2').style.transform = `translateY(${(1 - ss(45.3, 46.1, T)) * 24}px)`;
  }
}
