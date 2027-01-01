// 2B katman: başlıklar, etiketler, altyazı
import { seg, ease, back, clamp, lerp } from './lib.js';
const INK = '#1b1a22', RED = '#e3342b', GRN = '#1f9d5c', SUN = '#ffc93c';
let c;
const F = (s, w = 800) => c.font = `${w} ${s}px "Baloo 2"`;
function pill(x, y, w, h, fill, r = h / 2, line = 8) { c.beginPath(); c.roundRect(x, y + 9, w, h, r); c.fillStyle = INK; c.fill(); c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } }
function big(t, x, y, s, fill, k = 1, rot = 0) { if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); F(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * .2; c.strokeStyle = INK; c.strokeText(t, 0, s * .05 + 6); c.strokeText(t, 0, s * .05); c.fillStyle = fill; c.fillText(t, 0, s * .05); c.restore(); }
function tag(t, x, y, tx, ty, fill, k) { if (k <= 0) return; c.save(); F(50); const w = c.measureText(t).width + 64; c.globalAlpha = Math.min(1, k * 2); c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(x, y); c.lineTo(lerp(x, tx, k), lerp(y, ty, k)); c.stroke(); c.beginPath(); c.arc(lerp(x, tx, k), lerp(y, ty, k), 13, 0, 7); c.fillStyle = fill; c.fill(); c.stroke(); c.translate(x, y); const q = back(clamp(k)); c.scale(q, q); pill(-w / 2, -42, w, 84, fill, 24, 7); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 5); c.restore(); }
export function overlay(ctx, t, id, G) {
  c = ctx; const { W, H, E, LN, TL, project, CX } = G;
  // kenar karartma
  const g = c.createRadialGradient(W / 2, H * .46, H * .32, W / 2, H * .5, H * .68); g.addColorStop(0, 'rgba(12,8,20,0)'); g.addColorStop(1, 'rgba(12,8,20,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (id === 'tas') tag('Su', 800, 600, ...project(CX + .1, -.3, 0), '#3f6a68', seg(t, E.su, E.su + .3));
  if (id === 'cta') { const b = seg(t, E.nerede, E.nerede + .3); big('En son nerede', W / 2, 350, 132, '#fff', b ? back(b) : 0, -.03); big('ıslandın?', W / 2, 500, 170, SUN, t > E.nerede + .2 ? back(seg(t, E.nerede + .2, E.nerede + .5)) : 0, -.03); }
  // altyazı
  let cur = null; for (const l of TL.lines) l.subs.forEach((s, j) => { const e = j === l.subs.length - 1 ? s.e + .35 : s.e; if (t >= s.s - .05 && t < e) cur = s; });
  if (cur) { F(54, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(cur.text).width + 56; c.beginPath(); c.roundRect(W / 2 - w / 2, 1453, w, 88, 22); c.fillStyle = 'rgba(12,10,12,.66)'; c.fill(); c.fillStyle = '#fff'; c.fillText(cur.text, W / 2, 1501); }
  const fo = seg(t, TL.total - .4, TL.total); if (fo) { c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, W, H); }
}
