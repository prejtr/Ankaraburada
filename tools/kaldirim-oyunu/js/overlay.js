// 2B katman: oyun göstergesi, başlıklar, etiketler, altyazı
import { seg, ease, back, clamp, lerp } from './lib.js';
const INK = '#1b1a22', RED = '#e3342b', GRN = '#1f9d5c', SUN = '#ffc93c';
let c;
const F = (s, w = 800) => c.font = `${w} ${s}px "Baloo 2"`;
function pill(x, y, w, h, fill, r = h / 2, line = 8) { c.beginPath(); c.roundRect(x, y + 9, w, h, r); c.fillStyle = INK; c.fill(); c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } }
function big(t, x, y, s, fill, k = 1, rot = 0) { if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); F(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * .2; c.strokeStyle = INK; c.strokeText(t, 0, s * .05 + 6); c.strokeText(t, 0, s * .05); c.fillStyle = fill; c.fillText(t, 0, s * .05); c.restore(); }
function tag(t, x, y, tx, ty, fill, k) { if (k <= 0) return; c.save(); F(50); const w = c.measureText(t).width + 64; c.globalAlpha = Math.min(1, k * 2); c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(x, y); c.lineTo(lerp(x, tx, k), lerp(y, ty, k)); c.stroke(); c.beginPath(); c.arc(lerp(x, tx, k), lerp(y, ty, k), 13, 0, 7); c.fillStyle = fill; c.fill(); c.stroke(); c.translate(x, y); const q = back(clamp(k)); c.scale(q, q); pill(-w / 2, -42, w, 84, fill, 24, 7); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 5); c.restore(); }
function pants(x, y, s, wet) { c.save(); c.translate(x, y); c.scale(s, s); const p = new Path2D('M-22 -32 H22 L26 32 H6 L0 -8 L-6 32 H-26 Z'); c.fillStyle = '#ecd9ae'; c.fill(p); if (wet > 0) { c.save(); c.clip(p); c.fillStyle = '#6d4d30'; c.fillRect(-30, 32 - 62 * wet, 60, 70); c.restore(); } c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(p); c.restore(); }
function hud(prog, wet, k) {
  c.save(); c.translate(0, -140 * (1 - ease(k))); c.globalAlpha = k; const y = 236;
  pill(60, y, 660, 104, '#fff', 34); F(38); c.textBaseline = 'middle'; c.fillStyle = INK; c.textAlign = 'left'; c.fillText('Kızılay', 92, y + 36); c.textAlign = 'right'; c.fillText('Sıhhiye', 688, y + 36);
  c.fillStyle = '#d9d6cf'; c.beginPath(); c.roundRect(92, y + 64, 596, 20, 10); c.fill(); c.fillStyle = RED; c.beginPath(); c.roundRect(92, y + 64, Math.max(20, 596 * prog), 20, 10); c.fill(); c.beginPath(); c.arc(92 + 596 * prog, y + 74, 18, 0, 7); c.fillStyle = SUN; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  const wf = wet > .5; pill(752, y, 268, 104, wf ? RED : GRN, 34); pants(806, y + 53, 1.05, wet); F(46); c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(wf ? 'Islak' : 'Kuru', 850, y + 57); c.restore();
}
export function overlay(ctx, t, id, G) {
  c = ctx; const { W, H, E, LN, TL, project, CX, tx, tz, TIP } = G;
  // kenar karartma
  const g = c.createRadialGradient(W / 2, H * .46, H * .32, W / 2, H * .5, H * .68); g.addColorStop(0, 'rgba(12,8,20,0)'); g.addColorStop(1, 'rgba(12,8,20,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (id === 'hook') { const a = t - 3.3; big('Kaldırım', W / 2, 330, 190, '#fff', a > 0 ? back(seg(a, 0, .3)) : 0, -.04); big('Oyunu', W / 2, 500, 190, SUN, a > .15 ? back(seg(a, .15, .45)) : 0, -.04); big('FOŞ!', 330, 560, 210, '#bfe6f5', t > .62 ? back(seg(t, .62, .85)) * (1 - seg(t, 1.9, 2.1)) : 0, -.15); }
  if (id === 'kural') hud(.06 + .06 * seg(t, LN.kural.start, LN.kural.end), 0, seg(t, LN.kural.start, LN.kural.start + .35));
  if (id === 'tas' && t > E.kir) {
    const s = E.kir, out = 1 - seg(t, LN.bas.start - .3, LN.bas.start), p1 = project(CX - .12, -.15, .0), p2 = project(CX + .06, -.36, 0), p3 = project(CX - .5, -.03, 0);
    tag('Boşluk', 250, 640, ...p1, INK, seg(t, LN.tas.words[6].s, LN.tas.words[6].s + .3) * out); tag('Su', 800, 1290, ...p2, '#2d7fa3', seg(t, LN.tas.words[9].s, LN.tas.words[9].s + .3) * out);
  }
  if (id === 'bas') big('FOŞ!', 770, 470, 220, '#bfe6f5', t > E.bas + .3 ? back(seg(t, E.bas + .3, E.bas + .55)) : 0, .12);
  if (id === 'ipucu') {
    if (t < E.kenar + .1) tag('Köşesi kalkık', 540, 480, ...project(tx(TIP.a[0]) + .2, .11, tz(TIP.a[1]) + .2), RED, seg(t, E.koseB + .1, E.koseB + .4) * (1 - seg(t, E.kenar - .1, E.kenar + .1)));
    tag('Su sızıyor', 540, 480, ...project(tx(TIP.b[0]) + .1, .02, tz(TIP.b[1]) + .27), RED, seg(t, E.kenar + .6, E.kenar + .9));
  }
  if (id === 'son') {
    const wet = seg(t, E.sp + .15, E.sp + .6), ov = seg(t, E.over, E.over + .3); hud(lerp(.55, .985, ease(seg(t, LN.son.sceneStart, E.sp))), wet, seg(t, LN.son.sceneStart, LN.son.sceneStart + .3) * (1 - ov));
    for (const [a, s, x] of [[E.sol + .8, 'Kaçtın!', 330], [E.sag + 1.1, 'Atladın!', 730]]) { const k = seg(t, a, a + .2) * (1 - seg(t, a + .75, a + .95)); if (k > 0) big(s, x, 520 - 40 * seg(t, a, a + .9), 104, '#8ff0b8', back(k)); }
    if (ov) { c.fillStyle = `rgba(20,10,24,${.5 * ov})`; c.fillRect(0, 0, W, H); big('Islandın!', W / 2, 420, 220, '#ff6a5e', back(ov), -.04); const q = seg(t, E.over + .5, E.over + .75); if (q) { c.save(); c.translate(W / 2, 645); const z = back(q) * (1 + .03 * Math.sin(t * 8)); c.scale(z, z); pill(-230, -60, 460, 120, SUN, 40); F(62); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Tekrar dene', 0, 7); c.restore(); } }
  }
  if (id === 'cta') {
    const a = seg(t, E.bask - .1, E.bask + .2) * (1 - seg(t, E.sen - .25, E.sen - .05)); if (a) { c.save(); c.translate(W / 2, 430); const z = back(a); c.scale(z, z); pill(-400, -130, 800, 260, '#fff', 60, 10); c.textAlign = 'center'; c.textBaseline = 'middle'; F(64); c.fillStyle = INK; c.fillText('Başkent', -190, 8); F(210); c.fillStyle = RED; c.fillText('153', 170, 16); c.restore(); }
    const b = seg(t, E.sen, E.sen + .3); big('Sen nerede', W / 2, 360, 150, '#fff', b ? back(b) : 0, -.03); big('ıslandın?', W / 2, 510, 170, SUN, t > E.sen + .15 ? back(seg(t, E.sen + .15, E.sen + .45)) : 0, -.03);
  }
  // altyazı
  let cur = null; for (const l of TL.lines) l.subs.forEach((s, j) => { const e = j === l.subs.length - 1 ? s.e + .35 : s.e; if (t >= s.s - .05 && t < e) cur = s; });
  if (cur) { F(54, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(cur.text).width + 56; c.beginPath(); c.roundRect(W / 2 - w / 2, 1453, w, 88, 22); c.fillStyle = 'rgba(12,10,12,.66)'; c.fill(); c.fillStyle = '#fff'; c.fillText(cur.text, W / 2, 1501); }
  const fo = seg(t, TL.total - .4, TL.total); if (fo) { c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, W, H); }
}
