// node led.cjs cikti.png "Üst satır" "alt satır"
const {chromium}=require('playwright'),fs=require('fs');const [,,out,a,b]=process.argv,F=n=>fs.readFileSync(`${__dirname}/../f/${n}.woff2`).toString('base64');
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:2400,height:560}});
await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${F('a')})}@font-face{font-family:B;src:url(data:font/woff2;base64,${F('x')});unicode-range:U+0100-02BA}
body{margin:0;width:2400px;height:560px;display:flex;align-items:center;justify-content:center;gap:70px;font-family:B;color:#fff;background:linear-gradient(100deg,#5b2bbf,#c1277d 45%,#e8453c 72%,#f59a2f)}
#t{line-height:1.05}#a{font-size:${b?175:170}px;white-space:nowrap}#b{font-size:175px;white-space:nowrap}</style>
<svg width=330 height=330 viewBox="0 0 24 24" fill=none stroke=#fff stroke-width=2.1><rect x=2.5 y=2.5 width=19 height=19 rx=5.5 /><circle cx=12 cy=12 r=4.6 /><circle cx=17.3 cy=6.7 r=.7 fill=#fff /></svg><div id=t><div id=a></div><div id=b></div></div>`);
await p.evaluate(([a,b])=>{document.getElementById('a').textContent=a;document.getElementById('b').textContent=b||''},[a,b]);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
console.log(await p.evaluate(()=>document.body.scrollWidth));await p.screenshot({path:out});await br.close()})();
