// node shot.cjs t1 t2 ... -> build/k_<t>.jpg (2 paralel sayfa, yarım çözünürlük)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.mp3': 'audio/mpeg' };
(async () => {
  const sv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const ts = process.argv.slice(2);
  await Promise.all([0, 1].map(async k => {
    const p = await b.newPage({ viewport: { width: 540, height: 960 } }); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.text().slice(0, 600))); p.on('pageerror', e => console.log('HATA', e.stack.slice(0, 600)));
    await p.goto(`http://localhost:${sv.address().port}/index.html?render=1`); await p.waitForFunction('window.READY', null, { timeout: 60000 }); await p.evaluate(() => READY); await p.evaluate(() => setScale(.5));
    for (let i = k; i < ts.length; i += 2) { const d = await p.evaluate(t => { renderAt(t); return document.getElementById('cv').toDataURL('image/jpeg', .85); }, +ts[i]); fs.writeFileSync(`build/k_${ts[i]}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  })); await b.close(); sv.close();
})();
