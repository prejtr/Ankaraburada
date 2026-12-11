// node frames.cjs outdir start end fps — kareleri JPEG olarak üretir
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const [out, a, b, fps] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5]];
  fs.mkdirSync(out, { recursive: true });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/render.html`);
  await p.waitForFunction('window.READY', null, { timeout: 120000 });
  for (let f = a; f < b; f++) {
    const fn = `${out}/f${String(f).padStart(5, '0')}.jpg`;
    if (fs.existsSync(fn)) continue;
    await p.evaluate(T => window.renderAt(T), f / fps);
    await p.screenshot({ path: fn, type: 'jpeg', quality: 93 });
    if (f % 60 === 0) console.log(f);
  }
  await br.close(); srv.close();
});
