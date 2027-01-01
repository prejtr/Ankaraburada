# Seslendirme satırlarını zamana dizer, kelime zamanlarından altyazı parçaları üretir -> build/timeline.json/js
import json,re
L=json.load(open('metin.json'))
GAP={'hook':0.5,'sabah':0.45,'tas':0.4,'bas':1.3,'sonra':0.7,'empati':0.6,'yere':0.6}
t=1.5; out=[]
def words(al):
    ch,st,en=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']
    W=[];cur=None
    for c,s,e in zip(ch,st,en):
        if c.isspace():
            if cur: W.append(cur);cur=None
        else:
            if not cur: cur=[s,e]
            cur[1]=e
    if cur: W.append(cur)
    return W
for l in L:
    al=json.load(open(f'build/take_{l["id"]}_{l["al"]}.json'))
    W=words(al); E=l['ekran'].split()
    assert len(W)==len(E),(l['id'],len(W),len(E))
    dur=al['character_end_times_seconds'][-1]
    # altyazı parçaları: ≤4 kelime / ≤26 karakter, noktalama sonrası kır
    chunks=[];cur=[]
    for i,w in enumerate(E):
        cur.append(i)
        txt=' '.join(E[j] for j in cur)
        nxt=len(txt)+1+len(E[i+1]) if i+1<len(E) else 0
        if re.search(r'[.!?…]$',w) or (w.endswith(',') and len(cur)>=2) or nxt>29 or i==len(E)-1:
            chunks.append(cur);cur=[]
    if cur: chunks.append(cur)
    # tek kelimelik yetim parçaları öncekine kat (kısaysa)
    k=1
    while k<len(chunks):
        if len(chunks[k])==1 and not re.search(r'[.!?]$',E[chunks[k-1][-1]]) and len(' '.join(E[j] for j in chunks[k-1]+chunks[k]))<=34:
            chunks[k-1]+=chunks.pop(k)
        else: k+=1
    subs=[dict(text=' '.join(E[j] for j in c),s=round(t+W[c[0]][0],3),e=round(t+W[c[-1]][1],3)) for c in chunks]
    for a,b in zip(subs,subs[1:]): a['e']=b['s']
    wt=[dict(w=E[i],s=round(t+W[i][0],3)) for i in range(len(E))]
    out.append(dict(id=l['id'],start=round(t,3),end=round(t+dur,3),subs=subs,words=wt))
    t+=dur+GAP.get(l['id'],0.36)
total=round(out[-1]['end']+1.6,2)
# sahne sınırları: her sahne satırının başından biraz önce başlar
for i,o in enumerate(out):
    o['sceneStart']=0 if i==0 else round(out[i-1]['end']+ (o['start']-out[i-1]['end'])*0.5,3)
for i,o in enumerate(out): o['sceneEnd']=out[i+1]['sceneStart'] if i+1<len(out) else total
T=dict(total=total,lines=out)
json.dump(T,open('build/timeline.json','w'),ensure_ascii=False,indent=1)
open('build/timeline.js','w').write('window.TL='+json.dumps(T,ensure_ascii=False)+';')
print('total',total);[print(o['id'],o['sceneStart'],o['start'],o['end'],[s['text'] for s in o['subs']]) for o in out]
