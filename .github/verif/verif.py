import json, os, subprocess, urllib.request, hashlib, time, shutil
import concurrent.futures as cf
UA={'User-Agent':'Mozilla/5.0 (verification mon-coran)'}
os.makedirs('resultats',exist_ok=True); os.makedirs('/tmp/dl',exist_ok=True)
R=[]
def log(*a):
    s=' '.join(str(x) for x in a); print(s,flush=True); R.append(s)
def req(u,method='GET'):
    last=None
    for k in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(u,headers=UA,method=method),timeout=180)
        except Exception as e:
            last=e; time.sleep(4*(k+1))
    raise last
NB=json.load(open('/tmp/nb.json'))
reads=json.load(req('https://mp3quran.net/api/v3/ayat_timing/reads'))
json.dump(reads,open('resultats/reads.json','w'),ensure_ascii=False,indent=0)
LECT={}
for r in reads:
    if r.get('id') in (60,123) or str(r.get('id')) in ('60','123'):
        LECT[int(r['id'])]=r
log('LECTEURS',json.dumps(LECT,ensure_ascii=False))
h=req('https://mp3quran.net/api/v3/ayat_timing?surah=114&read=60')
log('API en-tetes',{k:v for k,v in h.headers.items() if k.lower() in('content-type','access-control-allow-origin','server')})
TIM={}
def tim(rid,s):
    d=json.load(req(f'https://mp3quran.net/api/v3/ayat_timing?surah={s}&read={rid}'))
    return rid,s,[[int(x['ayah']),int(x['start_time']),int(x['end_time'])] for x in d]
with cf.ThreadPoolExecutor(6) as ex:
    for rid,s,t in ex.map(lambda a:tim(*a),[(r,s) for r in LECT for s in range(1,115)]):
        TIM.setdefault(rid,{})[s]=t
json.dump(TIM,open('resultats/minutage.json','w'),separators=(',',':'))
def dl(rid,s):
    base=LECT[rid]['folder_url'].rstrip('/')
    u=f'{base}/{s:03d}.mp3'; p=f'/tmp/dl/{rid}/{s:03d}.mp3'; os.makedirs(os.path.dirname(p),exist_ok=True)
    r=req(u); hd={k.lower():v for k,v in r.headers.items()}
    with open(p,'wb') as f: shutil.copyfileobj(r,f,1<<20)
    head=open(p,'rb').read(4)
    typ=subprocess.run(['file','-b',p],capture_output=True,text=True).stdout.strip()
    dur=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration:format=bit_rate','-of','json',p],capture_output=True,text=True).stdout
    fm=json.loads(dur or '{}').get('format',{})
    sha=hashlib.sha256(open(p,'rb').read()).hexdigest()
    return rid,s,u,hd,os.path.getsize(p),head,typ,float(fm.get('duration',0)),fm.get('bit_rate'),sha
PB=[];RES={}
with cf.ThreadPoolExecutor(6) as ex:
    for rid,s,u,hd,size,head,typ,dur,br,sha in ex.map(lambda a:dl(*a),[(r,s) for r in LECT for s in range(1,115)]):
        t=TIM[rid][s]; ay=[x[0] for x in t]; fin=t[-1][2]/1000 if t else 0
        att=list(range(1,NB[s-1]+1)); sansb=[a for a in ay if a!=0]
        ok_mp3=(head[:3]==b'ID3' or (head[0]==0xFF and head[1]&0xE0==0xE0)) and 'audio' in typ.lower()
        ecart=round(dur-fin,2)
        RES.setdefault(rid,{})[s]={'url':u,'taille':size,'duree':round(dur,2),'debit':br,'sha256':sha,'type':typ[:60],'ct':hd.get('content-type'),'cors':hd.get('access-control-allow-origin'),'ranges':hd.get('accept-ranges'),'ecart_fin':ecart,'basmala':0 in ay,'versets_ok':sansb==att}
        if not ok_mp3 or sansb!=att or abs(ecart)>4 or any(t[k][1]<t[k-1][1] for k in range(1,len(t))):
            PB.append((rid,s,typ[:50],ok_mp3,len(sansb),len(att),ecart))
json.dump(RES,open('resultats/fichiers.json','w'),indent=0)
for rid in RES:
    tot=sum(v['taille'] for v in RES[rid].values()); d=sum(v['duree'] for v in RES[rid].values())
    log(f'LECTEUR {rid}: {len(RES[rid])} fichiers, {tot/1e6:.0f} Mo, {d/3600:.1f} h, debits {sorted(set(str(v["debit"]) for v in RES[rid].values()))}, types {sorted(set(v["ct"] or "" for v in RES[rid].values()))}, cors {sorted(set(str(v["cors"]) for v in RES[rid].values()))}, ranges {sorted(set(str(v["ranges"]) for v in RES[rid].values()))}')
    log(f'  basmala presente (ayah 0) : {sum(v["basmala"] for v in RES[rid].values())} sourates ; sans : {[s for s,v in RES[rid].items() if not v["basmala"]]}')
    log(f'  ecart duree fichier - fin du minutage (s) : min {min(v["ecart_fin"] for v in RES[rid].values())} max {max(v["ecart_fin"] for v in RES[rid].values())}')
log('PROBLEMES',len(PB),PB[:40])
open('resultats/rapport.txt','w').write('\n'.join(R)+'\n')
