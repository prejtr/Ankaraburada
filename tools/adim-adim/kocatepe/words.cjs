// node words.cjs words.json outdir W H -> kelime PNG'leri (1080 taban)
const {chromium}=require('playwright'),fs=require('fs');const [,,wj,out]=process.argv;const d=__dirname,F=n=>fs.readFileSync(`${d}/../f/${n}.woff2`).toString('base64');
const W=JSON.parse(fs.readFileSync(wj));fs.mkdirSync(out,{recursive:true});
const up=s=>s.replace(/[.,!?]/g,'').replace(/^./,c=>c.toLocaleUpperCase('tr'));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:190}});
await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${F('a')})}@font-face{font-family:B;src:url(data:font/woff2;base64,${F('x')});unicode-range:U+0100-02BA,U+1E00-1E9F}
body{margin:0;background:transparent;font-family:B}#t{height:190px;display:flex;align-items:center;justify-content:center;line-height:1;white-space:nowrap;paint-order:stroke fill;-webkit-text-stroke:16px #14213d;filter:drop-shadow(0 6px 5px rgba(0,0,0,.45))}</style><div id=t>Şğİ</div>`);
await p.evaluate(()=>Promise.all([document.fonts.load('88px B','abc'),document.fonts.load('88px B','şğİ')]));
const shot=async(f,t,c,s)=>{await p.evaluate(([t,c,s])=>{const e=document.getElementById('t');e.textContent=t;e.style.color=c;e.style.fontSize=s+'px'},[t,c,s]);await p.screenshot({path:`${out}/${f}.png`,omitBackground:true})};
for(let i=0;i<W.length;i++)await shot('w'+i,up(W[i][0]),'#fff',88);
for(let i=0;i<=88;i++)await shot('m'+i,i+' METRE','#ffd21f',92);for(let i=1;i<=26;i++)await shot('d'+i,i+' KUBBE','#ffd21f',92);for(let i=1967;i<=1987;i++)await shot('y'+i,''+i,'#ffd21f',110);for(const [k,t] of Object.entries({cap:'3,10 METRE',kisi:'24.000 KİŞİ'}))await shot(k,t,'#ffd21f',92);await b.close()})();