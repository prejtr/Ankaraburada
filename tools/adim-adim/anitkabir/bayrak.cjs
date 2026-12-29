const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1500,height:1000}});
// Türk Bayrağı Kanunu oranları: G=1000, A=500, B=500, C=62.5, D=400, E=333, F=250
const cx=500+62.5+0,sx=0;const star=(x,y,r)=>[...Array(5)].map((_,i)=>{const a=Math.PI+i*4*Math.PI/5;return `${x+r*Math.cos(a)},${y+r*Math.sin(a)}`}).join(' ');
const inL=562.5-200; const sxx=inL+333.3+125;
await p.setContent(`<body style="margin:0"><svg width=1500 height=1000><rect width=1500 height=1000 fill="#E30A17"/><circle cx=500 cy=500 r=250 fill=#fff /><circle cx=562.5 cy=500 r=200 fill="#E30A17"/><polygon points="${star(sxx,500,125)}" fill=#fff /></svg>`);await p.screenshot({path:process.argv[2]});await b.close()})()
