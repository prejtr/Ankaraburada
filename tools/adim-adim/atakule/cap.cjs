const {chromium}=require('playwright'),fs=require('fs');const d=__dirname;
const F=n=>fs.readFileSync(`${d}/../f/${n}.woff2`).toString('base64'),f=F('a'),fx=F('x');
const T={open:['Manzara',1180,'',0,0],build:['Dikersin',1180,'125 METRE',790,800],rest:['Döndürürsün',1130,'SAATTE 1 TUR',540,235],old:['Alışveriş',1500,'ANKARA’NIN İLK AVM’Sİ',540,250],final:['Yaptın',1740,'',0,0]};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [k,[w,y,t,x,ty]] of Object.entries(T)){ if(!fs.existsSync(`${d}/hq_${k}.png`))continue;
const im=fs.readFileSync(`${d}/hq_${k}.png`).toString('base64');
await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${f})}@font-face{font-family:B;src:url(data:font/woff2;base64,${fx});unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}body{margin:0;width:1080px;height:1920px;background:url(data:image/png;base64,${im});position:relative;font-family:B;overflow:hidden}
div{position:absolute;left:0;right:0;text-align:center;line-height:1;paint-order:stroke fill;-webkit-text-stroke:16px #14213d;filter:drop-shadow(0 6px 5px rgba(0,0,0,.45))}</style>
<div style="top:${y}px;font-size:88px;color:#fff">${w}</div><div style="top:${ty}px;left:${(x-540)*2}px;font-size:92px;color:#ffd21f">${t}</div>`);
await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${d}/k_${k}.jpg`,type:'jpeg',quality:93});}
await b.close()})();
