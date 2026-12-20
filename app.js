import {S,V,M,JZ,D} from './data.js';
const $=i=>document.getElementById(i), m=$('m'), q=$('q'), dq=$('dq'), sv=$('sv'), KEY='mon-coran';
// Installée = servie depuis son propre hébergement. Dans Claude, le son et le micro extérieurs sont bloqués.
const APP=/github\.io$|^localhost$|^127\./.test(location.hostname);
let C={size:40,auto:true,taj:true,vid:0,all:1,one:1,gap:0,voix:0,lu:[],fav:[],last:-1,tf:{},sj:30,sfil:0,vit:1};
try{Object.assign(C,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
for(const k of['hist','rt','eng','rv'])delete C[k]; // restes de l'ancienne partie Récitation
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
  return `<span class="v${isFav(i)?' fav':''}" data-i="${i}" role="button" tabindex="0" aria-label="Sourate ${suraOf(i)+1}, verset ${ayaOf(i)}">${L.join('<wbr>')}<wbr><b class="k">${last}<em>${ch(a+n-1)}</em></b></span>`;
}
const head=s=>`<h2 aria-label="Sourate ${S[s][0]}"><span aria-hidden="true">${String(s+1).padStart(3,'0')}surah</span></h2>`+(s&&s!==8?`<div class="bsm" data-s="${s}" role="button" aria-label="Basmala, puis la sourate ${S[s][0]}" style="font-family:p1"><i>${ch(0)}</i><i>${ch(1)}</i><i>${ch(2)}</i><i>${ch(3)}</i></div>`:'');
const inPg=(p,h)=>`<span class="pg" style="font-family:p${p}">${h}</span>`;
function page(p,from=0,to=6235){
  let h='',run='';
  for(let i=Math.max(from,PV[p][0]);i<=Math.min(to,PV[p][1]);i++){const s=suraOf(i);if(S[s][2]===i){if(run)h+=inPg(p,run);run='';h+=head(s)}run+=i?verse(i)+'<wbr>':`<span class="fx">${verse(0)}</span>`}
  const e=document.createElement('span');e.className='bl';e.dataset.p=p;e.innerHTML=h+inPg(p,run)+`<div class="pf" aria-label="Page ${p}"><span>${String(p).replace(/\d/g,c=>'٠١٢٣٤٥٦٧٨٩'[c])}</span></div>`;return e;
}
const PLAY='<svg viewBox="0 0 24 24"><path class="p1" d="M7 4v16l13-8z"/><path class="p2" d="M6 6h12v12H6z"/></svg>',STAR='<svg viewBox="0 0 24 24"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
const vEl=(i,r=q)=>r.querySelector(`.v[data-i="${i}"]`);

/* ---------- Plein écran : les barres s'effacent en descendant, reviennent en remontant ---------- */
const tb=$('tb'),ft=document.querySelector('footer');let py=0,acc=0,lastT=0,touch=false;
const haut=()=>tb.offsetTop+tb.offsetHeight,bas=()=>getComputedStyle(ft).display==='none'?0:innerHeight-ft.offsetTop;
const mesure=()=>{const r=document.documentElement.style;r.setProperty('--tp',haut()+10+'px');r.setProperty('--bt',(bas()?bas()+10:16)+'px')};
const barRO=new ResizeObserver(mesure);barRO.observe(tb);barRO.observe(ft);mesure();
const bars=on=>{acc=0;document.body.classList.toggle('fs',!on);tb.inert=ft.inert=!on};
const still=()=>{py=m.scrollTop;acc=0}; // après un déplacement fait par l'app, pas par le doigt
const vr=()=>{const r=m.getBoundingClientRect(),f=document.body.classList.contains('fs'),top=r.top+(f?0:haut()),bottom=r.bottom-(f?0:bas());return{left:r.left,width:r.width,top,bottom,height:bottom-top}};
for(const[t,v]of[['touchstart',true],['touchend',false],['touchcancel',false]])m.addEventListener(t,()=>{touch=v;lastT=Date.now()},{passive:true});
m.addEventListener('wheel',()=>{lastT=Date.now()},{passive:true});
m.addEventListener('scroll',()=>{const y=m.scrollTop,d=y-py;py=y;if(cur===sv)return;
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
  m.scrollTop=y;still();C.vid=i;if(cur===q)where(i);save();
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
function where(i){const s=suraOf(i);$('sn').textContent=`${s+1}. ${S[s][0]}`;$('si').textContent=`Juz ${juzOf(i)+1}, page ${V[i][0]}`;if(cur===q&&!run&&s!==ps)range(s)}

/* ---------- Zoom ---------- */
// Taille de base : celle qui donne les mêmes lignes que Qur'an Majeed, quelle que soit la largeur de l'écran
const base=()=>(m.clientWidth-(innerWidth>=700?48:16))*.0805;
const snap=t=>{C.auto=Math.abs(C.size/base()-1)<t;if(C.auto){const a=grab(m.clientWidth/2,m.clientHeight/2);zoom(base(),m.clientWidth/2,m.clientHeight/2,a)}};
function apply(){if(C.auto)C.size=base();for(const e of[q,dq]){e.style.fontSize=C.size+'px';e.classList.toggle('big',C.size>m.clientWidth/5)}}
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
// deux touches rapides sur une barre ne doivent jamais agrandir la page
let tEnd=0;for(const z of[tb,ft,...document.querySelectorAll('dialog')])z.addEventListener('touchend',e=>{const t=Date.now();if(t-tEnd<350&&!e.target.closest('button,a,input,[role=switch],.wl'))e.preventDefault();tEnd=t},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
m.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();const r=m.getBoundingClientRect();zoom(C.size*Math.exp(-e.deltaY/150),e.clientX-r.left,e.clientY-r.top);save()}},{passive:false});
addEventListener('resize',()=>{mesure();apply();if(cur===q)fill()});

const tint=()=>{for(const e of[q,dq])e.classList.toggle('t',C.taj);$('taj').setAttribute('aria-pressed',C.taj)};
$('taj').onclick=()=>{C.taj=!C.taj;tint();save()};

/* ---------- Menu défilant ---------- */
const W=[0,1,2,3].map(k=>$('w'+k));let pk=0,lock=0;
const opts=(e,a)=>{e.innerHTML=a.map(t=>`<div>${t}</div>`).join('')};
opts(W[1],S.map((s,k)=>`${k+1}. ${s[0]}`));opts(W[2],JZ.map((_,k)=>k+1));opts(W[3],Array.from({length:604},(_,k)=>k+1));
const idx=e=>Math.max(0,Math.min(e.children.length-1,Math.round(e.scrollTop/44)));
function setW(skip){lock=Date.now();const s=suraOf(pk);if(W[0].children.length!==S[s][1])opts(W[0],Array.from({length:S[s][1]},(_,k)=>k+1));
  if(document.activeElement!==$('ts'))$('ts').value=s+1;if(document.activeElement!==$('tv'))$('tv').value=ayaOf(pk);$('tv').max=S[s][1];$('tvm').textContent=`sur ${S[s][1]}`;
  [ayaOf(pk)-1,s,juzOf(pk),V[pk][0]-1].forEach((v,k)=>{if(k!==skip&&idx(W[k])!==v)W[k].scrollTop=v*44})}
W.forEach((e,k)=>{let t=0;const done=()=>{const n=idx(e),s=suraOf(pk);const now=[ayaOf(pk)-1,s,juzOf(pk),V[pk][0]-1][k];if(n===now)return;
    pk=k===0?S[s][2]+n:k===1?S[n][2]:k===2?JZ[n]:PV[n+1][0];setW(k)};
  e.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(done,110)},{passive:true});
  e.onclick=x=>{const n=[...e.children].indexOf(x.target);if(n>=0)e.scrollTo({top:n*44,behavior:'smooth'})};
  e.onkeydown=x=>{const d={ArrowDown:1,ArrowUp:-1}[x.key];if(d){x.preventDefault();e.scrollTop=(idx(e)+d)*44}}});
$('su').onclick=()=>{pk=C.vid;$('dg').showModal();setW()};
$('cl').onclick=()=>$('dg').close();$('dg').onclick=e=>{if(e.target===$('dg'))$('dg').close()};
$('go').onclick=async()=>{$('dg').close();if(cur!==q)await tab(0);sel=null;stop();await goTo(pk);choisir(pk,false)};
// on peut aussi taper les numéros : sourate, puis verset
$('ts').oninput=()=>{const n=+$('ts').value;if(n>=1&&n<=114){pk=S[n-1][2];setW()}};
$('tv').oninput=()=>{const s=suraOf(pk),n=+$('tv').value;if(n>=1&&n<=S[s][1]){pk=S[s][2]+n-1;setW()}};
for(const x of['ts','tv'])$(x).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$(x).blur();$('go').click()}};
for(const x of['ts','tv'])$(x).onfocus=()=>$(x).select();

/* ---------- Écoute et répétition ---------- */
const VOIX=[['Abdullah Basfar','Abdullah_Basfar_192kbps','ar.abdullahbasfar'],['Mishary Al-Afasy','Alafasy_128kbps','ar.alafasy']];
const n3=n=>String(n).padStart(3,'0'), url=(i,v=C.voix)=>`https://everyayah.com/data/${VOIX[v][1]}/${n3(suraOf(i)+1)}${n3(ayaOf(i))}.mp3`;
const alt=(i,v=C.voix)=>`https://cdn.islamic.network/quran/audio/${v?128:64}/${VOIX[v][2]}/${i+1}.mp3`;
const au=new Audio();au.preload='auto';let run=null,timer=0,msg='',ps=-1,ra=1,rb=7;
function range(s){ps=s;ra=1;rb=S[s][1];fields();show()}
const mark=i=>{for(const r of[q,dq])r.querySelectorAll('.on').forEach(v=>v.classList.remove('on'));if(i>=0)vEl(i,cur)?.classList.add('on')};
const dayV=()=>D[day%D.length];
const AS=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}}; // iPad : dit au système si on écoute ou si on enregistre
const SIL=URL.createObjectURL(new Blob([(()=>{const b=new DataView(new ArrayBuffer(844)),t=(o,x)=>[...x].forEach((c,k)=>b.setUint8(o+k,c.charCodeAt(0)));t(0,'RIFF');b.setUint32(4,836,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,16000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);t(36,'data');b.setUint32(40,800,true);return b.buffer})()],{type:'audio/wav'}));
let ouvert=false;const unlock=()=>{AS('playback');if(ouvert)return;au.src=SIL;au.play().then(()=>{ouvert=true},e=>{ouvert=e.name!=='NotAllowedError'})}; // le son doit être débloqué pendant le toucher
// Chaque verset écouté est gardé sur l'appareil : il repart tout de suite, même sans internet
const sons=new Map(),bloque=new Map(),demandes=new Map();
function son(i,v=C.voix){const k=v+'/'+i;if(sons.has(k))return Promise.resolve(sons.get(k));
  if(!demandes.has(k))demandes.set(k,charge(i,v).then(u=>{if(u){sons.set(k,u);if(sons.size>60){const[o,w]=sons.entries().next().value;sons.delete(o);if(w!==au.src)URL.revokeObjectURL(w)}}return u}).finally(()=>demandes.delete(k)));return demandes.get(k)}
const bords=new Map();let OAC=null; // clé → secondes de silence à sauter au début et à la fin
async function silences(k,b){try{if(bords.has(k)||b.size>2500000)return;const buf=await b.arrayBuffer();
  OAC??=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,22050,22050);
  const x=await new Promise((ok,ko)=>{const p=OAC.decodeAudioData(buf,ok,ko);p?.then?.(ok,ko)});
  const d=x.getChannelData(0),sr=x.sampleRate,w=Math.round(sr*.02),n=Math.floor(d.length/w),R=new Float32Array(n);let pk=0;
  for(let j=0;j<n;j++){let s=0;for(let q=j*w;q<(j+1)*w;q++)s+=d[q]*d[q];R[j]=Math.sqrt(s/w);if(R[j]>pk)pk=R[j]}
  const th=Math.max(pk*.02,.001);let a0=0,a1=n-1;while(a0<n&&R[a0]<th)a0++;while(a1>0&&R[a1]<th)a1--;if(a0>=a1)return;
  bords.set(k,{deb:Math.max(0,a0*w/sr-.06),fin:Math.max(0,x.duration-(a1+1)*w/sr-.3)})}catch{}}
async function charge(i,v){
  let c=null,b=null;try{c=await caches.open('coran-voix-1');b=await(await c.match(url(i,v)))?.blob()}catch{}
  for(const u of[url(i,v),alt(i,v)]){if(b)break;const H=new URL(u).host;if(Date.now()<(bloque.get(H)||0))continue;
    try{const r=await fetch(u,{signal:AbortSignal.timeout?.(20000)});if(r.ok){b=await r.blob();if(b.size<500)b=null;else c?.put(url(i,v),new Response(b,{headers:{'content-type':'audio/mpeg'}})).catch(()=>{})}}catch{bloque.set(H,Date.now()+60000)}}
  if(b)silences(v+'/'+i,b);
  return b?URL.createObjectURL(new Blob([b],{type:'audio/mpeg'})):null;
}
// Écoute en continu : la sourate entière en un seul fichier (cdn.mp3quran.net, vérifié à l'antivirus), surlignée grâce au minutage de chaque verset
const FLUX=['abdullah-basfar','mishary-alafasy'],furl=(s,v=C.voix)=>`https://cdn.mp3quran.net/audio/${FLUX[v]}/r1/${n3(s+1)}.mp3`;
const TMD=[],TMP=[];const minutage=v=>TMD[v]?Promise.resolve(TMD[v]):(TMP[v]??=fetch(`t/${v}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>TMD[v]=d).catch(()=>null).finally(()=>{TMP[v]=null}));
const parts=s=>{const w=TMD[C.voix][s],P=[];if(w[0]>=0)P.push({i:S[s][2],bs:true,a:w[0]/100,e:w[1]/100});for(let k=0;k<S[s][1];k++)P.push({i:S[s][2]+k,bs:false,a:w[2+2*k]/100,e:w[3+2*k]/100});return P};
const enContinu=()=>C.one===1&&!C.gap&&!boucle; // Répéter, la pause et la boucle gardent les versets un par un
const pIdx=(r,i,bs)=>r.P.findIndex(p=>p.i===i&&p.bs===bs);
async function montre(r,i,bs){if(cur===q&&!vEl(i))await goTo(i);if(run!==r)return;
  let e;if(bs){mark(-1);e=cur.querySelector(`.bsm[data-s="${suraOf(i)}"]`);e?.classList.add('on')}else{mark(i);e=vEl(i,cur);if(cur===q){C.last=i;save()}}
  if(e&&!document.hidden){const b=e.getBoundingClientRect(),w=vr();if(b.top<w.top||b.bottom>w.bottom){m.scrollTop+=b.top-w.top-12;still()}}}
function fjoue(){const r=run;if(!r)return;const u=furl(r.s),k=Math.max(0,pIdx(r,r.n,r.bsm)),t0=r.P[k].a;
  r.pk=k;r.n=r.P[k].i;r.bsm=r.P[k].bs;r.attend=false;r.fin=false;r.vu=-1;r.depuis=Date.now();r.x=undefined;msg='';r.want=t0;r.essai=0;
  montre(r,r.n,r.bsm);lecteur();
  if(au.src!==u)au.src=u;else if(au.readyState>=1)try{au.currentTime=t0}catch{}
  if(r.on){lance();suit()}show()}
function ffin(){const r=run;if(!r||r.fin)return;r.fin=true;
  if(r.j<r.all){r.j++;r.n=r.a;r.bsm=BIS(r.s)&&ayaOf(r.a)===1;return fjoue()}
  if(cur===q){C.last=-1;save()}stop()}
function ftick(){const r=run;if(!r?.flux||r.attend||r.fin||tire)return;const t=au.currentTime;
  if(r.want!=null){if(Math.abs(t-r.want)<.6){r.want=null;return}if(au.readyState>=1&&Date.now()-(r.tw||0)>500){r.tw=Date.now();if(++r.essai>8)return rate();try{au.currentTime=r.want}catch{}}return} // le saut ne prend pas : les versets un par un
  const P=r.P,ib=pIdx(r,r.b,false),cp=P[r.pk];
  if(ib>=0&&t>=P[ib].e+.3)return ffin(); // fin du passage (et le long silence à la fin du fichier)
  if(cp&&t>=cp.e&&!enContinu()){ // on vient d'allumer Répéter, la pause ou la boucle : on repasse aux versets un par un
    r.flux=false;r.dd=cp.e-cp.a;au.pause();r.attend=false;r.fin=false;return suivant()}
  let k=r.pk;while(k+1<P.length&&P[k+1].a<=t+.05)k++;while(k>0&&P[k].a>t+.05)k--;
  if(k!==r.pk){r.pk=k;r.n=P[k].i;r.bsm=P[k].bs;montre(r,r.n,r.bsm);lecteur();show()}}
let fr=0;const suit=()=>{if(fr)return;const f=()=>{fr=0;if(!run?.flux||!run.on||document.hidden)return;ftick();fr=requestAnimationFrame(f)};fr=requestAnimationFrame(f)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&run?.flux){ftick();suit()}});
if(APP)setTimeout(()=>{minutage(0);minutage(1)},1500);
let sel=null; // {i, seul} : le verset où l'on vient d'aller ; seul = favori, on n'écoute que lui
function stop(){clearTimeout(timer);const r=run;run=null;if(r)au.pause();mark(sel&&cur===q?sel.i:-1);show()}
const choisir=(i,seul)=>{sel={i,seul};const s=suraOf(i);if(s!==ps)range(s);mark(i);show()};
const BIS=s=>s>0&&s!==8; // Al-Fatiha : la basmala est le verset 1 ; At-Tawbah n'en a pas
function start(a,b,all,a0=a){clearTimeout(timer);au.pause();unlock();msg='';run={a:a0,b,all,n:a,i:1,j:1,on:true,k:0,bsm:BIS(suraOf(a))&&ayaOf(a)===1};
  if(APP&&a!==b&&suraOf(a)===suraOf(b)&&enContinu()&&TMD[C.voix]){run.flux=true;run.s=suraOf(a);run.P=parts(run.s);return fjoue()}
  if(APP&&!TMD[C.voix])minutage(C.voix);step()}
async function step(){
  const r=run,i=r.n,k=++r.k,bs=r.bsm,x=bs?0:i;r.attend=true;r.reste=[];if(cur===q&&!vEl(i))await goTo(i);if(run!==r||r.k!==k)return;
  let e;if(bs){mark(-1);e=cur.querySelector(`.bsm[data-s="${suraOf(i)}"]`);e?.classList.add('on')}else{mark(i);e=vEl(i,cur);if(cur===q){C.last=i;save()}}
  if(e){const b=e.getBoundingClientRect(),w=vr();if(b.top<w.top||b.bottom>w.bottom){m.scrollTop+=b.top-w.top-12;still()}}
  if(!APP){msg="La voix marchera dans l'app installée";run.on=false;return show()}
  const t=setTimeout(()=>{if(run===r&&r.k===k&&r.attend){msg='Je charge la voix…';show()}},250);show();
  const u=await son(x);clearTimeout(t);if(run!==r||r.k!==k)return;
  r.x=x;r.reste=u?[]:[url(x),alt(x)];joue(u||r.reste.shift());
  const s=suraOf(i),fs=S[s][2]+S[s][1]-1;for(let j=bs?i:i+1;j<=Math.min(fs,(bs?i:i+1)+2);j++)son(j).catch(()=>{}); // les 3 suivants sont prêts d'avance
}
function joue(u){const r=run;if(!r)return;r.dd=0;r.attend=false;r.fin=false;r.vu=-1;r.depuis=Date.now();msg='';lecteur();pose(0);$('tc').textContent='0:00';$('tr').textContent='';
  r.off=u.startsWith('blob:')?bords.get(C.voix+'/'+r.x)?.deb||0:0;
  if(au.src===u){try{au.currentTime=r.off}catch{}r.off=0}else au.src=u;
  if(r.on)lance();show()}
function lance(){const r=run;au.play().then(()=>{ouvert=true},e=>{if(run===r&&e.name==='NotAllowedError'){r.on=false;msg='Touche le bouton lecture';show()}})}
function rate(){const r=run;if(!r||r.attend)return;if(r.flux){r.flux=false;r.want=null;au.pause();msg='';return step()}if(r.reste.length)return joue(r.reste.shift());r.on=false;r.attend=true;msg=navigator.onLine?"Ce verset n'a pas pu se charger. Touche-le encore une fois.":'Il faut internet pour un verset jamais écouté.';show()}
function suivant(){const r=run;if(!r||r.attend||r.fin)return;if(r.flux)return ffin();r.fin=true;
  const ap=ms=>{r.attend=true;clearTimeout(timer);if(ms>0)timer=setTimeout(()=>{if(run===r&&r.on)step()},ms);else if(r.on)step();show()};
  if(r.bsm){r.bsm=false;return ap(0)}
  if(boucle)return ap(C.gap*(r.dd||au.duration||0)*1000/C.vit); // la boucle : le même verset, jusqu'à ce qu'on l'arrête
  if(r.i<C.one)r.i++;else{r.i=1;if(r.n<r.b)r.n++;else if(r.j<r.all){r.j++;r.n=r.a;r.bsm=BIS(suraOf(r.a))&&ayaOf(r.a)===1}else{if(cur===q){C.last=-1;save()}return stop()}}
  ap(C.gap*(r.dd||au.duration||0)*1000/C.vit)}
au.onerror=()=>{if(au.src!==SIL)rate()};
au.onended=()=>{if(au.src!==SIL)suivant()};
// filet de sécurité : l'iPad oublie parfois de dire qu'un son est fini, ou le met en pause tout seul
setInterval(()=>{const r=run;if(!r?.on||r.attend||r.fin||au.src===SIL)return;
  if(au.ended||au.duration&&au.currentTime>=au.duration-.05)return suivant();
  if(au.currentTime!==r.vu){r.vu=au.currentTime;r.depuis=Date.now();return}
  const t=Date.now()-r.depuis;if(au.paused&&t>700&&t<3000)lance();else if(t>9000)rate()},400);
let boucle=false;const VIT=[1,.75,.5,.25];
const vitesse=()=>{try{au.preservesPitch=au.webkitPreservesPitch=true}catch{}au.defaultPlaybackRate=au.playbackRate=C.vit};
au.addEventListener('loadedmetadata',()=>{vitesse();const r=run;if(r?.off){try{au.currentTime=r.off}catch{}r.off=0}if(r?.flux&&r.want!=null)try{au.currentTime=r.want}catch{}});au.addEventListener('play',()=>{vitesse();if(run?.flux)suit()});
const mm=t=>isFinite(t)&&t>=0?`${t/60|0}:${String(Math.floor(t%60)).padStart(2,'0')}`:'0:00';
const sk=$('sk');let tire=false;const pose=f=>{sk.value=Math.round(f*1000);sk.style.setProperty('--p',f*100+'%')};
const heure=t=>{const d=au.duration;$('tc').textContent=mm(t);$('tr').textContent=isFinite(d)?'−'+mm(d-t):''};
au.addEventListener('timeupdate',()=>{if(au.src===SIL||!run||tire)return;const d=au.duration,t=au.currentTime;heure(t);pose(d?Math.min(1,t/d):0);
  const bd=bords.get(C.voix+'/'+run.x);if(bd&&run.on&&!run.attend&&!run.fin&&!run.off&&isFinite(d)&&t>.3&&t>=d-bd.fin)suivant(); // le silence de fin : on passe déjà au suivant
  if(run?.flux)ftick();
  if(isFinite(d)&&d>0)try{navigator.mediaSession?.setPositionState?.({duration:d,playbackRate:au.playbackRate||1,position:Math.min(t,d)})}catch{}});
// le petit rond : on le tire pour revenir en arrière (ou avancer) dans le verset
sk.addEventListener('input',()=>{tire=true;const d=au.duration;if(!isFinite(d))return;sk.style.setProperty('--p',sk.value/10+'%');heure(sk.value/1000*d)});
sk.addEventListener('change',()=>{const d=au.duration;if(run&&!run.attend&&isFinite(d)){try{au.currentTime=sk.value/1000*d}catch{}if(run.fin){run.fin=false}}tire=false;if(run?.flux){ftick();suit()}});
for(const t of['pointerup','pointercancel','touchend'])sk.addEventListener(t,()=>setTimeout(()=>{tire=false},60));
const vCur=()=>run?run.n:cur===dq?dayV():sel&&cur===q?sel.i:cur===q&&C.last>=0?C.last:-1; // le verset « en cours » pour l'étoile
const reprise=()=>{if(cur!==q||ps<0)return-1;const a=S[ps][2]+ra-1,b=S[ps][2]+rb-1,l=C.last;return l>a&&l<=b?l:-1};
function show(){
  const on=run?.on;$('ic').setAttribute('d',on?'M5 3h5v18H5zM14 3h5v18h-5z':'M6 2.5v19L21.5 12z');$('pl').setAttribute('aria-label',on?'Mettre en pause':'Écouter');
  $('l1').textContent=(run&&!on&&!msg?'En pause, ':'')+(run||cur===dq?(run?.bsm?'Basmala':`Verset ${ayaOf(run?run.n:dayV())}`):sel&&cur===q?(sel.seul?`Verset ${ayaOf(sel.i)}`:`À partir du verset ${ayaOf(sel.i)}`):reprise()>=0?`Reprendre au verset ${ayaOf(reprise())}`:ra===rb?`Verset ${ra}`:`Versets ${ra} à ${rb}`);
  const p=[];if(on){if(C.one>1)p.push(`répétition ${run.i} sur ${C.one}`);if(boucle)p.push('en boucle');else if(run.all>1)p.push(`passage ${run.j} sur ${run.all}`)}else{if(C.one>1)p.push(`chaque verset ${C.one} fois`);if(C.all>1&&cur===q)p.push(`passage ${C.all} fois`)}
  $('l2').textContent=msg||p.join(', ')||VOIX[C.voix][0];
  $('prg').hidden=!run;if(navigator.mediaSession)try{navigator.mediaSession.playbackState=run?.on?'playing':run?'paused':'none'}catch{}$('pv').disabled=$('nx').disabled=sk.disabled=!run;$('lp').setAttribute('aria-pressed',boucle);$('spv').textContent=String(C.vit).replace('.',',')+'×';$('sp').setAttribute('aria-label',`Vitesse ${$('spv').textContent}`);
  const vc=vCur();$('fv').setAttribute('aria-pressed',vc>=0&&isFav(vc));
  for(const b of document.querySelectorAll('[data-play]')){const o=!!(run?.on&&run.a===+b.dataset.play&&run.b===+b.dataset.play);b.setAttribute('aria-pressed',o);b.setAttribute('aria-label',o?'Arrêter':'Écouter ce verset')}
}
const info=t=>{msg=t;show()};
$('pl').onclick=()=>run?.on?(run.on=false,clearTimeout(timer),au.pause(),show()):run?(unlock(),msg='',run.on=true,run.attend?step():(lance(),run.flux&&suit()),show()):cur===dq?start(dayV(),dayV(),1):sel&&cur===q?joueSel():start(reprise()>=0?reprise():S[ps][2]+ra-1,S[ps][2]+rb-1,C.all,S[ps][2]+ra-1);
function joueSel(){const{i,seul}=sel,s=suraOf(i);if(!seul)sel=null;start(i,seul?i:S[s][2]+S[s][1]-1,1)}
const tap=v=>{if(Date.now()-pinchEnd<350)return;sel=null;const i=+v.dataset.i,s=suraOf(i);if(cur!==q)return start(i,i,1);
  if(s!==ps)range(s);const n=ayaOf(i),dans=n>=ra&&n<=rb; // jusqu'à la fin de la sourate, ou du passage choisi dans Répéter
  start(i,S[s][2]+(dans?rb:S[s][1])-1,dans?C.all:1,S[s][2]+(dans?ra:n)-1)};
// le verset touché : le mot sous le doigt, sinon le mot le plus proche sur la même ligne
const proche=(r,x,y)=>{let b=null,d=90;for(const w of r.querySelectorAll('.v i,.v em')){const R=w.getBoundingClientRect();if(y<R.top||y>=R.bottom)continue;const k=x<R.left?R.left-x:x>R.right?x-R.right:0;if(k<d){d=k;b=w}}return b};
q.onclick=dq.onclick=e=>{if(lpf||Date.now()-fermeT<600){lpf=0;return}const bs=e.target.closest('.bsm[data-s]');if(bs&&e.currentTarget===q)return tap({dataset:{i:S[+bs.dataset.s][2]}});const s=document.elementsFromPoint(e.clientX,e.clientY).find(w=>w.matches('.v i,.v em'));const v=(s||proche(e.currentTarget,e.clientX,e.clientY)||e.target).closest('.v');if(v)tap(v)};
q.onkeydown=dq.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.v')){e.preventDefault();tap(e.target)}};
// appui long sur un verset : menu (écouter d'ici, répéter, favori)
let lpf=0,lpT=0,lpX=0,lpY=0,mv=-1,vmT=0;
function isFav(i){return C.fav.some(f=>f[0]===i)}
const favMark=i=>document.querySelectorAll(`.v[data-i="${i}"]`).forEach(e=>e.classList.toggle('fav',isFav(i)));
const bu=$('bu');let fermeT=0;
const etoile=i=>{const f=isFav(i);$('bu2').setAttribute('aria-pressed',f);$('bu2').setAttribute('aria-label',f?'Retirer des favoris':'Ajouter aux favoris')};
function menu(i){mv=i;vmT=Date.now();document.querySelectorAll('.v.lp').forEach(e=>e.classList.remove('lp'));cur.querySelectorAll(`.v[data-i="${i}"]`).forEach(e=>e.classList.add('lp'));
  etoile(i);bu.setAttribute('aria-label',`${S[suraOf(i)][0]}, verset ${ayaOf(i)}`);bu.hidden=false;
  const w=bu.offsetWidth,hb=bu.offsetHeight,z=vr(),x=Math.max(12,Math.min(innerWidth-w-12,lpX-w/2));let y=lpY-hb-34;const dessous=y<z.top+4;if(dessous)y=Math.min(lpY+34,innerHeight-hb-12);
  bu.classList.toggle('dessous',dessous);bu.style.left=x+'px';bu.style.top=y+'px';bu.style.setProperty('--ax',Math.max(28,Math.min(w-28,lpX-x))+'px');bu.style.setProperty('--ox',lpX-x+'px');bu.style.setProperty('--oy',dessous?'0':'100%');
  try{navigator.vibrate?.(10)}catch{}}
const ferme=()=>{if(bu.hidden)return;bu.hidden=true;fermeT=Date.now();document.querySelectorAll('.v.lp').forEach(e=>e.classList.remove('lp'))};
for(const r of[q,dq]){
  r.addEventListener('pointerdown',e=>{if(e.button)return;clearTimeout(lpT);lpf=0;lpX=e.clientX;lpY=e.clientY;
    lpT=setTimeout(()=>{if(P)return;const s=document.elementsFromPoint(lpX,lpY).find(w=>w.matches('.v i,.v em')),v=(s||proche(r,lpX,lpY))?.closest('.v');if(v){lpf=1;menu(+v.dataset.i)}},550)});
  r.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lpX,e.clientY-lpY)>10)clearTimeout(lpT)});
  for(const t of['pointerup','pointercancel'])r.addEventListener(t,()=>clearTimeout(lpT));
}
m.addEventListener('touchstart',e=>{if(e.touches.length>1)clearTimeout(lpT)},{passive:true});
m.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerdown',e=>{if(!bu.hidden&&!bu.contains(e.target)&&Date.now()-vmT>300)ferme()},true);
m.addEventListener('scroll',()=>{if(!bu.hidden&&Date.now()-vmT>500)ferme()},{passive:true});
$('bu1').onclick=()=>{const i=mv;ferme();sel=null;const v=vEl(i,cur);if(v)tap(v)};
const togFav=i=>{C.fav=isFav(i)?C.fav.filter(f=>f[0]!==i):[...C.fav,[i,Date.now()]];save();favMark(i);show()};
$('bu2').onclick=()=>{const i=mv;togFav(i);etoile(i);info(isFav(i)?`Verset ${ayaOf(i)} ajouté aux favoris`:`Verset ${ayaOf(i)} retiré des favoris`);setTimeout(ferme,450)};
// la liste des favoris
async function favs(){
  const L=[...C.fav].sort((x,y)=>y[1]-x[1]);await Promise.allSettled([...new Set(L.map(f=>V[f[0]][0]))].map(font));
  $('fl').innerHTML=L.map(([i,t])=>`<li><span class="fv" style="font-family:p${V[i][0]}">${words(i).join(' ')}</span><span class="fr"><span><b>${S[suraOf(i)][0]}, verset ${ayaOf(i)}</b><small>Ajouté le ${new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</small></span>
    <button data-play="${i}" class="ic" aria-label="Écouter ce verset">${PLAY}</button><button data-g="${i}">Lire</button><button data-x="${i}" class="ic" aria-label="Retirer des favoris">${STAR}</button></span></li>`).join('')||`<li class="vide"><small>Aucun favori pour l'instant. Pour en ajouter un, garde le doigt appuyé sur un verset.</small></li>`;show()}
const liste=()=>{$('fd').showModal();favs()};
// l'étoile : toucher = ce verset en favori, appui long = la liste
let fvT=0,fvL=0;$('fv').onpointerdown=()=>{fvL=0;clearTimeout(fvT);fvT=setTimeout(()=>{fvL=1;liste()},550)};
for(const t of['pointerup','pointerleave','pointercancel'])$('fv').addEventListener(t,()=>clearTimeout(fvT));
$('fv').oncontextmenu=e=>e.preventDefault();
$('fv').onclick=()=>{if(fvL){fvL=0;return}const i=vCur();if(i<0)return liste();togFav(i);const t=isFav(i)?`Verset ${ayaOf(i)} ajouté aux favoris`:`Verset ${ayaOf(i)} retiré des favoris`;info(t);setTimeout(()=>{if(msg===t){msg='';show()}},2500)};
$('lp').onclick=()=>{boucle=!boucle;show()};
const saute=d=>{const r=run;if(!r)return;const s=suraOf(r.n),deb=S[s][2],fin=deb+S[s][1]-1;clearTimeout(timer);
  const dans=r.flux?au.currentTime-r.P[r.pk].a:au.currentTime;
  if(d<0&&!r.bsm&&!r.attend&&dans>3){try{au.currentTime=r.flux?r.P[r.pk].a:0}catch{}if(!r.on){r.on=true;lance()}if(r.flux)suit();return show()} // plus de 3 s : on reprend le verset au début
  const autre=(t,i,b,bsm)=>{r.n=r.a=i;r.b=b;r.bsm=bsm;r.all=r.j=1;if(cur===q)range(t)};
  if(d>0){
    if(r.bsm)r.bsm=false;
    else if(r.n<fin){r.n++;if(r.n>r.b)r.b=r.n}
    else if(s<113)autre(s+1,S[s+1][2],S[s+1][2]+S[s+1][1]-1,BIS(s+1)); // après le dernier verset : la sourate suivante
    else return stop();
  }else{
    if(!r.bsm&&r.n>deb){r.n--;if(r.n<r.a)r.a=r.n}
    else if(!r.bsm&&BIS(s))r.bsm=true;
    else if(s>0){const v=S[s][2]-1;autre(s-1,v,v,false)} // avant la basmala : le dernier verset de la sourate d'avant
    else{try{au.currentTime=0}catch{}return}
  }
  r.i=1;r.on=true;unlock();
  if(r.flux&&TMD[C.voix]){const t=suraOf(r.n);if(t!==r.s){r.s=t;r.P=parts(t)}return fjoue()}
  au.pause();step()};
$('pv').onclick=()=>saute(-1);$('nx').onclick=()=>saute(1);
const MS=navigator.mediaSession,ICO=new URL('icone-lune-512.png',location).href;
function lecteur(){if(!MS||!run)return;const i=run.n,s=suraOf(i);
  try{MS.metadata=new MediaMetadata({title:`${s+1}. ${S[s][0]} · ${run.bsm?'Basmala':'verset '+ayaOf(i)}`,artist:VOIX[C.voix][0],album:'Mon Coran',artwork:[{src:ICO,sizes:'512x512',type:'image/png'}]})}catch{}}
if(MS){const ah=(n,f)=>{try{MS.setActionHandler(n,f)}catch{}};
  ah('play',()=>{if(!run?.on)$('pl').click()});ah('pause',()=>{if(run?.on)$('pl').click()});
  ah('previoustrack',()=>saute(-1));ah('nexttrack',()=>saute(1));
  ah('seekto',e=>{if(run&&!run.attend&&isFinite(au.duration))try{au.currentTime=e.seekTime;if(run.flux){run.fin=false;ftick()}}catch{}});
  ah('seekbackward',null);ah('seekforward',null)}
$('sp').onclick=()=>{C.vit=VIT[(VIT.indexOf(C.vit)+1)%VIT.length];save();vitesse();show()};$('fdc').onclick=()=>$('fd').close();$('fd').onclick=e=>{if(e.target===$('fd'))$('fd').close()};
$('fl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.x){const i=+b.dataset.x;C.fav=C.fav.filter(f=>f[0]!==i);save();favMark(i);favs()}
  else if(b.dataset.g){const i=+b.dataset.g;$('fd').close();if(cur!==q)await tab(0);sel=null;stop();await goTo(i);choisir(i,true)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-play]');if(!b)return;const i=+b.dataset.play;run&&run.a===i&&run.b===i?stop():start(i,i,1)});
$('rec').innerHTML=VOIX.map((v,k)=>`<button class="tg" id="vx${k}">${v[0]}</button>`).join('');
VOIX.forEach((_,k)=>$('vx'+k).onclick=()=>{C.voix=k;stop();fields();save()});
const F=[['a','Du verset',()=>1,()=>rb,1],['b','Au verset',()=>ra,()=>S[ps][1],1],['one','Répéter chaque verset',()=>1,()=>50,1,'×'],['all','Répéter le passage',()=>1,()=>50,1,'×'],['gap','Pause après',()=>0,()=>3,.5,'×']];
const get=k=>k==='a'?ra:k==='b'?rb:C[k],put=(k,v)=>k==='a'?ra=v:k==='b'?rb=v:C[k]=v;
$('stp').innerHTML=F.map(([k,l])=>`<div id="f-${k}"><label id="lb-${k}">${l}</label><button id="${k}-" aria-label="${l} : moins">−</button><output id="o-${k}" aria-labelledby="lb-${k}"></output><button id="${k}+" aria-label="${l} : plus">+</button></div>`).join('');
function fields(){if(ps<0)return;for(const[k,,lo_,hi_,,u]of F){const v=get(k);$('o-'+k).textContent=k==='gap'&&!v?'non':(v+'').replace('.',',')+(u||'');$(k+'-').disabled=v<=lo_();$(k+'+').disabled=v>=hi_()}VOIX.forEach((_,k)=>$('vx'+k).setAttribute('aria-pressed',k===C.voix))}
for(const[k,,lo_,hi_,sp]of F)for(const d of[-1,1]){const b=$(k+(d<0?'-':'+'));let h=0,n=0;
  const go=()=>{put(k,Math.max(lo_(),Math.min(hi_(),get(k)+d*sp)));if((k==='a'||k==='b')&&run)stop();if(k==='all'&&run&&cur===q)run.all=C.all;fields();show()};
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

/* ---------- Suivi du tafsir ---------- */
// C.tf[sourate] = [tafsir lu jusqu'au verset, apprise par cœur 0/1, avancement gardé quand on décoche « fini »]
const tf=s=>C.tf[s]||[0,0,0],nV=s=>S[s-1][1],fini=s=>tf(s)[0]>=nV(s);
const mets=(s,p,ap)=>{const x=[...tf(s)];if(p!=null){const v=Math.max(0,Math.min(nV(s),p));if(v!==x[0]&&x[0]<nV(s))x[2]=x[0];x[0]=v}if(ap!=null)x[1]=ap;if(x[0]||x[1])C.tf[s]=x;else delete C.tf[s];save()};
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.6-9.2C.9 7.9 3.1 4.5 6.4 4.5c2.1 0 3.6 1.2 4.6 2.7 1-1.5 2.5-2.7 4.6-2.7 3.3 0 5.5 3.4 4 6.8-2.1 4.6-9.6 9.2-9.6 9.2z"/></svg>';
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>';
let ouv=-1;
$('jz').innerHTML=JZ.map((_,j)=>`<option value="${j+1}">Juz ${j+1}</option>`).join('');
function ligne(s,a,b){
  const n=nV(s),[p,ap]=tf(s),f=fini(s),en=!f&&p>0,o=f?false:en||ouv===s,d=S[s-1][2];
  const de=Math.max(a,d)-d+1,au=Math.min(b,d+n-1)-d+1,part=de>1||au<n?`Versets ${de} à ${au} ici · `:'';
  const sub=part+(f?`${n} versets, tafsir fini`:en?`Tafsir en cours : ${p} versets sur ${n}`:`${n} versets`);
  return `<li class="${f?'fi':''}${o?' ov':''}"><div class="l1"><button class="sn" data-o="${s}" aria-expanded="${o}"><span class="no">${s}</span><span class="nm"><b>${S[s-1][0]}</b><small>${sub}</small></span><span class="ca" aria-hidden="true">${String(s).padStart(3,'0')}surah</span></button>
    <button class="pt" data-t="${s}" aria-pressed="${f}">${CHECK}Tafsir</button><button class="pa" data-a="${s}" aria-pressed="${!!ap}">${HEART}Apprise</button></div>`+
    (o||ouv===s?`<div class="l2"><span class="bar"><i style="width:${Math.round(p/n*100)}%"></i></span><button class="st" data-m="${s}" aria-label="Un verset de moins">−</button><label><span>Jusqu'au verset</span><input type="number" inputmode="numeric" min="0" max="${n}" value="${p}" data-v="${s}"><small>/ ${n}</small></label><button class="st" data-pl="${s}" aria-label="Un verset de plus">+</button><button class="oc" data-go="${s}">Ouvrir dans le Coran</button></div>`:'')+'</li>';
}
function suivi(){
  let N=0,A=0;for(let s=1;s<=114;s++){N+=fini(s);A+=!!tf(s)[1]}
  $('rgv').setAttribute('stroke-dasharray',`${(N/114*351.9).toFixed(1)} 352`);$('rgv').style.opacity=N?1:0;$('rgn').textContent=N;
  $('s1').innerHTML=`<b>${N} sourate${N>1?'s':''}</b> avec le tafsir fini`;$('s2').innerHTML=`${HEART}<b>${A} sourate${A>1?'s':''}</b> apprise${A>1?'s':''} par cœur`;
  const j=C.sj-1,a=JZ[j],b=(j<29?JZ[j+1]:6236)-1,sa=suraOf(a)+1,sb=suraOf(b)+1,L=[];for(let s=sa;s<=sb;s++)L.push(s);
  const k=L.filter(fini).length;$('jz').value=C.sj;
  $('jd').textContent=(sa===sb?S[sa-1][0]:`De ${S[sa-1][0]} à ${S[sb-1][0]}`)+` · ${k} tafsir${k>1?'s':''} fini${k>1?'s':''} sur ${L.length}`;
  for(const x of document.querySelectorAll('[data-f]'))x.setAttribute('aria-pressed',+x.dataset.f===C.sfil);
  const V2=L.filter(s=>!C.sfil||(C.sfil===1?!fini(s):fini(s)));
  $('sl').innerHTML=V2.map(s=>ligne(s,a,b)).join('')||`<li class="vide"><small>${C.sfil===2?"Aucune sourate finie dans ce juz pour l'instant.":'Tout est fini dans ce juz, bravo.'}</small></li>`;
}
$('jz').onchange=()=>{C.sj=+$('jz').value;ouv=-1;save();suivi();m.scrollTop=0};
for(const x of document.querySelectorAll('[data-f]'))x.onclick=()=>{C.sfil=+x.dataset.f;save();suivi()};
let rpt=0;const pas=(s,d)=>{mets(s,tf(s)[0]+d);suivi()};
const lache=()=>{clearTimeout(rpt);rpt=0};addEventListener('pointerup',lache);addEventListener('pointercancel',lache);
$('sl').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-m],[data-pl]');if(!b)return;const s=+(b.dataset.m||b.dataset.pl),d=b.dataset.m?-1:1;let n=0;
  lache();const go=()=>{pas(s,d);n++;rpt=setTimeout(go,n<8?140:40)};rpt=setTimeout(go,400);b.dataset.h=1}); // appui long = défile vite
$('sl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.m||b.dataset.pl){if(!rpt&&b.dataset.h!=='2')pas(+(b.dataset.m||b.dataset.pl),b.dataset.m?-1:1);return}
  if(b.dataset.t){const s=+b.dataset.t,x=tf(s);if(fini(s))mets(s,x[2]<nV(s)?x[2]:0);else{C.tf[s]=[nV(s),x[1],x[0]];save()}if(ouv===s)ouv=-1;suivi()}
  else if(b.dataset.a){const s=+b.dataset.a;mets(s,null,tf(s)[1]?0:1);suivi()}
  else if(b.dataset.o){const s=+b.dataset.o;ouv=ouv===s?-1:s;suivi()}
  else if(b.dataset.go){const s=+b.dataset.go,i=S[s-1][2]+Math.min(tf(s)[0],nV(s)-1);await tab(0);sel=null;stop();await goTo(i);choisir(i,false)}};
$('sl').onchange=e=>{const x=e.target.closest('[data-v]');if(!x)return;mets(+x.dataset.v,Math.round(+x.value||0));suivi()};

/* ---------- Transférer ses données d'un appareil à l'autre ---------- */
const xm=t=>{$('xm').textContent=t};
$('xe').onclick=async()=>{
  const f=new File([paquet()],'mon-coran-donnees.json',{type:'application/json'});
  try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:'Mes données Mon Coran'});return xm('Envoyé.')}}catch(e){if(e.name==='AbortError')return}
  const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click();xm('Le fichier est enregistré dans tes téléchargements.')};
const paquet=()=>JSON.stringify({app:'mon-coran',v:1,le:new Date().toISOString(),fav:C.fav,tf:C.tf,lu:C.lu});
$('xc').onclick=async()=>{try{await navigator.clipboard.writeText(paquet());xm("Copié. Sur l'autre appareil, ouvre Mon Coran, Suivi, Transférer mes données, puis touche « Coller des données » dans les 2 minutes.")}catch{xm("La copie n'a pas marché. Essaie par fichier, juste en dessous.")}};
$('xp').onclick=async()=>{let t;try{t=await navigator.clipboard.readText()}catch{return xm("Je n'ai pas pu lire ce qui a été copié. Touche « Coller » si l'iPad ou l'iPhone le propose, ou essaie par fichier.")}
  let d;try{d=JSON.parse(t)}catch{return xm("Ce qui a été copié n'est pas tes données Mon Coran. Recopie-les sur l'autre appareil.")}ajoute(d)};
$('xi').onclick=()=>$('xf').click();
$('xf').onchange=async()=>{const f=$('xf').files[0];$('xf').value='';if(!f)return;let d;
  try{d=JSON.parse(await f.text())}catch{return xm("Ce fichier n'est pas lisible.")}ajoute(d)};
function ajoute(d){
  if(d?.app!=='mon-coran')return xm('Ces données ne viennent pas de Mon Coran.');
  const nf=(Array.isArray(d.fav)?d.fav:[]).filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<V.length&&!isFav(x[0]));
  C.fav=[...C.fav,...nf.map(x=>[x[0],+x[1]||Date.now()])];
  let ns=0;for(const[k,x]of Object.entries(d.tf&&typeof d.tf==='object'?d.tf:{})){const s=+k;if(!(s>=1&&s<=114)||!Array.isArray(x))continue;
    const o=tf(s),p=Math.min(nV(s),Math.max(o[0],Math.round(+x[0])||0)),ap=o[1]||x[1]?1:0;if(p===o[0]&&ap===o[1])continue;ns++;C.tf[s]=[p,ap,o[2]||0]}
  const nl=(Array.isArray(d.lu)?d.lu:[]).filter(x=>Number.isInteger(x)&&x>=0&&!C.lu.includes(x));C.lu=[...C.lu,...nl];save();
  nf.forEach(x=>favMark(x[0]));suivi();
  xm(nf.length+ns+nl.length?`C'est fait : ${nf.length} favori${nf.length>1?'s':''}, ${ns} sourate${ns>1?'s':''} du suivi et ${nl.length} verset${nl.length>1?'s':''} du jour ajoutés.`:'Tout y était déjà, rien à ajouter.')}

/* ---------- Onglets ---------- */
let keepTop=0;
async function tab(k){
  ferme();
  const v=[q,dq,sv][k];if(v===cur)return;if(cur===q)keepTop=m.scrollTop;sel=null;stop();
  cur=v;[q,dq,sv].forEach(e=>e.hidden=e!==cur);document.body.classList.toggle('suivi',k===2);
  $('d1').hidden=k===2;$('d2').hidden=k!==1;for(const f of['a','b','all'])$('f-'+f).hidden=k===1;msg='';show();
  $('set').hidden=true;$('rep').setAttribute('aria-expanded',false);['t1','t2','t3'].forEach((e,j)=>$(e).setAttribute('aria-pressed',j===k));bars(true);
  if(k===0){where(C.vid);q.firstChild?(m.scrollTop=keepTop,still()):goTo(C.vid)}
  if(k===1){day=today();drawDay()}
  if(k===2){suivi();m.scrollTop=0;still()}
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
caches?.keys?.().then(k=>k.filter(n=>/ecoute|tilawa/.test(n)).forEach(n=>caches.delete(n))).catch(()=>{});save();
apply();tint();goTo(C.vid).then(()=>offline().catch(()=>{}));
