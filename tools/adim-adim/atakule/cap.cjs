const {chromium}=require('playwright'),fs=require('fs');const d=__dirname;
const f=fs.readFileSync(d+'/../f/b.ttf').toString('base64');
const T={open:['Manzara',1180,'',0,0],build:['Dikersin',1180,'125 METRE',560,640],rest:['Döndürürsün',1130,'SAATTE 1 TUR',540,235],old:['Alışveriş',1500,'ANKARA’NIN İLK AVM’Sİ',540,250],final:['Yaptın',1500,'',0,0]};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [k,[w,y,t,x,ty]] of Object.entries(T)){ if(!fs.existsSync(`${d}/hq_${k}.png`))continue;
const im=fs.readFileSync(`${d}/hq_${k}.png`).toString('base64');
await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/ttf;base64,${f})}body{margin:0;width:1080px;height:1920px;background:url(data:image/png;base64,${im});position:relative;font-family:B;overflow:hidden}
div{position:absolute;left:0;right:0;text-align:center;line-height:1;paint-order:stroke fill;-webkit-text-stroke:16px #14213d;filter:drop-shadow(0 6px 5px rgba(0,0,0,.45))}</style>
<div style="top:${y}px;font-size:88px;color:#fff">${w}</div><div style="top:${ty}px;font-size:92px;color:#ffd21f">${t}</div>`);
await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${d}/k_${k}.jpg`,type:'jpeg',quality:93});}
await b.close()})();
