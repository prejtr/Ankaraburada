import json,sys
name=sys.argv[1] if len(sys.argv)>1 else 'demir'
OFF=0.3
PH=["Hiç merak ettiniz mi?","Hava çok soğuk olmasına rağmen,","neden bazen kar yerine yağmur yağar?",
"Aslında kar,","bulutların içerisinde,","uygun koşullarda oluşan","buz kristallerinin büyümesiyle","meydana gelir.",
"Bu kristaller yere doğru düşerken,","atmosferin farklı sıcaklıktaki","katmanlarından geçer.",
"İşte tam bu noktada,","her şey değişebilir.",
"Eğer kar tanesi,","yere yaklaşırken","sıfır derecenin üzerindeki,","yeterince sıcak","bir hava tabakasına girerse,","erimeye başlar.",
"Böylece kar kristali","su damlasına dönüşür","ve yere yağmur olarak ulaşır.",
"Yani karın yere ulaşabilmesi için,","yalnızca bulutların","soğuk olması yetmez.",
"Yere kadar uzanan","hava katmanlarının","sıcaklığı da belirleyicidir."]
a=json.load(open(f'build/vo_{name}.json'))
c=a['characters'];s=a['character_start_times_seconds'];e=a['character_end_times_seconds']
txt=''.join(c);pos=0;out=[]
for p in PH:
    i=txt.find(p,pos);assert i>=0,p;j=i+len(p)-1;pos=j+1
    out.append([s[i]+OFF,e[j]+OFF,p.rstrip(',')])
for k in range(len(out)):
    nxt=out[k+1][0] if k+1<len(out) else out[k][1]+0.6
    out[k][1]=round(min(out[k][1]+0.35,nxt),2);out[k][0]=round(out[k][0],2)
open('build/subs.js','w').write('window.SUBS='+json.dumps(out,ensure_ascii=False)+';')
print(len(out),out[-1])
