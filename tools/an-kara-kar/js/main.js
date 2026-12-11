// Kare oluşturucu: sahne + geçiş + altyazı
const cv = document.getElementById('cv'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d');
const XF = 0.22;
function sceneAt(t) { const L = TL.lines; let i = L.findIndex(l => t < l.sceneEnd); return i < 0 ? L.length - 1 : i; }
function drawScene(c, i, t) { const l = TL.lines[i]; c.save(); SCENES[l.id](c, t, t - l.sceneStart); c.restore(); }
function subtitle(c, t) {
  let cur = null;
  for (const l of TL.lines) for (let j = 0; j < l.subs.length; j++) { const s = l.subs[j]; const e = j === l.subs.length - 1 ? s.e + 0.35 : s.e; if (t >= s.s - 0.05 && t < e) cur = s; }
  if (!cur) return;
  c.save(); c.font = '700 54px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(cur.text).width + 56, y = 1497;
  rr(c, W / 2 - w / 2, y - 44, w, 88, 22); c.fillStyle = 'rgba(12,10,12,.62)'; c.fill();
  c.fillStyle = '#fff'; c.fillText(cur.text, W / 2, y + 4); c.restore();
}
function renderAt(t) {
  const i = sceneAt(t), l = TL.lines[i];
  ctx.clearRect(0, 0, W, H);
  drawScene(ctx, i, t);
  if (i + 1 < TL.lines.length && t > l.sceneEnd - XF) { // sonraki sahneye yumuşak geçiş
    const k = seg(t, l.sceneEnd - XF, l.sceneEnd + 0.0001);
    octx.clearRect(0, 0, W, H); drawScene(octx, i + 1, t); ctx.save(); ctx.globalAlpha = eInOut(k); ctx.drawImage(off, 0, 0); ctx.restore();
  }
  const fi = seg(t, 0, 0.25), fo = 1 - seg(t, TL.total - 0.6, TL.total);
  if (fi < 1 || fo < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - Math.min(fi, fo)})`; ctx.fillRect(0, 0, W, H); }
  subtitle(ctx, t);
}
const CHARS = ['an_yanak','an_kahkaha','an_gulumse','an_boy','an_goz','an_on','an_yan','kara_on','kara_yan','kara_ense','kara_profil','kara_kahkaha','kara_sirit','kara_boy','cift'];
window.READY = (async () => {
  for (const [f, u] of [['Baloo 2', 'assets/Baloo2.ttf']]) { const ff = new FontFace(f, `url(${u})`, { weight: '400 800' }); await ff.load(); document.fonts.add(ff); }
  await loadImages([...CHARS.map(k => [k, `assets/${k}.png`]), ['sahne', 'assets/an-kara-sahne.png']]);
  renderAt(0); return true;
})();
window.renderAt = renderAt;
