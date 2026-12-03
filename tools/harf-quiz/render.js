// Sahneyi kare kare çizer ve ses ile birleştirip MP4 üretir.
// Kullanım: node render.js build/audio.m4a build/harf-quiz.mp4 [paralel=4]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const BUILD = path.join(HERE, 'build');
const [audio, out, workersArg] = process.argv.slice(2);
const WORKERS = Math.max(1, +workersArg || 4);
const TL = JSON.parse(fs.readFileSync(path.join(BUILD, 'timeline.js'), 'utf8').replace(/^window\.TIMELINE=/, '').replace(/;\s*$/, ''));
const FPS = TL.fps;
const N = Math.ceil(TL.duration * FPS);

async function renderRange(browser, w, from, to) {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', e => console.error('Sayfa hatası:', e.message));
  await page.goto('file://' + path.join(HERE, 'index.html') + '?render');
  await page.evaluate(() => window.__ready);
  const part = path.join(BUILD, `part${w}.mp4`);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), part], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
  for (let f = from; f < to; f++) {
    await page.evaluate(t => window.__draw(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (w === 0 && (f - from) % 150 === 0) process.stdout.write(`\r  kare ${f - from}/${to - from} (işçi 1/${WORKERS})   `);
  }
  ff.stdin.end();
  await done;
  await page.close();
  return part;
}

(async () => {
  console.log(`Render: ${N} kare, ${WORKERS} paralel işçi, 1080x1920 @ ${FPS} fps`);
  const t0 = Date.now();
  const browser = await chromium.launch();
  const per = Math.ceil(N / WORKERS);
  const parts = await Promise.all([...Array(WORKERS)].map((_, w) => renderRange(browser, w, w * per, Math.min(N, (w + 1) * per))));
  await browser.close();
  const list = path.join(BUILD, 'parts.txt');
  fs.writeFileSync(list, parts.map(p => `file '${p}'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', audio,
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  parts.forEach(p => fs.unlinkSync(p)); fs.unlinkSync(list);
  console.log(`\nHazır: ${out}  (${((Date.now() - t0) / 1000).toFixed(0)} sn)`);
})().catch(e => { console.error(e); process.exit(1); });
