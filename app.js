import {S,V,M,JZ,D} from './data.js';
const $=i=>document.getElementById(i), m=$('m'), q=$('q'), dq=$('dq'), rq=$('rq'), KEY='mon-coran';
// Installée = servie depuis son propre hébergement. Dans Claude, le son et le micro extérieurs sont bloqués.
const APP=/github\.io$|^localhost$|^127\./.test(location.hostname);
let C={size:40,auto:true,taj:true,vid:0,all:1,one:1,gap:0,voix:0,lu:[],hist:[],rt:true,eng:false,rv:6221};
try{Object.assign(C,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(C))}catch{}};

/* ---------- Repères ---------- */
const PV=[]; V.forEach(([p],i)=>{(PV[p]??=[i,i])[1]=i});
const suraOf=i=>{let a=0,b=113;while(a<b){const c=(a+b+1)>>1;S[c][2]<=i?a=c:b=c-1}return a};
const juzOf=i=>{let j=29;while(JZ[j]>i)j--;return j};
const ayaOf=i=>i-S[suraOf(i)][2]+1;
const ch=k=>String.fromCharCode(0xFC41+k);

/* ---------- Polices : une par page du mushaf, chargées à la demande ---------- */
const fonts={}, sheet=new CSSStyleSheet(); document.adoptedStyleSheets=[sheet];
// Dans Claude, les pages voyagent par paquets de 20
const packs={};async function pack(p){const k=(p-1)/20|0,a=await(packs[k]??=fetch(`pages/${k}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete packs[k];throw e}));return Uint8Array.from(atob(a[(p-1)%20]),c=>c.charCodeAt(0)).buffer}
function font(p){return fonts[p]??=(async()=>{
  for(const[n,b]of[['w',1],['r',2],['g',3]])sheet.insertRule(`@font-palette-values --${n}{font-family:p${p};base-palette:${b}}`);
  try{const f=new FontFace('p'+p,APP?`url(f/p${p}.woff2?v=2) format("woff2")`:await pack(p));await f.load();document.fonts.add(f)}catch(e){delete fonts[p];throw e}
})()}

/* ---------- Dessin ---------- */
function words(i){
  const[,a,n]=V[i],mk=M[i]||[],w=[];let lead='';
  for(let j=0;j<n-1;j++){if(mk.includes(j)){if(w.length)w[w.length-1]+=ch(a+j);else lead+=ch(a+j)}else{w.push(lead+ch(a+j));lead=''}}
  return w;
}
function verse(i){
  const[,a,n]=V[i],L=words(i).map((t,k)=>`<i data-w="${k+1}">${t}</i>`),last=L.pop();
  return `<span class="v" data-i="${i}" role="button" tabindex="0" aria-label="Sourate ${suraOf(i)+1}, verset ${ayaOf(i)}">${L.join('<wbr>')}<wbr><b class="k">${last}<em>${ch(a+n-1)}</em></b></span>`;
}
const head=s=>`<h2 aria-label="Sourate ${S[s][0]}"><span aria-hidden="true">${String(s+1).padStart(3,'0')}surah</span></h2>`+(s&&s!==8?`<div class="bsm" style="font-family:p1"><i>${ch(0)}</i><i>${ch(1)}</i><i>${ch(2)}</i><i>${ch(3)}</i></div>`:'');
const inPg=(p,h)=>`<span class="pg" style="font-family:p${p}">${h}</span>`;
function page(p,from=0,to=6235){
  let h='',run='';
  for(let i=Math.max(from,PV[p][0]);i<=Math.min(to,PV[p][1]);i++){const s=suraOf(i);if(S[s][2]===i){if(run)h+=inPg(p,run);run='';h+=head(s)}run+=i?verse(i)+'<wbr>':`<span class="fx">${verse(0)}</span>`}
  const e=document.createElement('span');e.className='bl';e.dataset.p=p;e.innerHTML=h+inPg(p,run)+`<div class="pf" aria-label="Page ${p}"><span>${String(p).replace(/\d/g,c=>'٠١٢٣٤٥٦٧٨٩'[c])}</span></div>`;return e;
}
const vEl=(i,r=q)=>r.querySelector(`.v[data-i="${i}"]`);

/* ---------- Plein écran : les barres s'effacent en descendant, reviennent en remontant ---------- */
const tb=$('tb'),ft=document.querySelector('footer');let py=0,acc=0,lastT=0,touch=false;
const mesure=()=>{for(const[e,v]of[[tb,'--tp'],[ft,'--bt']])document.documentElement.style.setProperty(v,e.offsetHeight+'px')};
const barRO=new ResizeObserver(mesure);barRO.observe(tb);barRO.observe(ft);mesure();
const bars=on=>{acc=0;document.body.classList.toggle('fs',!on);tb.inert=ft.inert=!on};
const still=()=>{py=m.scrollTop;acc=0}; // après un déplacement fait par l'app, pas par le doigt
const vr=()=>{const r=m.getBoundingClientRect(),f=document.body.classList.contains('fs'),top=r.top+(f?0:tb.offsetHeight),bottom=r.bottom-(f?0:ft.offsetHeight);return{left:r.left,width:r.width,top,bottom,height:bottom-top}};
for(const[t,v]of[['touchstart',true],['touchend',false],['touchcancel',false]])m.addEventListener(t,()=>{touch=v;lastT=Date.now()},{passive:true});
m.addEventListener('wheel',()=>{lastT=Date.now()},{passive:true});
m.addEventListener('scroll',()=>{const y=m.scrollTop,d=y-py;py=y;
  if(y<12)return bars(true);
  if(!touch&&Date.now()-lastT>2500||P||!d)return;
  acc=d*acc<0?d:acc+d;if(acc>30&&y>60)bars(false);else if(acc<-16)bars(true);
},{passive:true});

/* ---------- Lecture continue ---------- */
let cur=q,lo=0,hi=0,busy=false,gen=0;
function keep(fn){ // garde à l'écran le mot du milieu pendant un changement
  const r=m.getBoundingClientRect();let a=null;
  for(const y of[.5,.35,.65,.2,.8]){a=document.elementFromPoint(r.left+r.width/2,r.top+r.height*y)?.closest('.q i,.q em');if(a)break}
  const t=a?.getBoundingClientRect().top;fn();if(a?.isConnected)m.scrollTop+=a.getBoundingClientRect().top-t;still();
}
async function goTo(i,block=0){
  const g=++gen,p=V[i][0];
  try{await Promise.all([font(1),font(p)])}catch{return info("Cette page n'a pas pu se charger. Vérifie ta connexion.")}
  if(g!==gen)return;
  q.replaceChildren(page(p));lo=hi=p;bars(true);m.scrollTop=m.scrollLeft=0;still();
  await fill();
  if(g!==gen)return;
  const e=vEl(i),first=S[suraOf(i)][2]===i;
  let y=e.querySelector('i').getBoundingClientRect().top-vr().top+m.scrollTop;
  if(first){const h=e.closest('.bl'),hs=[...h.querySelectorAll('h2')].filter(x=>x.compareDocumentPosition(e)&4).pop();if(hs)y=hs.getBoundingClientRect().top-vr().top+m.scrollTop}
  m.scrollTop=y;still();C.vid=i;where(i);save();
}
async function fill(){
  if(busy)return;busy=true;const g=gen;
  try{
    while(hi<604&&m.scrollHeight-m.scrollTop-m.clientHeight<m.clientHeight*1.5){await font(hi+1);if(g!==gen)return;q.append(page(++hi))}
    if(lo>1&&m.scrollTop<m.clientHeight*.6){await font(lo-1);if(g!==gen)return;keep(()=>q.prepend(page(--lo)))}
    if(hi-lo>11)keep(()=>{const top=m.scrollTop<m.scrollHeight/2;while(hi-lo>8)top?(q.lastChild.remove(),hi--):(q.firstChild.remove(),lo++)});
  }catch{}finally{busy=false;if(g!==gen)fill()}
}
let st=0;
m.addEventListener('scroll',()=>{if(cur!==q||st)return;st=setTimeout(()=>{st=0;if(cur!==q)return;fill();
  const r=vr();for(const y of[.3,.45,.15,.6]){const v=document.elementFromPoint(r.left+r.width/2,r.top+r.height*y)?.closest('#q .v');if(v){C.vid=+v.dataset.i;where(C.vid);save();break}}},120)},{passive:true});
function where(i){const s=suraOf(i);$('sn').textContent=`${s+1}. ${S[s][0]}`;$('si').textContent=`Juz ${juzOf(i)+1}, page ${V[i][0]}`+(cur===rq&&ayaOf(i)>1?`, dès le verset ${ayaOf(i)}`:'');if(cur===q&&!run&&s!==ps)range(s)}

/* ---------- Zoom ---------- */
// Taille de base : celle qui donne les mêmes lignes que Qur'an Majeed, quelle que soit la largeur de l'écran
const base=()=>(m.clientWidth-(innerWidth>=700?48:16))*.0805;
const snap=t=>{C.auto=Math.abs(C.size/base()-1)<t;if(C.auto){const a=grab(m.clientWidth/2,m.clientHeight/2);zoom(base(),m.clientWidth/2,m.clientHeight/2,a)}};
function apply(){if(C.auto)C.size=base();for(const e of[q,dq,rq]){e.style.fontSize=C.size+'px';e.classList.toggle('big',C.size>m.clientWidth/5)}}
let anc=null;
function grab(x,y){const r=m.getBoundingClientRect();x+=r.left;y+=r.top;let w=document.elementFromPoint(x,y)?.closest('.q i,.q em');
  if(!w){let best=1e9;for(const e of cur.querySelectorAll('i')){const b=e.getBoundingClientRect();if(b.bottom<r.top||b.top>r.bottom)continue;const d=Math.hypot(Math.max(b.left-x,0,x-b.right),3*Math.max(b.top-y,0,y-b.bottom));if(d<best){best=d;w=e}}}
  if(!w)return null;const b=w.getBoundingClientRect();return{w,fx:(x-b.left)/b.width,fy:(y-b.top)/b.height}}
function zoom(size,x=m.clientWidth/2,y=m.clientHeight/2,a=grab(x,y)){
  C.size=Math.max(14,Math.min(3000,size));if(Math.abs(C.size-base())>.01)C.auto=false;apply();if(!a)return;
  const r=m.getBoundingClientRect(),c=a.w.getBoundingClientRect();m.scrollTop+=c.top+a.fy*c.height-y-r.top;m.scrollLeft+=c.left+a.fx*c.width-x-r.left;still();
}
$('zi').onclick=()=>{zoom(C.size*1.2);snap(.08);save()};$('zo').onclick=()=>{zoom(C.size/1.2);snap(.08);save();if(cur===q)fill()};
let P=null,raf=0,pinchEnd=0;const two=e=>{const[a,b]=e.touches,r=m.getBoundingClientRect();return{d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top}};
m.addEventListener('touchstart',e=>{if(e.touches.length===2){e.preventDefault();const t=two(e);P={...t,s:C.size,a:grab(t.x,t.y)}}},{passive:false});
m.addEventListener('touchmove',e=>{if(P&&e.touches.length===2){e.preventDefault();const t=two(e);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>P&&zoom(P.s*t.d/P.d,t.x,t.y,P.a))}},{passive:false});
m.addEventListener('touchend',e=>{if(P&&e.touches.length<2){P=null;pinchEnd=Date.now();snap(.04);save();if(cur===q)fill()}});
for(const g of['gesturestart','gesturechange'])document.addEventListener(g,e=>e.preventDefault(),{passive:false});
m.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();const r=m.getBoundingClientRect();zoom(C.size*Math.exp(-e.deltaY/150),e.clientX-r.left,e.clientY-r.top);save()}},{passive:false});
addEventListener('resize',()=>{apply();if(cur===q)fill()});

const tint=()=>{for(const e of[q,dq,rq])e.classList.toggle('t',C.taj);$('taj').setAttribute('aria-pressed',C.taj)};
$('taj').onclick=()=>{C.taj=!C.taj;tint();save()};

/* ---------- Menu défilant ---------- */
const W=[0,1,2,3].map(k=>$('w'+k));let pk=0,lock=0;
const opts=(e,a)=>{e.innerHTML=a.map(t=>`<div>${t}</div>`).join('')};
opts(W[1],S.map((s,k)=>`${k+1}. ${s[0]}`));opts(W[2],JZ.map((_,k)=>k+1));opts(W[3],Array.from({length:604},(_,k)=>k+1));
const idx=e=>Math.max(0,Math.min(e.children.length-1,Math.round(e.scrollTop/44)));
function setW(skip){lock=Date.now();const s=suraOf(pk);if(W[0].children.length!==S[s][1])opts(W[0],Array.from({length:S[s][1]},(_,k)=>k+1));
  [ayaOf(pk)-1,s,juzOf(pk),V[pk][0]-1].forEach((v,k)=>{if(k!==skip&&idx(W[k])!==v)W[k].scrollTop=v*44})}
W.forEach((e,k)=>{let t=0;const done=()=>{const n=idx(e),s=suraOf(pk);const now=[ayaOf(pk)-1,s,juzOf(pk),V[pk][0]-1][k];if(n===now)return;
    pk=k===0?S[s][2]+n:k===1?S[n][2]:k===2?JZ[n]:PV[n+1][0];setW(k)};
  e.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(done,110)},{passive:true});
  e.onclick=x=>{const n=[...e.children].indexOf(x.target);if(n>=0)e.scrollTo({top:n*44,behavior:'smooth'})};
  e.onkeydown=x=>{const d={ArrowDown:1,ArrowUp:-1}[x.key];if(d){x.preventDefault();e.scrollTop=(idx(e)+d)*44}}});
$('su').onclick=()=>{if(sess)return;pk=cur===rq?C.rv:C.vid;$('dg').showModal();setW()};
$('cl').onclick=()=>$('dg').close();$('dg').onclick=e=>{if(e.target===$('dg'))$('dg').close()};
$('go').onclick=()=>{$('dg').close();if(cur===rq){C.rv=pk;save();passage()}else{if(cur===dq)tab(0);stop();goTo(pk)}};

/* ---------- Écoute et répétition ---------- */
const VOIX=[['Abdullah Basfar','Abdullah_Basfar_192kbps','ar.abdullahbasfar'],['Mishary Al-Afasy','Alafasy_128kbps','ar.alafasy']];
const n3=n=>String(n).padStart(3,'0'), url=(i,v=C.voix)=>`https://everyayah.com/data/${VOIX[v][1]}/${n3(suraOf(i)+1)}${n3(ayaOf(i))}.mp3`;
const alt=(i,v=C.voix)=>`https://cdn.islamic.network/quran/audio/${v?128:64}/${VOIX[v][2]}/${i+1}.mp3`;
const au=new Audio();let run=null,timer=0,msg='',ps=-1,ra=1,rb=7,second=false;
function range(s){ps=s;ra=1;rb=S[s][1];fields();show()}
const mark=i=>{for(const r of[q,dq])r.querySelectorAll('.on').forEach(v=>v.classList.remove('on'));if(i>=0)vEl(i,cur)?.classList.add('on')};
const dayV=()=>D[day%D.length];
function stop(){clearTimeout(timer);au.pause();run=null;mark(-1);show()}
function start(a,b,all){clearTimeout(timer);msg='';run={a,b,all,n:a,i:1,j:1,on:true};step()}
async function step(){
  const i=run.n;if(cur===q&&!vEl(i))await goTo(i);if(!run)return;mark(i);
  const e=vEl(i,cur);if(e){const b=e.getBoundingClientRect(),r=vr();if(b.top<r.top||b.bottom>r.bottom){m.scrollTop+=b.top-r.top-12;still()}}
  if(!APP){msg="La voix marchera dans l'app installée";run.on=false;return show()}
  second=false;play(url(i));show();
}
const play=u=>{au.src=u;au.play().catch(e=>{if(e.name==='NotAllowedError'&&run){run.on=false;msg='Touche le bouton pour lancer le son';show()}})};
au.onerror=()=>{if(!run||!au.getAttribute('src'))return;if(!second){second=true;return play(alt(run.n))}run.on=false;msg="Le son n'a pas pu se charger. Il faut internet pour écouter.";show()};
au.onended=()=>{if(!run)return;if(run.i<C.one)run.i++;else{run.i=1;if(run.n<run.b)run.n++;else if(run.j<run.all){run.j++;run.n=run.a}else return stop()}
  timer=setTimeout(step,C.gap*(au.duration||0)*1000)};
function show(){
  const on=run?.on;$('ic').setAttribute('d',on?'M5 3h5v18H5zM14 3h5v18h-5z':'M6 2.5v19L21.5 12z');$('pl').setAttribute('aria-label',on?'Arrêter':'Écouter le passage');
  $('l1').textContent=run||cur===dq?`Verset ${ayaOf(run?run.n:dayV())}`:ra===rb?`Verset ${ra}`:`Versets ${ra} à ${rb}`;
  const p=[];if(on){if(C.one>1)p.push(`répétition ${run.i} sur ${C.one}`);if(run.all>1)p.push(`passage ${run.j} sur ${run.all}`)}else{if(C.one>1)p.push(`chaque verset ${C.one} fois`);if(C.all>1&&cur===q)p.push(`passage ${C.all} fois`)}
  $('l2').textContent=msg||p.join(', ')||VOIX[C.voix][0];
}
const info=t=>{msg=t;show()};
$('pl').onclick=()=>run?.on?stop():cur===dq?start(dayV(),dayV(),1):start(S[ps][2]+ra-1,S[ps][2]+rb-1,C.all);
const tap=v=>{if(Date.now()-pinchEnd>350){const i=+v.dataset.i,s=suraOf(i);if(cur===q&&s!==ps)range(s);start(i,i,1)}};
q.onclick=dq.onclick=e=>{const v=e.target.closest('.v');if(v)tap(v)};
q.onkeydown=dq.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.v')){e.preventDefault();tap(e.target)}};
$('rec').innerHTML=VOIX.map((v,k)=>`<button class="tg" id="vx${k}">${v[0]}</button>`).join('');
VOIX.forEach((_,k)=>$('vx'+k).onclick=()=>{C.voix=k;stop();fields();save()});
const F=[['a','Du verset',()=>1,()=>rb,1],['b','Au verset',()=>ra,()=>S[ps][1],1],['one','Répéter chaque verset',()=>1,()=>50,1,'×'],['all','Répéter le passage',()=>1,()=>50,1,'×'],['gap','Pause après',()=>0,()=>3,.5,'×']];
const get=k=>k==='a'?ra:k==='b'?rb:C[k],put=(k,v)=>k==='a'?ra=v:k==='b'?rb=v:C[k]=v;
$('stp').innerHTML=F.map(([k,l])=>`<div id="f-${k}"><label id="lb-${k}">${l}</label><button id="${k}-" aria-label="${l} : moins">−</button><output id="o-${k}" aria-labelledby="lb-${k}"></output><button id="${k}+" aria-label="${l} : plus">+</button></div>`).join('');
function fields(){if(ps<0)return;for(const[k,,lo_,hi_,,u]of F){const v=get(k);$('o-'+k).textContent=k==='gap'&&!v?'non':(v+'').replace('.',',')+(u||'');$(k+'-').disabled=v<=lo_();$(k+'+').disabled=v>=hi_()}VOIX.forEach((_,k)=>$('vx'+k).setAttribute('aria-pressed',k===C.voix))}
for(const[k,,lo_,hi_,sp]of F)for(const d of[-1,1]){const b=$(k+(d<0?'-':'+'));let h=0,n=0;
  const go=()=>{put(k,Math.max(lo_(),Math.min(hi_(),get(k)+d*sp)));if((k==='a'||k==='b')&&run)stop();fields();show()};
  const end=()=>{clearTimeout(h);h=0;save()},rep=()=>{go();n++;h=setTimeout(rep,n<8?140:35)}; // appui long = défilement rapide
  b.onpointerdown=()=>{n=0;h=setTimeout(rep,400)};b.onpointerup=b.onpointerleave=b.onpointercancel=end;b.onclick=()=>{if(!n)go();n=0;save()}}
$('rep').onclick=()=>{const o=$('set').hidden;$('set').hidden=!o;$('rep').setAttribute('aria-expanded',o)};

/* ---------- Verset du jour ---------- */
const T0=Date.UTC(2026,11,18),today=()=>{const d=new Date();return Math.max(0,Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-T0)/864e5))};let day=today();
async function drawDay(){
  const i=D[day%D.length],p=V[i][0],s=suraOf(i),k=day-today(),dt=new Date(T0+day*864e5),g=day;
  $('dl').textContent=k===0?"Aujourd'hui":k===-1?'Hier':k===1?'Demain':dt.toLocaleDateString('fr-FR',{timeZone:'UTC',day:'numeric',month:'long'});
  $('ds').textContent=`${S[s][0]}, verset ${ayaOf(i)}`+(C.lu.length?` · ${C.lu.length} lu${C.lu.length>1?'s':''}`:'');
  $('dp').disabled=day===0;$('lu').setAttribute('aria-pressed',C.lu.includes(day));where(i);
  try{await font(p)}catch{$('ds').textContent="Le verset n'a pas pu se charger. Vérifie ta connexion.";return}
  if(g!==day)return;dq.innerHTML=head(s).replace(/<div.*<\/div>/,'')+inPg(p,verse(i));m.scrollTop=0;still();
}
$('dp').onclick=()=>{day--;msg='';stop();drawDay()};$('dn').onclick=()=>{day++;msg='';stop();drawDay()};
$('lu').onclick=()=>{C.lu=C.lu.includes(day)?C.lu.filter(x=>x!==day):[...C.lu,day];save();drawDay()};

/* ---------- Récitation ---------- */
const ERR={wrong_word:'Mot incorrect',omitted_word:'Mot oublié',added_word:'Mot en trop',skipped_passage:'Passage sauté',short_vowel:'Voyelle courte à revoir',long_vowel:'Voyelle longue à revoir',vowel_length:'Longueur de la voyelle',missing_shadda:'Shadda manquante',madd_natural:'Madd',tafkheem:'Tafkhim, lettre lourde ou légère',ghunna:'Ghunnah',qalqalah:'Qalqalah',consonant_h_ha:'ه et ح confondus',consonant_ain_hamza:'ع et ء confondus',consonant_sad_sin:'ص et س confondus',consonant_dad_dal:'ض et د confondus',consonant_ta_ta:'ط et ت confondus',consonant_qaf_kaf:'ق et ك confondus',consonant_dhal_zay:'ذ et ز confondus',consonant_tha_sin:'ث et س confondus',consonant_zha_dhal:'ظ et ذ confondus',consonant_kha_ha:'خ et ح confondus',consonant_shin_sin:'ش et س confondus'};
const MEM=['wrong_word','omitted_word','added_word','skipped_passage'];
let sess=null,mic=null,til=null,mod=null,rend=0,rlast=0,errs=new Map(),done=0,demo=0,rg=0;
const vid=w=>S[w.surah-1][2]+w.ayah-1,wEl=w=>vEl(vid(w),rq)?.querySelector(`i[data-w="${w.word}"]`);
async function passage(){ // sourate vide à partir du verset choisi
  const g=++rg,s=suraOf(C.rv);rend=S[s][2]+S[s][1]-1;errs.clear();done=0;curW=null;log();where(C.rv);
  const p=V[C.rv][0];try{await Promise.all([font(1),font(p)])}catch{$('r2').textContent="La page n'a pas pu se charger.";return}
  if(g!==rg)return;rq.replaceChildren(page(p,C.rv,rend));rlast=p;bars(true);m.scrollTop=0;still();more(p+1);say();
}
async function more(to){to=Math.min(to,V[rend][0]);const g=rg;while(rlast<to){const p=rlast+1;try{await font(p)}catch{return}if(g!==rg||rlast>=p)return;rq.append(page(p,C.rv,rend));rlast=p}}
function beep(){try{const c=beep.c??=new AudioContext();c.resume();[[520,0],[390,.13]].forEach(([f,t])=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(0,c.currentTime+t);g.gain.linearRampToValueAtTime(.35,c.currentTime+t+.015);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.16);o.connect(g).connect(c.destination);o.start(c.currentTime+t);o.stop(c.currentTime+t+.18)})}catch{}}
const cmp=(a,b)=>a.surah-b.surah||a.ayah-b.ayah||a.word-b.word;
let curW=null;
function reveal(a,b){ // dévoile les mots reconnus
  for(const v of rq.querySelectorAll('.v')){const i=+v.dataset.i;if(i<vid(a)||i>vid(b))continue;
    for(const e of v.querySelectorAll('i')){const w={surah:a.surah,ayah:ayaOf(i),word:+e.dataset.w};if(cmp(w,a)>=0&&cmp(w,b)<=0&&!e.classList.contains('ok')){e.classList.remove('aid');e.classList.add('sh','ok');done++}}}
}
function follow(x){if(!x)return;curW?.classList.remove('cu');curW=x;x.classList.add('cu');
  const b=x.getBoundingClientRect(),r=vr();if(b.bottom>r.bottom-r.height*.2||b.top<r.top){m.scrollTop+=b.top-r.top-r.height*.3;still()}}
async function hint(all){ // montre le mot (ou le verset) suivant
  const L=[...rq.querySelectorAll('.v i')];let k=L.findLastIndex(e=>e.classList.contains('sh'))+1;if(k>=L.length)return;
  const v=L[k].closest('.v');do{L[k].classList.add('sh','aid');k++}while(all&&L[k]?.closest('.v')===v);
  follow(L[k-1]);await more(V[+v.dataset.i][0]+1);
}
function onEvent(e){
  if(e.type==='position'){
    for(const w of e.withdrawn||[]){const x=wEl(w);if(x&&!x.classList.contains('bad'))x.classList.remove('sh','ok')}
    const o=e.state==='locked'&&e.observed[0];if(!o||vid(o.word)<C.rv||vid(o.word)>rend)return;
    reveal(vid(o.span.start)<C.rv?{surah:o.word.surah,ayah:ayaOf(C.rv),word:1}:o.span.start,o.word);more(V[vid(o.word)][0]+1);
    follow(wEl(o.word));
    say();
  }else if(e.type==='checker'){
    const x=wEl(e.location),mem=MEM.includes(e.errorClass),cls=mem?'bad':'pro';
    if(e.state==='confirmed'||e.due){if(!errs.has(e.id)){beep();errs.set(e.id,e);x?.classList.add('sh',cls)}else errs.set(e.id,e)}
    else if((e.state==='resolved'||e.state==='uncertain')&&errs.delete(e.id)&&![...errs.values()].some(o=>!cmp(o.location,e.location)))x?.classList.remove(cls);
    log();say();
  }
}
const why=e=>e.madd?`Madd ${e.madd.direction==='short'?'trop court':'trop long'} : environ ${Math.round(e.madd.held)} temps tenus, ${e.madd.expected.min===e.madd.expected.max?e.madd.expected.min:e.madd.expected.min+' à '+e.madd.expected.max} attendus`:ERR[e.errorClass]||'À revoir';
const item=(i,w,c,d,sub)=>`<li class="${MEM.includes(c)?'mem':'pro'}"><span class="w" style="font-family:p${V[i][0]}">${words(i)[w-1]||''}</span><span>${d}<br><small>${sub}</small></span><button data-i="${i}">Revoir</button></li>`;
async function log(){ // les plus récentes en haut
  const L=[...errs.values()].reverse();$('eb').textContent=L.length?`Erreurs ${L.length}`:'Erreurs';
  if($('er').hidden)return;
  await Promise.allSettled([...new Set([...L.map(e=>V[vid(e.location)][0]),...C.hist.map(x=>V[x[0]][0])])].map(font));if($('er').hidden)return;
  $('log').innerHTML=L.map(e=>item(vid(e.location),e.location.word,e.errorClass,why(e),`Verset ${e.location.ayah}`)).join('')||'<li><small>Aucune erreur pour le moment</small></li>';
  const H=[...C.hist].reverse();$('ph').hidden=!H.length;$('past').innerHTML=H.map(([i,w,c,d,t])=>item(i,w,c,d,`${S[suraOf(i)][0]}, verset ${ayaOf(i)}, le ${new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}`)).join('');
}
$('eb').onclick=()=>{const o=$('er').hidden;$('er').hidden=!o;$('eb').setAttribute('aria-expanded',o);log()};
$('er').onclick=e=>{const b=e.target.closest('[data-i]');if(!b||sess||wait)return;C.rv=+b.dataset.i;save();$('eb').click();passage()};
$('ef').onclick=()=>{C.hist=[];save();log()};
function say(t,d){
  $('mic').classList.toggle('rec',!!sess||!!demo);$('mic').setAttribute('aria-label',sess||demo?'Arrêter':'Réciter');
  const n=errs.size,e=n?`${n} erreur${n>1?'s':''}`:'aucune erreur';
  $('r1').textContent=(t||(demo?'Exemple, pas ta récitation':sess?"Je t'écoute":done?'Terminé':APP?'Touche le micro et récite':'Voir un exemple'))+' ';
  $('r2').textContent=d||(sess||demo||done?`${done} mots, ${e}`:APP?'':"Ta vraie récitation marchera dans l'app installée");
}
const need=()=>mod??=import('./tilawa.js').catch(e=>{mod=null;throw e});
let lp=null; // le moteur se charge une fois, puis il est gardé sur l'appareil
const engine=()=>lp??=(async()=>{
  const{createTilawa}=await need();$('pb').hidden=false;
  til=await createTilawa({telemetry:false,tier:'auto',onProgress:p=>{const f=p.fraction??0;$('pb').firstElementChild.style.width=f*100+'%';if(cur===rq&&!sess)say(wait?'Ça démarre tout seul dans un instant':'Je prépare l\'écoute',`${Math.round(f*100)} %`)}});
  C.eng=true;save();
})().catch(e=>{lp=null;throw e}).finally(()=>{$('pb').hidden=true});
let wait=false,M0=null,lockS=null;
async function stopRec(){
  if(!sess||wait)return;wait=true;const s=sess;say("Je termine l'analyse",'Un instant');try{await mic?.stop()}catch{}s.dispose?.();sess=mic=null;wait=false;lockS?.release?.().catch(()=>{});lockS=null;curW?.classList.remove('cu');
  if(errs.size){C.hist=[...C.hist,...[...errs.values()].map(e=>[vid(e.location),e.location.word,e.errorClass,why(e),Date.now()])].slice(-100);save()}
  log();say();
}
$('mic').onclick=async()=>{
  if(wait)return;if(demo)return endDemo();if(sess)return stopRec();if(!APP)return runDemo();
  wait=true;let pre=null; // iPad : le micro et le son doivent s'ouvrir dans le geste même
  try{(beep.c??=new AudioContext()).resume()}catch{}
  try{pre=M0?.prepareMicrophone()}catch{}
  try{if(!til){say('Ça démarre tout seul dans un instant');await engine()}}catch(e){console.error(e);pre?.release();wait=false;return say("L'écoute n'a pas pu se charger",'Vérifie ta connexion et réessaie')}
  if(cur!==rq){pre?.release();wait=false;return}
  await begin(pre);wait=false;
};
async function begin(pre){
  try{
    if(done||errs.size)await passage();const s=suraOf(C.rv);
    sess=til.startMemorization({surah:s+1,fromAyah:ayaOf(C.rv),toAyah:S[s][1]},{confirm:{after:'next-word'},pronunciation:C.rt});
    sess.subscribe(onEvent);mic=await til.listen(sess,pre?{prepared:pre}:{});say();
    navigator.wakeLock?.request('screen').then(l=>lockS=l).catch(()=>{});
  }catch(e){pre?.release();sess?.dispose?.();sess=mic=null;console.error(e);
    say(e.reason==='denied'?'Le micro est refusé':"Le micro ne s'est pas ouvert",e.reason==='denied'?'Autorise-le dans Réglages, puis réessaie':'Touche le micro encore une fois')}
}
async function runDemo(){
  C.rv=S[111][2];await passage();demo=1;say();const w=(ayah,word)=>({surah:112,ayah,word}),go=(a,b)=>onEvent({type:'position',state:'locked',observed:[{word:w(a,b),span:{start:w(1,1),end:w(a,b)}}]});
  const er=(id,c,a,b,x)=>onEvent({type:'checker',id,state:'confirmed',errorClass:c,location:w(a,b),...x});
  const steps=[()=>go(1,1),()=>go(1,2),()=>go(1,3),()=>{er('a','wrong_word',1,4);go(1,4)},()=>go(2,1),()=>{go(2,2);er('b','qalqalah',2,2)},()=>go(3,1),()=>go(3,2),()=>go(3,3),()=>go(3,4),()=>go(4,1),()=>go(4,2),()=>go(4,3),()=>go(4,4),()=>go(4,5),()=>endDemo()];
  steps.forEach((f,k)=>setTimeout(()=>{if(demo)f()},600*(k+1)));
}
function endDemo(){demo=0;say('Exemple terminé')}
$('rt').onclick=()=>{C.rt=!C.rt;save();$('rt').setAttribute('aria-checked',C.rt)};
const hid=v=>{$('eye').setAttribute('aria-pressed',v);$('eye').setAttribute('aria-label',v?'Montrer les mots':'Cacher les mots');rq.classList.toggle('hid',v)};
$('eye').onclick=()=>hid($('eye').getAttribute('aria-pressed')!=='true');
$('nw').onclick=()=>hint(false);$('nv').onclick=()=>hint(true);
rq.onclick=e=>{if(e.target.closest('i.bad,i.pro')&&$('er').hidden)$('eb').click()};

/* ---------- Onglets ---------- */
let keepTop=0;
async function tab(k){
  if([q,dq,rq][k]===cur)return;if(demo)endDemo();if(sess)await stopRec(); if(cur===q)keepTop=m.scrollTop; stop();
  cur=[q,dq,rq][k];[q,dq,rq].forEach(e=>e.hidden=e!==cur);$('d1').hidden=k===2;$('d2').hidden=k!==1;$('d3').hidden=k!==2;for(const f of['a','b','all'])$('f-'+f).hidden=k===1;msg='';show();
  $('set').hidden=true;$('rep').setAttribute('aria-expanded',false);['t1','t2','t3'].forEach((e,j)=>$(e).setAttribute('aria-pressed',j===k));
  if(k===0){where(C.vid);q.firstChild?(m.scrollTop=keepTop,still()):goTo(C.vid)}bars(true);
  if(k===1){day=today();drawDay()}
  if(k===2){hid($('eye').getAttribute('aria-pressed')==='true');$('rt').setAttribute('aria-checked',C.rt);rq.firstChild?(where(C.rv),log(),say()):passage();
    if(APP)need().then(x=>{M0=x;if(C.eng&&!til)engine().then(()=>{if(!sess&&!wait)say()},()=>{if(!wait)say()})}).catch(()=>{})}
}
['t1','t2','t3'].forEach((e,k)=>$(e).onclick=()=>tab(k));

/* ---------- Hors connexion ---------- */
async function offline(){
  if(!APP||!('serviceWorker'in navigator))return;
  await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;navigator.storage?.persist?.();
  const c=await caches.open('coran-pages-2'),have=new Set((await c.keys()).map(r=>r.url)),todo=[];
  for(let p=1;p<=604;p++){const u=new URL(`f/p${p}.woff2?v=2`,location).href;if(!have.has(u))todo.push(u)}
  if(!todo.length){caches.delete('coran-pages-1');return}let n=604-todo.length,bad=0;const o=$('off');o.hidden=false;
  const work=async()=>{while(todo.length&&bad<5){const u=todo.pop();try{const r=await fetch(u);if(!r.ok)throw 0;await c.put(u,r);n++}catch{bad++}o.textContent=`Enregistrement du Coran sur l'appareil : page ${n} sur 604`}};
  await Promise.all([work(),work(),work(),work()]);
  if(n===604)caches.delete('coran-pages-1');
  o.textContent=n===604?'Tout le Coran est enregistré, tu peux lire sans connexion.':"Enregistrement interrompu, il reprendra à la prochaine ouverture avec internet.";setTimeout(()=>o.hidden=true,6000);
}
apply();tint();goTo(C.vid).then(()=>offline().catch(()=>{}));
