// MP4 render: node frames.cjs [fps] -> build/an_kara_kar.mp4 (önizleme sayfasıyla aynı kareler)
const { chromium } = require('playwright'); const path = require('path'); const { spawn } = require('child_process');
const fps = +(process.argv[2] || 30), N = 4;
async function part(k, total) {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve('index.html') + '?render=1'); await p.evaluate(() => READY);
  const n = Math.ceil(total * fps), a = Math.floor(n * k / N), e = Math.floor(n * (k + 1) / N);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', `build/part${k}.mp4`]);
  for (let i = a; i < e; i++) { const d = await p.evaluate(t => { renderAt(t); return document.getElementById('cv').toDataURL('image/jpeg', 0.95); }, i / fps); ff.stdin.write(Buffer.from(d.split(',')[1], 'base64')); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
}
(async () => {
  const total = require('./build/timeline.json').total;
  await Promise.all([...Array(N).keys()].map(k => part(k, total)));
  require('fs').writeFileSync('build/parts.txt', [...Array(N).keys()].map(k => `file 'part${k}.mp4'`).join('\n'));
  spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'build/parts.txt', '-i', 'build/audio.mp3', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'build/an_kara_kar.mp4'], { stdio: 'inherit' }).on('close', () => console.log('ok build/an_kara_kar.mp4'));
})();
