// Sahneler — her biri (c, t, lt) alır: t mutlak zaman, lt sahne içi zaman
const LN = id => TL.lines.find(l => l.id === id);
const wt = (id, w, n = 0) => { const ws = LN(id).words.filter(x => x.w.startsWith(w)); return (ws[n] || ws[0]).s; };
const bob = (t, a = 4, f = 2.2) => Math.sin(t * f) * a;

function bgGrad(c, a, b) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function sofa(c, y) {
  c.beginPath(); c.moveTo(-40, y + 40); c.quadraticCurveTo(-30, y - 10, 60, y - 6); c.lineTo(W - 60, y - 6); c.quadraticCurveTo(W + 30, y - 10, W + 40, y + 40); c.lineTo(W + 40, H + 20); c.lineTo(-40, H + 20); c.closePath();
  const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#8e3b2e'); g.addColorStop(1, '#4a1c16'); c.fillStyle = g; c.fill(); inkStroke(c, 9);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, y + 10); c.lineTo(W / 2, H); c.stroke();
}

// 1) TV haberi
function sc_haber(c, t, lt) {
  bgGrad(c, '#2b1b17', '#100a09');
  c.fillStyle = 'rgba(255,255,255,.025)'; for (let i = 0; i < 12; i++) c.fillRect(i * 95, 0, 40, H);
  const tvx = 60, tvy = 250, tvw = 960, tvh = 560;
  // TV ışığı
  const gl = c.createRadialGradient(W / 2, tvy + tvh / 2, 100, W / 2, tvy + tvh / 2, 800); gl.addColorStop(0, 'rgba(70,130,255,.28)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  c.fillStyle = '#111'; c.fillRect(W / 2 - 18, tvy + tvh, 36, 60); rr(c, W / 2 - 150, tvy + tvh + 52, 300, 22, 10); c.fill();
  rr(c, tvx, tvy, tvw, tvh, 26); c.fillStyle = '#0d0d0f'; c.fill(); inkStroke(c, 8);
  const sx = tvx + 22, sy = tvy + 22, sw = tvw - 44, sh = tvh - 44;
  c.save(); rr(c, sx, sy, sw, sh, 10); c.clip();
  const g = c.createLinearGradient(sx, sy, sx + sw, sy + sh); g.addColorStop(0, '#0b2a63'); g.addColorStop(1, '#1d5bb5'); c.fillStyle = g; c.fillRect(sx, sy, sw, sh);
  // harita bulutu + kar
  cloudShape(c, sx + 700, sy + 190, 1.25, '#e9f1ff', { ink: false });
  snow(c, t, sx + 590, sy + 230, 260, 240, 26, { r: 6, speed: 90, seed: 11 });
  // Türkiye'de Ankara noktası
  c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(sx + 700, sy + 400, 12 + 4 * Math.sin(t * 6), 0, 7); c.fill();
  c.font = '700 30px "Baloo 2"'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('ANKARA', sx + 700, sy + 445);
  // SON DAKİKA bandı
  const k1 = eOut(seg(lt, 0.1, 0.45));
  c.save(); c.translate(lerp(-420, 0, k1), 0);
  c.fillStyle = '#e1262d'; c.fillRect(sx, sy + 40, 400, 76); c.fillStyle = '#fff'; c.font = '800 52px "Baloo 2"'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('SON DAKİKA', sx + 28, sy + 82);
  c.restore();
  // başlık
  const k2 = eOut(seg(t, wt('haber', "Ankara'ya") - 0.1, wt('haber', "Ankara'ya") + 0.3));
  c.globalAlpha = k2; c.fillStyle = '#fff'; c.font = '800 64px "Baloo 2"'; c.textAlign = 'left';
  c.fillText("ANKARA'YA", sx + 34, sy + 200 + (1 - k2) * 30); c.fillText('YOĞUN KAR!', sx + 34, sy + 270 + (1 - k2) * 30);
  c.globalAlpha = 1;
  // alt kayan yazı
  c.fillStyle = '#e1262d'; c.fillRect(sx, sy + sh - 70, sw, 70); c.fillStyle = '#fff'; c.fillRect(sx, sy + sh - 70, 150, 70);
  c.save(); c.beginPath(); c.rect(sx + 150, sy + sh - 70, sw - 150, 70); c.clip();
  c.font = '700 40px "Baloo 2"'; c.fillStyle = '#fff'; c.textAlign = 'left';
  const tick = 'OKULLAR YARIN TATİL  •  YOĞUN KAR UYARISI  •  OKULLAR YARIN TATİL  •  YOĞUN KAR UYARISI  •  ';
  c.fillText(tick, sx + 900 - lt * 260, sy + sh - 33); c.restore();
  c.fillStyle = '#e1262d'; c.font = '800 34px "Baloo 2"'; c.textAlign = 'center'; c.fillText('HABER', sx + 75, sy + sh - 33);
  // tarama çizgileri
  c.fillStyle = 'rgba(0,0,0,.08)'; for (let y = sy; y < sy + sh; y += 6) c.fillRect(sx, y, sw, 2);
  c.restore();
  // OKULLAR TATİL damgası
  const tO = wt('haber', 'Okullar');
  // karakterler (koltuğun arkasında)
  const happy = t >= tO;
  const ka = eBack(seg(lt, 0.2, 0.8));
  drawChar(c, happy ? 'an_kahkaha' : 'an_gulumse', 300, 1430 + (1 - ka) * 300 + bob(t, 4), 620, { scale: happy ? 1 + 0.04 * eBack(seg(t, tO, tO + .3)) : 1 });
  drawChar(c, happy ? 'kara_kahkaha' : 'kara_yan', 790, 1430 + (1 - ka) * 300 + bob(t + 1, 4), happy ? 680 : 600, { flip: !happy, scale: happy ? 1 + 0.04 * eBack(seg(t, tO, tO + .3)) : 1 });
  sofa(c, 1380);
  if (happy) { for (let i = 0; i < 10; i++) { const a = (t - tO) * 1.2; snowflake(c, 100 + hash(i) * 880, 900 + hash(i + 3) * 300 - a * 120 * (0.5 + hash(i + 9)), 22 + 14 * hash(i + 1), t * 2 + i, '#dfeaff'); } }
  stamp(c, 'OKULLAR TATİL!', W / 2, 870, 110, t, tO + 0.1, { rot: -0.06, fill: '#ffd84a' });
}

// 2) Plan hazır
function sc_plan(c, t, lt) {
  bgGrad(c, '#14100f', '#0a0707');
  const im = IMG.sahne; const s = 0.98 + 0.05 * eInOut(seg(lt, 0, 3.4));
  const cx = 830, top = 330;
  const dw = im.width * s, dh = im.height * s;
  c.save(); c.globalAlpha = eOut(seg(lt, 0, 0.3));
  c.drawImage(im, W / 2 - cx * s, top, dw, dh);
  const fg = c.createLinearGradient(0, top + dh - 200, 0, top + dh); fg.addColorStop(0, 'rgba(10,7,7,0)'); fg.addColorStop(1, 'rgba(10,7,7,1)'); c.fillStyle = fg; c.fillRect(0, top + dh - 200, W, 210);
  const tg = c.createLinearGradient(0, top, 0, top + 120); tg.addColorStop(0, 'rgba(20,16,15,1)'); tg.addColorStop(1, 'rgba(20,16,15,0)'); c.fillStyle = tg; c.fillRect(0, top - 2, W, 122);
  c.restore();
  { const eg = c.createLinearGradient(W - 140, 0, W, 0); eg.addColorStop(0, 'rgba(10,7,7,0)'); eg.addColorStop(1, 'rgba(10,7,7,1)'); c.fillStyle = eg; c.fillRect(W - 140, 0, 140, H); }
  stamp(c, 'PLAN HAZIR!', W / 2, 250, 112, t, LN('plan').sceneStart + 0.25, { rot: -0.04 });
  // düşünce balonları
  const b1 = eBack(seg(lt, 0.9, 1.25)), b2 = eBack(seg(lt, 1.3, 1.65));
  if (b1 > 0) { c.save(); c.translate(250, 470); c.scale(b1, b1); cloudShape(c, 0, 0, 1.15, '#fff'); cup(c, -38, 60, 0.36, t); c.save(); rr(c, 22, -40, 56, 96, 12); c.fillStyle = '#222'; c.fill(); inkStroke(c, 5); c.restore(); snowflake(c, 50, 10, 18, t, '#7fb2ff'); c.restore(); }
  if (b2 > 0) { c.save(); c.translate(860, 450); c.scale(b2, b2); cloudShape(c, 0, 0, 1.15, '#fff'); jeep(c, 0, 50, 0.24, t); snowflake(c, 70, -50, 18, t, '#7fb2ff'); c.restore(); }
}

// 3) An'ın hayali: karlı story
function sc_an_hayal(c, t, lt) {
  bgGrad(c, '#b9c7ee', '#e8d9f2');
  snow(c, t, 0, 0, W, H, 70, { r: 8, speed: 110, seed: 21 });
  const px = 200, py = 270, pw = 680, ph = 1130;
  const k = eBack(seg(lt, 0, 0.45));
  c.save(); c.translate(W / 2, py + ph / 2); c.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); c.rotate(-0.02 + 0.01 * Math.sin(t)); c.translate(-W / 2, -(py + ph / 2));
  phoneFrame(c, px, py, pw, ph);
  c.save(); rr(c, px, py, pw, ph, 52); c.clip();
  bgGrad(c, '#a9c0db', '#e9f0f8'); c.fillStyle = '#c9d6e6'; c.fillRect(px, py, pw, ph);
  const sg = c.createLinearGradient(0, py, 0, py + ph); sg.addColorStop(0, '#9fb6d3'); sg.addColorStop(1, '#eef3fa'); c.fillStyle = sg; c.fillRect(px, py, pw, ph);
  skyline(c, py + 760, { color: '#7f93ad', far: '#a3b4c9', snow: true, x: px - 120, s: 0.85 });
  c.fillStyle = '#f5f8fd'; c.fillRect(px, py + 755, pw, 400);
  drawChar(c, 'an_goz', px + pw / 2 + 40, py + ph + 10, 760, { shadow: false });
  cup(c, px + 170, py + ph - 60, 0.95, t, { rot: -0.08 });
  handOnCup(c, px + 150, py + ph - 70, 0.95);
  snow(c, t, px, py, pw, ph, 55, { r: 7, speed: 130, seed: 23 });
  storyUI(c, px, py, pw, lt / 3.8, 'an ♡   şimdi');
  comic(c, 'KAR TATİLİ', px + pw / 2, py + 240, 84, { rot: -0.07, fill: '#fff', stroke: '#3a6fd8' });
  snowflake(c, px + 120, py + 230, 34, t, '#fff'); snowflake(c, px + pw - 110, py + 250, 30, -t, '#fff');
  c.restore(); c.restore();
  dreamBorder(c, t);
  sparkle(c, 150, 330, 30, t); sparkle(c, 950, 520, 24, t + 1); sparkle(c, 960, 1200, 28, t + 2);
}

// 4) Kara'nın hayali: karlı off-road
function sc_kara_hayal(c, t, lt) {
  bgGrad(c, '#9cc3ea', '#e6f1fb');
  // tepeler
  const hill = (y, col, amp, ph) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / 180 + ph) * amp); c.lineTo(W, H); c.fillStyle = col; c.fill(); };
  hill(820, '#d8e6f5', 50, 1);
  for (let i = 0; i < 9; i++) { const x = 40 + i * 125, y = 830 + Math.sin(x / 180 + 1) * 50; c.fillStyle = '#2f5b46'; c.beginPath(); c.moveTo(x, y - 170); c.lineTo(x - 55, y); c.lineTo(x + 55, y); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 170); c.lineTo(x - 22, y - 105); c.lineTo(x + 22, y - 105); c.fill(); }
  hill(1000, '#eef5fd', 35, 2.5); hill(1180, '#ffffff', 25, 4);
  const jx = lerp(-450, 540, eOut(seg(lt, 0, 1.3))) + Math.sin(t * 1.5) * 12;
  // kar püskürmesi
  c.fillStyle = 'rgba(255,255,255,.95)';
  for (let i = 0; i < 40; i++) { const a = ((t * 2 + hash(i)) % 1); const x = jx - 260 - a * 260 * (0.5 + hash(i + 3)); const y = 1185 - Math.sin(a * Math.PI) * 160 * hash(i + 6); c.globalAlpha = 1 - a; c.beginPath(); c.arc(x, y, 8 + 16 * hash(i + 2), 0, 7); c.fill(); }
  c.globalAlpha = 1;
  jeep(c, jx, 1190, 1.2, t, { driver: 'kara_profil', driverX: 0, driverH: 165, driverB: -112 });
  snow(c, t, 0, 0, W, H, 80, { r: 8, speed: 140, seed: 31 });
  stamp(c, 'OFF-ROAD ZAMANI!', W / 2, 360, 96, t, LN('kara_hayal').sceneStart + 0.6, { rot: -0.05, fill: '#ffd84a' });
  dreamBorder(c, t);
  sparkle(c, 140, 560, 26, t); sparkle(c, 940, 640, 30, t + 1.5);
}

// 5) Ve sabah oldu
function sc_sabah(c, t, lt) {
  bgGrad(c, '#2a3242', '#151a24');
  // perdeli pencere
  const wx = 190, wy = 300, ww = 700, wh = 800;
  c.fillStyle = '#5d6b80'; c.fillRect(wx, wy, ww, wh);
  c.fillStyle = 'rgba(200,215,235,.35)'; c.fillRect(wx + ww / 2 - 30, wy, 60, wh);
  for (const side of [0, 1]) { c.save(); c.beginPath(); const x0 = side ? wx + ww / 2 + 20 : wx - 40; c.rect(x0, wy - 30, ww / 2 + 20, wh + 80); const g = c.createLinearGradient(x0, 0, x0 + ww / 2, 0); g.addColorStop(0, '#6c4f8a'); g.addColorStop(0.5, '#7d5f9b'); g.addColorStop(1, '#5b4177'); c.fillStyle = g; c.fill(); inkStroke(c, 7);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 6; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x0 + i * 75, wy - 30); c.lineTo(x0 + i * 75, wy + wh + 50); c.stroke(); } c.restore(); }
  c.fillStyle = '#3b2c25'; c.fillRect(wx - 70, wy - 50, ww + 140, 24);
  // komodin + saat
  c.fillStyle = '#4b3328'; rr(c, 120, 1180, 840, 800, 20); c.fill(); inkStroke(c, 8);
  const shake = lt < 1.6 ? Math.sin(lt * 70) * 0.06 : 0;
  c.save(); c.translate(W / 2, 1060); c.rotate(shake);
  c.beginPath(); c.arc(0, 0, 150, 0, 7); c.fillStyle = '#e8483e'; c.fill(); inkStroke(c, 9);
  c.beginPath(); c.arc(-110, -130, 45, 0, 7); c.arc(110, -130, 45, 0, 7); c.fillStyle = '#c7322b'; c.fill(); inkStroke(c, 7);
  c.beginPath(); c.arc(0, 0, 118, 0, 7); c.fillStyle = '#fbf6ee'; c.fill(); inkStroke(c, 6);
  c.fillStyle = INK; c.font = '800 70px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('07:30', 0, 6);
  c.restore();
  if (lt < 1.6) { c.strokeStyle = '#ffd84a'; c.lineWidth = 8; c.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(W / 2 + s * (190 + i * 6), 940 + i * 50); c.lineTo(W / 2 + s * (240 + i * 10), 920 + i * 55); c.stroke(); } }
  stamp(c, 'SABAH...', W / 2, 220, 100, t, LN('sabah').sceneStart + 0.15, { rot: -0.03, fill: '#cfe0ff' });
  vignette(c, 0.5);
}

// Yağmurlu pencere (oda içinden)
function rainyWindow(c, t, x, y, w, h, o = {}) {
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#5f6d7f'); g.addColorStop(1, '#93a1b0'); c.fillStyle = g; c.fillRect(x, y, w, h);
  for (let i = 0; i < 5; i++) cloudShape(c, x + i * 170 + 40, y + 70 + 30 * hash(i), 1.4, 'rgba(70,80,95,.9)', { ink: false });
  skyline(c, y + h - 40, { color: '#3c4757', far: '#5d6a7b', x: x + (o.skyX ?? -150), s: o.skyS ?? 0.9, lights: 'rgba(255,220,140,.5)' });
  c.fillStyle = '#2f3843'; c.fillRect(x, y + h - 45, w, 50);
  rainStreaks(c, t, x, y, w, h, o.n || 120, { speed: 2100, len: 70, ang: 0.15, color: 'rgba(220,232,245,.5)', lw: 3 });
  glassDrops(c, t, x, y, w, h, o.drops || 60, { seed: o.seed || 7 });
  c.restore();
  // çerçeve
  c.lineWidth = 26; c.strokeStyle = '#efe7da'; rr(c, x, y, w, h, 8); c.stroke(); inkStroke(c, 6);
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.lineWidth = 20; c.strokeStyle = '#efe7da'; c.stroke();
  c.beginPath(); c.moveTo(x + w / 2 - 10, y); c.lineTo(x + w / 2 - 10, y + h); c.moveTo(x + w / 2 + 10, y); c.lineTo(x + w / 2 + 10, y + h); inkStroke(c, 4);
}
function gloomCloud(c, x, y, t, k) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(k, k);
  rainStreaks(c, t, -110, 30, 220, 190, 16, { speed: 900, len: 34, ang: 0.05, color: 'rgba(120,170,255,.9)', lw: 5, seed: 5 });
  cloudShape(c, 0, 0, 0.95, '#6b7686');
  c.restore();
}

// 6) An pencerede: kar yok, yağmur!
function sc_an_gercek(c, t, lt) {
  bgGrad(c, '#4a3a33', '#2a201c');
  c.fillStyle = 'rgba(255,255,255,.03)'; for (let i = 0; i < 9; i++) c.fillRect(i * 130, 0, 60, H);
  rainyWindow(c, t, 430, 260, 600, 960, { skyX: -380, skyS: 0.8, n: 130, drops: 70 });
  const tK = wt('an_gercek', 'kar'), tY = wt('an_gercek', 'Yağmur');
  const sad = t >= tK;
  const ent = eOut(seg(lt, 0, 0.5));
  const x = lerp(-300, 330, ent);
  const shake = sad ? Math.sin((t - tK) * 40) * 6 * (1 - seg(t, tK, tK + 0.4)) : 0;
  drawChar(c, sad ? 'an_on' : 'an_gulumse', x + shake, 1430 + bob(t, 4), sad ? 760 : 780);
  // masa
  c.fillStyle = '#7a4a2e'; c.beginPath(); c.moveTo(-20, 1390); c.lineTo(W + 20, 1390); c.lineTo(W + 20, H); c.lineTo(-20, H); c.fill();
  c.fillStyle = '#9a6240'; c.fillRect(-20, 1370, W + 40, 40); c.beginPath(); c.rect(-20, 1370, W + 40, 40); inkStroke(c, 7);
  cup(c, x + 150, 1395, 0.95, t, { rot: 0.04 }); handOnCup(c, x + 135, 1385, 0.95);
  if (sad) {
    gloomCloud(c, x + 10, 560, t, eBack(seg(t, tK + 0.15, tK + 0.5)));
    // ter damlası
    c.save(); c.translate(x + 175, 820); c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(22, 0, 0, 18); c.quadraticCurveTo(-22, 0, 0, -30); c.fillStyle = '#9fd0ff'; c.fill(); inkStroke(c, 5); c.restore();
  }
  stamp(c, 'KAR YOK?!', W / 2, 200, 120, t, tK, { rot: -0.08, fill: '#ffd84a', until: tY - 0.15 });
  stamp(c, 'YAĞMUR!', W / 2, 200, 130, t, tY, { rot: 0.05, fill: '#8fc7ff' });
}

// Silecek açısı + son geçiş zamanı
const WP = 1.25, WMIN = 0.12, WMAX = 2.25;
const wiperAng = t => WMIN + (WMAX - WMIN) * (0.5 - 0.5 * Math.cos(2 * Math.PI * t / WP));
function lastPass(phi, t) {
  const u = (phi - WMIN) / (WMAX - WMIN); if (u < 0 || u > 1) return -99;
  const a = Math.acos(clamp(1 - 2 * u, -1, 1)) / (2 * Math.PI); // 0..0.5
  const n = Math.floor(t / WP); let best = -99;
  for (let k = n - 1; k <= n; k++) for (const f of [a, 1 - a]) { const tt = (k + f) * WP; if (tt <= t && tt > best) best = tt; }
  return best;
}

// 7) Kara arabada: silecekler
function sc_kara_gercek(c, t, lt) {
  // dış: yağmurlu sokak
  bgGrad(c, '#4d5a6a', '#252c36');
  skyline(c, 420, { color: '#36404d', far: '#4c5866', x: -60, s: 0.75, lights: 'rgba(255,220,140,.45)' });
  rainStreaks(c, t, 0, 0, W, H, 140, { speed: 2200, len: 80, ang: 0.12, color: 'rgba(210,225,240,.45)' });
  // araba tavanı + ön cam
  const bodyCol = '#2c3b33';
  c.beginPath(); c.moveTo(120, 300); c.lineTo(960, 300); c.lineTo(1080, 1080); c.lineTo(0, 1080); c.closePath(); c.fillStyle = bodyCol; c.fill(); inkStroke(c, 9);
  const P = [[175, 350], [905, 350], [1000, 1060], [80, 1060]];
  c.save(); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.clip();
  const ig = c.createLinearGradient(0, 350, 0, 1060); ig.addColorStop(0, '#1b2026'); ig.addColorStop(1, '#2d3540'); c.fillStyle = ig; c.fillRect(0, 300, W, 800);
  c.fillStyle = '#3a3f46'; c.fillRect(160, 420, 280, 600); // yolcu koltuğu
  rr(c, 160, 420, 280, 600, 40); inkStroke(c, 5);
  const tK = wt('kara_gercek', 'Hani'), tN = wt('kara_gercek', 'Ne');
  const smirk = t >= tN;
  drawChar(c, smirk ? 'kara_yan' : 'kara_on', 650, 1060 + bob(t, 3), smirk ? 690 : 700, { shadow: false, flip: smirk });
  // direksiyon
  c.save(); c.translate(650, 1035); c.scale(1, 0.45); c.beginPath(); c.arc(0, 0, 210, 0, 7); c.lineWidth = 34; c.strokeStyle = '#151515'; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#444'; c.stroke(); c.restore();
  c.fillStyle = '#16191d'; c.fillRect(0, 1000, W, 70);
  // cam: mavi ton + yansıma
  c.fillStyle = 'rgba(120,150,180,.16)'; c.fillRect(0, 300, W, 800);
  c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(560, 350); c.lineTo(760, 350); c.lineTo(420, 1060); c.lineTo(220, 1060); c.fill();
  // damlalar (silecek temizler)
  const piv = [[330, 1065], [740, 1065]], L = 470;
  const clearFn = (x, y) => {
    let a = 1;
    for (const [px, py] of piv) { const dx = x - px, dy = py - y, d = Math.hypot(dx, dy); if (d > L + 10) continue; const phi = Math.PI - Math.atan2(dy, dx); const lp = lastPass(phi, t); if (lp > -50) a = Math.min(a, clamp((t - lp) / 0.9)); }
    return a;
  };
  glassDrops(c, t, 0, 340, W, 730, 140, { seed: 13, clearFn, noSlide: true });
  c.restore();
  c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); inkStroke(c, 8);
  // silecekler
  const ang = wiperAng(t);
  for (const [px, py] of piv) { c.save(); c.translate(px, py); c.rotate(ang); c.lineCap = 'round';
    c.strokeStyle = '#0c0c0c'; c.lineWidth = 16; c.beginPath(); c.moveTo(0, 0); c.lineTo(-L, 0); c.stroke();
    c.strokeStyle = '#333'; c.lineWidth = 6; c.beginPath(); c.moveTo(-40, -8); c.lineTo(-L, -8); c.stroke(); c.restore(); }
  // kaput
  c.beginPath(); c.moveTo(0, 1075); c.lineTo(W, 1075); c.lineTo(W + 10, H); c.lineTo(-10, H); c.closePath();
  const hg = c.createLinearGradient(0, 1075, 0, H); hg.addColorStop(0, '#3e5246'); hg.addColorStop(0.3, '#2c3b33'); hg.addColorStop(1, '#141c18'); c.fillStyle = hg; c.fill(); inkStroke(c, 9);
  c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(540, 1160, 380, 40, 0, 0, 7); c.fill();
  for (const hx of [190, 890]) { c.save(); c.beginPath(); c.ellipse(hx, 1330, 120, 55, 0, 0, 7); const lg = c.createRadialGradient(hx, 1330, 10, hx, 1330, 130); lg.addColorStop(0, '#fff8d8'); lg.addColorStop(1, '#d9c27a'); c.fillStyle = lg; c.fill(); inkStroke(c, 7);
    const glow = c.createRadialGradient(hx, 1330, 40, hx, 1330, 320); glow.addColorStop(0, 'rgba(255,240,180,.35)'); glow.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = glow; c.fillRect(hx - 320, 1010, 640, 640); c.restore(); }
  rr(c, 330, 1290, 420, 90, 24); c.fillStyle = '#121614'; c.fill(); inkStroke(c, 7);
  c.strokeStyle = '#2f3a34'; c.lineWidth = 6; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(330 + i * 70, 1298); c.lineTo(330 + i * 70, 1372); c.stroke(); }
  rainStreaks(c, t, 0, 1075, W, 845, 50, { speed: 1800, len: 50, ang: 0.1, color: 'rgba(210,225,240,.35)', seed: 9 });
  // sıçrayan damlalar
  c.strokeStyle = 'rgba(220,235,250,.7)'; c.lineWidth = 3;
  for (let i = 0; i < 18; i++) { const a = (t * 2.2 + hash(i)) % 1; const x = 60 + hash(i + 4) * 960, y = 1120 + hash(i + 8) * 280; c.globalAlpha = 1 - a; c.beginPath(); c.arc(x, y, 6 + a * 22, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  c.globalAlpha = 1;
  if (t >= tK && t < tN) { comic(c, '?', 830, 470 + bob(t, 8, 6), 120, { fill: '#fff', rot: 0.2 }); comic(c, '?', 910, 430 + bob(t + 1, 8, 6), 90, { fill: '#fff', rot: -0.15 }); }
  stamp(c, 'HANİ KAR?', W / 2, 220, 104, t, tK, { rot: -0.05, until: tN - 0.1, fill: '#fff' });
  stamp(c, 'NE GEZER!', W / 2, 220, 110, t, tN, { rot: 0.04, fill: '#ffd84a' });
}

// 8) Kar tatili var, kar yok
function panel(c, x, y, w, h, rot, fn) {
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2);
  c.save(); rr(c, 0, 0, w, h, 14); c.clip(); fn(w, h); c.restore();
  rr(c, 0, 0, w, h, 14); c.lineWidth = 16; c.strokeStyle = '#fff'; c.stroke(); inkStroke(c, 6);
  c.restore();
}
function sc_tatil(c, t, lt) {
  bgGrad(c, '#2c3440', '#161b22');
  rainStreaks(c, t, 0, 0, W, H, 90, { speed: 2000, len: 60, color: 'rgba(200,215,235,.25)', seed: 4 });
  const k1 = eOut(seg(lt, 0, 0.35)), k2 = eOut(seg(lt, 0.15, 0.5));
  c.save(); c.translate((1 - k1) * -1100, 0);
  panel(c, 60, 230, 960, 600, -0.02, (w, h) => {
    rainyWindow(c, t, 0, 0, w, h, { skyX: -100, skyS: 0.8, n: 90, drops: 50, seed: 17 });
    c.fillStyle = 'rgba(40,30,25,.25)'; c.fillRect(0, 0, w, h);
    drawChar(c, 'an_yanak', 330, h + 20 + bob(t, 3), 600);
    gloomCloud(c, 330, 70, t, 0.7);
  });
  c.restore();
  c.save(); c.translate((1 - k2) * 1100, 0);
  panel(c, 60, 860, 960, 560, 0.02, (w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#46505d'); g.addColorStop(1, '#2a313a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // yan cam
    const win = () => { c.beginPath(); c.moveTo(70, 50); c.lineTo(740, 50); c.lineTo(900, 440); c.lineTo(70, 440); c.closePath(); };
    win(); c.fillStyle = '#6f8090'; c.fill();
    c.save(); win(); c.clip();
    skyline(c, 440, { color: '#4a5666', far: '#5c6978', x: 0, s: 0.6 });
    c.fillStyle = '#1e2329'; c.fillRect(70, 50, 830, 390);
    drawChar(c, 'kara_profil', 430, 470 + bob(t, 3), 470, { shadow: false });
    c.fillStyle = 'rgba(150,175,200,.16)'; c.fillRect(70, 50, 830, 390);
    rainStreaks(c, t, 70, 50, 830, 390, 70, { speed: 900, len: 40, ang: -0.9, color: 'rgba(220,235,250,.5)', seed: 6 });
    glassDrops(c, t, 70, 50, 830, 390, 50, { seed: 19 });
    c.restore();
    win(); inkStroke(c, 6);
    c.fillStyle = '#2c3b33'; c.fillRect(0, 440, w, h - 440); c.fillRect(0, 0, w, 50); c.beginPath(); c.rect(-5, 440, w + 10, h); inkStroke(c, 6);
    rr(c, 640, 500, 150, 26, 13); c.fillStyle = '#1a1f1c'; c.fill();
    rainStreaks(c, t, 0, 440, w, h - 440, 30, { speed: 1600, len: 40, color: 'rgba(210,225,240,.3)', seed: 22 });
  });
  c.restore();
  // rozet
  const b = eBack(seg(lt, 0.5, 0.85));
  if (b > 0) { c.save(); c.translate(W / 2, 845); c.scale(b, b); c.rotate(-0.03);
    rr(c, -440, -62, 880, 124, 62); c.fillStyle = '#fff'; c.fill(); inkStroke(c, 8);
    c.fillStyle = INK; c.font = '800 54px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('KAR TATİLİ', -150, 6); checkX(c, 40, 0, 0.9, true); c.fillText('KAR', 230, 6); checkX(c, 350, 0, 0.9, false);
    c.restore(); }
  stamp(c, 'ANKARA KLASİĞİ!', W / 2, 190, 92, t, wt('tatil', 'Ankara'), { rot: -0.06, fill: '#ffd84a' });
}

// 9) Story atıldı + çamurda off-road
function sc_son(c, t, lt) {
  const tK = wt('son', 'Kara');
  if (t < tK - 0.05) {
    bgGrad(c, '#3a4352', '#1c222b');
    rainStreaks(c, t, 0, 0, W, H, 80, { color: 'rgba(200,215,235,.3)', seed: 8 });
    const px = 200, py = 270, pw = 680, ph = 1130; const k = eBack(seg(lt, 0, 0.4));
    c.save(); c.translate(W / 2, py + ph / 2); c.scale(lerp(0.7, 1, k), lerp(0.7, 1, k)); c.rotate(0.02); c.translate(-W / 2, -(py + ph / 2));
    phoneFrame(c, px, py, pw, ph);
    c.save(); rr(c, px, py, pw, ph, 52); c.clip();
    rainyWindow(c, t, px, py, pw, ph, { skyX: -200, skyS: 0.85, n: 90, drops: 60, seed: 27 });
    drawChar(c, 'an_kahkaha', px + pw / 2 + 30, py + ph + 10, 760, { shadow: false });
    cup(c, px + 170, py + ph - 60, 0.95, t, { rot: -0.08 }); handOnCup(c, px + 150, py + ph - 70, 0.95);
    storyUI(c, px, py, pw, lt / 2.4, 'an ♡   şimdi');
    rr(c, px + 80, py + 170, pw - 160, 170, 24); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill();
    c.fillStyle = INK; c.font = '800 48px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Kar bekledik...', px + pw / 2, py + 220); c.fillStyle = '#2f6fd0'; c.fillText('yağmur geldi!', px + pw / 2, py + 285);
    // kalpler
    for (let i = 0; i < 7; i++) { const a = ((lt * 0.7 + hash(i)) % 1); c.globalAlpha = 1 - a; c.fillStyle = '#ff4d79'; c.font = '800 60px "Baloo 2"'; c.fillText('♥', px + pw - 90 + Math.sin(a * 6 + i) * 30, py + ph - 120 - a * 500); }
    c.globalAlpha = 1;
    c.restore(); c.restore();
    return;
  }
  const l2 = t - tK;
  // çamurlu arazi
  bgGrad(c, '#606c78', '#3b434c');
  for (let i = 0; i < 4; i++) cloudShape(c, 120 + i * 280, 300 + 40 * hash(i), 1.6, '#4c5662', { ink: false });
  c.beginPath(); c.moveTo(0, 900); for (let x = 0; x <= W; x += 30) c.lineTo(x, 900 + Math.sin(x / 140) * 30); c.lineTo(W, H); c.lineTo(0, H); c.fillStyle = '#6b4a2f'; c.fill();
  c.fillStyle = '#7d5a3a'; c.fillRect(0, 1100, W, 900);
  c.fillStyle = 'rgba(140,160,180,.55)'; c.beginPath(); c.ellipse(560, 1250, 380, 50, 0, 0, 7); c.fill();
  rainStreaks(c, t, 0, 0, W, H, 120, { speed: 2100, len: 70, color: 'rgba(210,225,240,.45)', seed: 12 });
  const jx = lerp(-400, 560, eOut(seg(l2, 0, 1.0)));
  // çamur sıçraması
  c.fillStyle = '#5b3b22';
  for (let i = 0; i < 46; i++) { const a = ((l2 * 1.6 + hash(i)) % 1); const x = jx - 230 + (hash(i + 1) - 0.4) * 500 * a; const y = 1240 - Math.sin(a * Math.PI) * 300 * (0.4 + hash(i + 5)); c.globalAlpha = 1 - a * 0.7; c.beginPath(); c.arc(x, y, 6 + 18 * hash(i + 2), 0, 7); c.fill(); }
  c.globalAlpha = 1;
  jeep(c, jx, 1250, 1.3, t, { mud: true, driver: 'kara_kahkaha', driverX: 20, driverH: 170, driverB: -95 });
  // ekrana çamur
  const sp = seg(l2, 0.7, 0.85);
  if (sp > 0) { c.save(); c.globalAlpha = 0.9 * (1 - seg(l2, 1.6, 2.1)); c.fillStyle = '#4e321d'; for (let i = 0; i < 6; i++) { const r = (25 + 45 * hash(i + 20)) * eBack(seg(l2, 0.7 + i * 0.02, 0.9 + i * 0.02)); c.beginPath(); c.arc(80 + hash(i + 30) * 920, 280 + hash(i + 40) * 1100 * (i % 2 ? 0.25 : 1), r, 0, 7); c.fill();
      for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(80 + hash(i + 30) * 920 + Math.cos(j * 1.3 + i) * r * 1.3, 280 + hash(i + 40) * 1100 + Math.sin(j * 1.3 + i) * r * 1.3, r * 0.22, 0, 7); c.fill(); } } c.restore(); }
  stamp(c, 'ÇAMURDA OFF-ROAD!', W / 2, 330, 88, t, tK + 0.3, { rot: -0.05 });
}

// 10) Kapanış
function sc_cta(c, t, lt) {
  bgGrad(c, '#1f2a3d', '#0f141e');
  skyline(c, 1150, { color: '#273244', far: '#34415a', x: -40, s: 1.0, lights: 'rgba(255,214,120,.6)' });
  c.fillStyle = '#1a2130'; c.fillRect(0, 1145, W, 800);
  // ıslak yol yansımaları
  for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(255,214,120,${0.08 + 0.1 * hash(i)})`; c.fillRect(60 + i * 85, 1160, 20, 120 + 120 * hash(i + 2)); }
  rainStreaks(c, t, 0, 0, W, H, 150, { speed: 2100, len: 70, color: 'rgba(210,225,245,.45)', seed: 14 });
  const k = eBack(seg(lt, 0, 0.45));
  c.save(); c.translate(W / 2, 1250); c.scale(lerp(0.8, 1, k), lerp(0.8, 1, k)); c.translate(-W / 2, -1250);
  umbrella(c, W / 2, 520, 450);
  drawChar(c, 'an_gulumse', 330, 1270 + bob(t, 3), 700);
  drawChar(c, 'kara_sirit', 760, 1270 + bob(t + 1, 3), 760);
  c.restore();
  // ön plan: ıslak taş duvar
  c.fillStyle = '#3b4250'; c.fillRect(-10, 1240, W + 20, 700); c.beginPath(); c.rect(-10, 1240, W + 20, 700); inkStroke(c, 8);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.strokeRect((r % 2 ? -90 : 0) + i * 200, 1240 + r * 90, 200, 90); }
  c.fillStyle = 'rgba(160,190,230,.15)'; c.fillRect(0, 1240, W, 14);
  const tY = wt('cta', 'Yorumlara');
  const b = eBack(seg(t, tY, tY + 0.35));
  if (b > 0) { c.save(); c.translate(W / 2, 1335); c.scale(b, b); rr(c, -330, -58, 660, 116, 58); c.fillStyle = '#ffd84a'; c.fill(); inkStroke(c, 8);
    c.fillStyle = INK; c.font = '800 58px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('YORUMLARA YAZ!', 0, 6); c.restore(); }
  stamp(c, 'KAR NEREDE?', W / 2, 250, 104, t, LN('cta').sceneStart + 0.2, { rot: -0.04, fill: '#cfe0ff' });
}

const SCENES = { haber: sc_haber, plan: sc_plan, an_hayal: sc_an_hayal, kara_hayal: sc_kara_hayal, sabah: sc_sabah, an_gercek: sc_an_gercek, kara_gercek: sc_kara_gercek, tatil: sc_tatil, son: sc_son, cta: sc_cta };
