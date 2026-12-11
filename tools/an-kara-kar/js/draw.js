// Ortak çizim yardımcıları — çizgi roman / sticker stili (kalın koyu hatlar, sıcak tonlar)
const W = 1080, H = 1920;
const INK = '#1b1113';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eOut = k => 1 - Math.pow(1 - k, 3);
const eInOut = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const eBack = k => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const IMG = {};
function loadImages(list) {
  return Promise.all(list.map(([k, src]) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => rej(src); im.src = src;
  })));
}

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function inkStroke(c, lw = 7) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

// Karakter: alt kenar ortası (cx,bottom), yüksekliğe göre ölçek
function drawChar(c, key, cx, bottom, hgt, o = {}) {
  const im = IMG[key]; if (!im) return;
  const w = im.width * hgt / im.height;
  c.save();
  c.globalAlpha *= (o.alpha ?? 1);
  c.translate(cx, bottom);
  if (o.rot) c.rotate(o.rot);
  const s = o.scale ?? 1; c.scale(s * (o.flip ? -1 : 1), s);
  if (o.shadow !== false) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 30; c.shadowOffsetY = 10; }
  c.drawImage(im, -w / 2, -hgt, w, hgt);
  c.restore();
}

// Çizgi roman yazısı
function comic(c, txt, x, y, size, o = {}) {
  c.save();
  c.translate(x, y); if (o.rot) c.rotate(o.rot);
  const s = o.scale ?? 1; c.scale(s, s);
  c.globalAlpha *= (o.alpha ?? 1);
  c.font = `800 ${size}px "Baloo 2"`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.22; c.strokeStyle = o.stroke || INK; c.strokeText(txt, 0, size * 0.06);
  c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowOffsetY = size * 0.08;
  c.lineWidth = size * 0.22; c.strokeText(txt, 0, size * 0.06);
  c.shadowColor = 'transparent';
  c.fillStyle = o.fill || '#ffd84a'; c.fillText(txt, 0, size * 0.06);
  c.restore();
}
// Pop animasyonlu damga yazı
function stamp(c, txt, x, y, size, t, t0, o = {}) {
  if (t < t0) return;
  const k = eBack(seg(t, t0, t0 + 0.32));
  const out = o.until ? 1 - seg(t, o.until, o.until + 0.2) : 1;
  if (out <= 0) return;
  comic(c, txt, x, y, size, { ...o, scale: k * (1 + 0.02 * Math.sin((t - t0) * 9)), alpha: out });
}

// ——— Hava efektleri ———
function rainStreaks(c, t, x, y, w, h, n, o = {}) {
  const sp = o.speed || 1900, len = o.len || 60, ang = o.ang ?? 0.18, seed = o.seed || 1;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.strokeStyle = o.color || 'rgba(210,225,240,.55)'; c.lineWidth = o.lw || 3; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const hx = hash(i * 3.1 + seed), hp = hash(i * 7.7 + seed), hs = 0.7 + 0.6 * hash(i * 1.3 + seed);
    const span = h + len + 200;
    const yy = ((hp * span + t * sp * hs) % span) - len - 100;
    const xx = x + hx * (w + 200) - 100 - yy * ang;
    c.moveTo(xx, y + yy); c.lineTo(xx - len * ang * hs, y + yy + len * hs);
  }
  c.stroke(); c.restore();
}
function snow(c, t, x, y, w, h, n, o = {}) {
  const seed = o.seed || 2;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = o.color || 'rgba(255,255,255,.95)';
  for (let i = 0; i < n; i++) {
    const r = (o.r || 7) * (0.45 + hash(i * 2.3 + seed));
    const sp = (o.speed || 120) * (0.6 + 0.8 * hash(i * 5.1 + seed));
    const span = h + 40;
    const yy = ((hash(i * 9.7 + seed) * span + t * sp) % span) - 20;
    const xx = x + hash(i * 4.4 + seed) * w + Math.sin(t * 1.3 + i) * 18;
    c.globalAlpha = 0.6 + 0.4 * hash(i * 6.6 + seed);
    c.beginPath(); c.arc(xx, y + yy, r, 0, 7); c.fill();
  }
  c.restore();
}
// Camdaki damlalar; clearFn(x,y)-> 0..1 görünürlük (silecek için)
function glassDrops(c, t, x, y, w, h, n, o = {}) {
  const seed = o.seed || 3;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let i = 0; i < n; i++) {
    let dx = x + hash(i * 1.7 + seed) * w, dy = y + hash(i * 2.9 + seed) * h;
    const r = 4 + 13 * Math.pow(hash(i * 3.3 + seed), 2.2);
    // bazı damlalar aşağı kayar
    if (r > 11 && !o.noSlide) { const sp = 40 + 120 * hash(i + seed); dy = y + ((dy - y + t * sp) % h);
      c.strokeStyle = 'rgba(220,235,255,.22)'; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(dx, dy - 90); c.lineTo(dx, dy); c.stroke(); }
    let a = 1;
    if (o.clearFn) a = o.clearFn(dx, dy, i);
    if (a <= 0.02) continue;
    c.globalAlpha = a;
    c.fillStyle = 'rgba(190,210,230,.28)'; c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(20,30,45,.35)'; c.lineWidth = 1.6; c.beginPath(); c.arc(dx, dy + 0.8, r, 0.2, Math.PI - 0.2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(dx - r * 0.35, dy - r * 0.35, r * 0.28, 0, 7); c.fill();
    c.globalAlpha = 1;
  }
  c.restore();
}

// ——— Ankara silüeti (Atakule + Kocatepe + bloklar) ———
function skyline(c, baseY, o = {}) {
  const col = o.color || '#3a4656', far = o.far || '#566477', sx = o.x || 0, s = o.s || 1;
  c.save(); c.translate(sx, baseY); c.scale(s, s);
  // uzak bloklar
  c.fillStyle = far;
  for (let i = 0; i < 16; i++) { const bw = 70 + 60 * hash(i + 40), bh = 120 + 200 * hash(i + 90); c.fillRect(-60 + i * 75, -bh, bw, bh + 4); }
  c.fillStyle = col;
  // Kocatepe camii
  const kx = 250;
  c.fillRect(kx - 130, -110, 260, 112);
  c.beginPath(); c.arc(kx, -110, 95, Math.PI, 0); c.fill();
  c.beginPath(); c.arc(kx - 105, -100, 42, Math.PI, 0); c.arc(kx + 105, -100, 42, Math.PI, 0); c.fill();
  c.fillRect(kx - 4, -230, 8, 30);
  for (const mx of [-175, -150, 150, 175]) {
    const mh = Math.abs(mx) > 160 ? 330 : 300;
    c.fillRect(kx + mx - 8, -mh, 16, mh); c.fillRect(kx + mx - 13, -mh * 0.72, 26, 9);
    c.beginPath(); c.moveTo(kx + mx - 9, -mh); c.lineTo(kx + mx, -mh - 50); c.lineTo(kx + mx + 9, -mh); c.fill();
  }
  // Atakule
  const ax = 790;
  c.fillRect(ax - 22, -380, 44, 382);
  c.beginPath(); c.moveTo(ax - 40, -380); c.lineTo(ax - 85, -420); c.lineTo(ax - 85, -470); c.lineTo(ax + 85, -470); c.lineTo(ax + 85, -420); c.lineTo(ax + 40, -380); c.fill();
  c.beginPath(); c.ellipse(ax, -478, 70, 22, 0, 0, 7); c.fill();
  c.fillRect(ax - 4, -560, 8, 90);
  // yakın bloklar
  for (let i = 0; i < 9; i++) { const bx = -40 + i * 135 + 30 * hash(i + 7); if (Math.abs(bx - ax) < 70 || Math.abs(bx - kx) < 190) continue; const bh = 140 + 120 * hash(i + 3); c.fillRect(bx, -bh, 95, bh + 4);
    if (o.lights) { c.fillStyle = o.lights; for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) if (hash(i * 31 + r * 7 + q) > 0.55) c.fillRect(bx + 14 + q * 26, -bh + 18 + r * 26, 12, 14); c.fillStyle = col; } }
  if (o.snow) { // çatılarda kar
    c.fillStyle = '#f4f8ff';
    c.beginPath(); c.arc(kx, -112, 97, Math.PI, Math.PI * 2); c.arc(kx, -112, 97, Math.PI * 2, Math.PI, true); c.fill();
    c.beginPath(); c.ellipse(ax, -482, 72, 14, 0, Math.PI, 0); c.fill();
    for (let i = 0; i < 16; i++) { const bw = 70 + 60 * hash(i + 40), bh = 120 + 200 * hash(i + 90); c.fillRect(-60 + i * 75, -bh - 6, bw, 12); }
  }
  c.restore();
}

// ——— Nesneler ———
function cup(c, x, y, s, t, o = {}) { // takeaway kahve bardağı; (x,y)= alt orta
  c.save(); c.translate(x, y); c.scale(s, s); if (o.rot) c.rotate(o.rot);
  // buhar
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 7; c.lineCap = 'round';
  for (let k = 0; k < 3; k++) { c.beginPath(); for (let j = 0; j <= 20; j++) { const yy = -250 - j * 6; const xx = -30 + k * 30 + Math.sin(j * 0.45 + t * 4 + k) * 9; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.globalAlpha = 0.55; c.stroke(); }
  c.globalAlpha = 1;
  c.beginPath(); c.moveTo(-62, -215); c.lineTo(62, -215); c.lineTo(48, 0); c.lineTo(-48, 0); c.closePath();
  c.fillStyle = '#f7f1e8'; c.fill(); inkStroke(c, 6);
  c.beginPath(); c.moveTo(-58, -160); c.lineTo(58, -160); c.lineTo(53, -80); c.lineTo(-53, -80); c.closePath(); c.fillStyle = '#a0612f'; c.fill(); inkStroke(c, 5);
  c.fillStyle = '#f7e2c8'; c.font = '800 40px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', 0, -118);
  rr(c, -72, -245, 144, 32, 10); c.fillStyle = '#2b2224'; c.fill(); inkStroke(c, 5);
  rr(c, -56, -262, 112, 22, 8); c.fillStyle = '#3a3032'; c.fill(); inkStroke(c, 5);
  c.restore();
}
function handOnCup(c, x, y, s) { // bardağı tutan el (parmaklar önde)
  c.save(); c.translate(x, y); c.scale(s, s);
  const skin = '#f2c3a7', sh = '#d99e83';
  for (let i = 0; i < 4; i++) { rr(c, -78 + i * 4, -150 + i * 30, 104 - i * 6, 30, 15); c.fillStyle = skin; c.fill(); inkStroke(c, 5);
    c.fillStyle = sh; c.fillRect(-72 + i * 4, -126 + i * 30, 70, 3); }
  c.beginPath(); c.ellipse(52, -168, 16, 34, -0.5, 0, 7); c.fillStyle = skin; c.fill(); inkStroke(c, 5);
  c.restore();
}
function snowflake(c, x, y, r, rot = 0, col = '#fff') {
  c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = col; c.lineWidth = r * 0.16; c.lineCap = 'round';
  for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.6); c.lineTo(-r * 0.25, -r * 0.82); c.moveTo(0, -r * 0.6); c.lineTo(r * 0.25, -r * 0.82); c.stroke(); }
  c.restore();
}
function cloudShape(c, x, y, s, fill, o = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.arc(-60, 10, 50, 0, 7); c.arc(0, -20, 65, 0, 7); c.arc(65, 5, 52, 0, 7); c.arc(10, 30, 50, 0, 7);
  c.fillStyle = fill; c.fill();
  if (o.ink !== false) { c.lineWidth = 6 / s; c.strokeStyle = INK; c.stroke(); c.fill(); }
  c.restore();
}
function phoneFrame(c, x, y, w, h, t, prog, user) {
  c.save();
  rr(c, x - 18, y - 18, w + 36, h + 36, 70); c.fillStyle = '#121012'; c.fill(); inkStroke(c, 8);
  c.restore();
}
function storyUI(c, x, y, w, prog, user) {
  rr(c, x + 30, y + 26, w - 60, 8, 4); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
  rr(c, x + 30, y + 26, (w - 60) * clamp(prog), 8, 4); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.arc(x + 70, y + 84, 28, 0, 7); c.fillStyle = '#f2b37a'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#e8487c'; c.stroke();
  c.fillStyle = '#fff'; c.font = '700 34px "Baloo 2"'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.fillText(user, x + 112, y + 86); c.shadowBlur = 0;
}
function jeep(c, x, y, s, t, o = {}) { // yan görünüş, sağa bakar; (x,y)= zemin ortası
  c.save(); c.translate(x, y); c.scale(s, s);
  const body = o.color || '#9b2f24', dark = '#5e1a14';
  const bounce = Math.sin(t * 14) * 4;
  c.translate(0, bounce);
  // gövde
  c.beginPath(); c.moveTo(-330, -95); c.lineTo(-330, -250); c.lineTo(-300, -270); c.lineTo(90, -270); c.lineTo(170, -175); c.lineTo(320, -160); c.lineTo(335, -130); c.lineTo(335, -95); c.closePath();
  c.fillStyle = body; c.fill(); inkStroke(c, 8);
  c.fillStyle = dark; c.fillRect(-330, -125, 665, 28);
  // tavan bagajı
  rr(c, -300, -300, 360, 18, 6); c.fillStyle = '#222'; c.fill(); inkStroke(c, 5);
  for (const bx of [-260, -60, 30]) { c.fillStyle = '#222'; c.fillRect(bx, -285, 12, 18); }
  // camlar
  c.save();
  c.beginPath(); c.moveTo(-90, -250); c.lineTo(70, -250); c.lineTo(140, -180); c.lineTo(-90, -180); c.closePath();
  c.fillStyle = '#9fb7c9'; c.fill();
  c.clip();
  if (o.driver) drawChar(c, o.driver, o.driverX ?? 20, o.driverB ?? -80, o.driverH ?? 150, { shadow: false, flip: o.driverFlip });
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(-60, -250); c.lineTo(0, -250); c.lineTo(-60, -180); c.lineTo(-120, -180); c.fill();
  c.restore();
  c.beginPath(); c.moveTo(-90, -250); c.lineTo(70, -250); c.lineTo(140, -180); c.lineTo(-90, -180); c.closePath(); inkStroke(c, 6);
  rr(c, -300, -250, 190, 70, 8); c.fillStyle = '#7f98ab'; c.fill(); inkStroke(c, 6);
  // yedek lastik
  c.beginPath(); c.arc(-350, -170, 55, 0, 7); c.fillStyle = '#1d1a1b'; c.fill(); inkStroke(c, 6);
  // far
  c.beginPath(); c.ellipse(322, -142, 10, 16, 0, 0, 7); c.fillStyle = '#ffe7a0'; c.fill(); inkStroke(c, 4);
  // çamur lekeleri
  if (o.mud) { c.fillStyle = '#5b3b22'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(-320 + hash(i + 5) * 640, -100 - hash(i + 9) * 80 * hash(i), 8 + 20 * hash(i + 2), 0, 7); c.fill(); } }
  // tekerler
  for (const wx of [-200, 205]) {
    c.beginPath(); c.arc(wx, -10, 88, 0, 7); c.fillStyle = '#1a1617'; c.fill(); inkStroke(c, 7);
    c.beginPath(); c.arc(wx, -10, 44, 0, 7); c.fillStyle = '#8c8c8c'; c.fill(); inkStroke(c, 5);
    c.save(); c.translate(wx, -10); c.rotate(t * 9); c.strokeStyle = '#3a3a3a'; c.lineWidth = 7;
    for (let k = 0; k < 5; k++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 38); c.stroke(); }
    c.restore();
    if (o.mud) { c.fillStyle = 'rgba(91,59,34,.85)'; c.beginPath(); c.arc(wx, -10, 88, 0.2, 2.9); c.arc(wx, -10, 60, 2.9, 0.2, true); c.fill(); }
  }
  c.restore();
}
function umbrella(c, cx, top, r) {
  c.save();
  c.strokeStyle = INK; c.lineWidth = 12; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx, top + r * 1.45); c.arc(cx + 28, top + r * 1.45, 28, Math.PI, 0, true); c.stroke();
  c.strokeStyle = '#3b2b25'; c.lineWidth = 6; c.stroke();
  c.beginPath(); c.moveTo(cx - r, top + r * 0.55);
  c.quadraticCurveTo(cx - r * 0.9, top - r * 0.2, cx, top - r * 0.25);
  c.quadraticCurveTo(cx + r * 0.9, top - r * 0.2, cx + r, top + r * 0.55);
  const n = 5; for (let i = n; i > 0; i--) { const x1 = cx - r + (2 * r) * (i - 1) / n; c.quadraticCurveTo((cx - r + (2 * r) * (i - 0.5) / n), top + r * 0.32, x1, top + r * 0.55); }
  c.closePath(); c.fillStyle = '#d8343c'; c.fill(); inkStroke(c, 8);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 5;
  for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(cx, top - r * 0.22); c.quadraticCurveTo(lerp(cx, cx - r + 2 * r * i / n, 0.6), top, cx - r + 2 * r * i / n, top + r * 0.55); c.stroke(); }
  c.restore();
}
function vignette(c, a = 0.55) {
  const g = c.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function dreamBorder(c, t) { // hayal bulutu çerçevesi
  c.save(); c.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < 26; i++) {
    const k = i / 26, ang = k * Math.PI * 2;
    const per = (i % 2 ? 1 : 0.8);
    let x, y;
    // dikdörtgen çevresinde dolaş
    const p = k * 2 * (W + H);
    if (p < W) { x = p; y = 0; } else if (p < W + H) { x = W; y = p - W; } else if (p < 2 * W + H) { x = W - (p - W - H); y = H; } else { x = 0; y = H - (p - 2 * W - H); }
    const r = (110 + 40 * hash(i)) * per + Math.sin(t * 2 + i) * 6;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.restore();
}
function sparkle(c, x, y, r, t, col = '#fff') {
  const k = 0.6 + 0.4 * Math.sin(t * 6 + x);
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r * 0.3, 0); }
  c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .12, -r * .12, r, 0); c.quadraticCurveTo(r * .12, r * .12, 0, r); c.quadraticCurveTo(-r * .12, r * .12, -r, 0); c.quadraticCurveTo(-r * .12, -r * .12, 0, -r); c.fill();
  c.restore();
}
function checkX(c, x, y, s, ok) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fillStyle = ok ? '#3cb35a' : '#e2373f'; c.fill(); inkStroke(c, 6);
  c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath();
  if (ok) { c.moveTo(-18, 2); c.lineTo(-5, 16); c.lineTo(20, -14); } else { c.moveTo(-15, -15); c.lineTo(15, 15); c.moveTo(15, -15); c.lineTo(-15, 15); }
  c.stroke(); c.restore();
}
