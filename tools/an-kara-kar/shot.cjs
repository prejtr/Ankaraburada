// Belirli zamanlarda ekran görüntüsü: node shot.cjs out_prefix t1 t2 ...
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text()); }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('file://' + path.resolve('index.html') + '?render=1'); await p.evaluate(() => READY);
  await p.addStyleTag({ content: '.stage{height:1920px!important;border-radius:0}.bar,.note{display:none}.wrap{padding:0}' });
  const [pre, ...ts] = process.argv.slice(2);
  for (const t of ts) { await p.evaluate(t => renderAt(+t), t); const c = await p.$('canvas'); await c.screenshot({ path: `${pre}_${t}.jpg`, type: 'jpeg', quality: 85 }); }
  await b.close();
})();
