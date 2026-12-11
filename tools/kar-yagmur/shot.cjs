// node shot.cjs out_dir t1 t2 ...  — test kareleri
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const port = srv.address().port;
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 400)); });
  p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto(`http://localhost:${port}/render.html`);
  await p.waitForFunction('window.READY', null, { timeout: 120000 });
  for (const t of process.argv.slice(3)) {
    const t0 = Date.now();
    await p.evaluate(T => window.renderAt(T), parseFloat(t));
    await p.screenshot({ path: `${out}/t${t}.jpg`, type: 'jpeg', quality: 85 });
    console.log(t, Date.now() - t0, 'ms');
  }
  await b.close(); srv.close();
});
