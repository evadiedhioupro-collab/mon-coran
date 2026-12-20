import {S,V,M,JZ,D} from './data.js';
const $=i=>document.getElementById(i), m=$('m'), q=$('q'), dq=$('dq'), rq=$('rq'), KEY='mon-coran';
// Installée = servie depuis son propre hébergement. Dans Claude, le son et le micro extérieurs sont bloqués.
const APP=/github\.io$|^localhost$|^127\./.test(location.hostname);
let C={size:40,auto:true,taj:true,vid:0,all:1,one:1,gap:0,voix:0,lu:[],hist:[],rt:true,eng:false,rv:6221,fav:[],last:-1};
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
  return `<span class="v${isFav(i)?' fav':''}" data-i="${i}" role="button" tabindex="0" aria-label="Sourate ${suraOf(i)+1}, verset ${ayaOf(i)}">${L.join('<wbr>')}<wbr><b class="k">${last}<em>${ch(a+n-1)}</em></b></span>`;
}
const head=s=>`<h2 aria-label="Sourate ${S[s][0]}"><span aria-hidden="true">${String(s+1).padStart(3,'0')}surah</span></h2>`+(s&&s!==8?`<div class="bsm" style="font-family:p1"><i>${ch(0)}</i><i>${ch(1)}</i><i>${ch(2)}</i><i>${ch(3)}</i></div>`:'');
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
// deux touches rapides sur une barre ne doivent jamais agrandir la page
let tEnd=0;for(const z of[tb,ft,...document.querySelectorAll('dialog')])z.addEventListener('touchend',e=>{const t=Date.now();if(t-tEnd<350&&!e.target.closest('button,a,input,[role=switch],.wl'))e.preventDefault();tEnd=t},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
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
const au=new Audio();au.preload='auto';let run=null,timer=0,msg='',ps=-1,ra=1,rb=7;
function range(s){ps=s;ra=1;rb=S[s][1];fields();show()}
const mark=i=>{for(const r of[q,dq,rq])r.querySelectorAll('.on').forEach(v=>v.classList.remove('on'));if(i>=0)vEl(i,cur)?.classList.add('on')};
const dayV=()=>D[day%D.length];
const AS=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}}; // iPad : dit au système si on écoute ou si on enregistre
const SIL=URL.createObjectURL(new Blob([(()=>{const b=new DataView(new ArrayBuffer(844)),t=(o,x)=>[...x].forEach((c,k)=>b.setUint8(o+k,c.charCodeAt(0)));t(0,'RIFF');b.setUint32(4,836,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,16000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);t(36,'data');b.setUint32(40,800,true);return b.buffer})()],{type:'audio/wav'}));
let ouvert=false;const unlock=()=>{AS('playback');if(ouvert)return;au.src=SIL;au.play().then(()=>{ouvert=true},e=>{ouvert=e.name!=='NotAllowedError'})}; // le son doit être débloqué pendant le toucher
// Chaque verset écouté est gardé sur l'appareil : il repart tout de suite, même sans internet
const sons=new Map(),bloque=new Map(),demandes=new Map();
function son(i,v=C.voix){const k=v+'/'+i;if(sons.has(k))return Promise.resolve(sons.get(k));
  if(!demandes.has(k))demandes.set(k,charge(i,v).then(u=>{if(u){sons.set(k,u);if(sons.size>60){const[o,w]=sons.entries().next().value;sons.delete(o);if(w!==au.src)URL.revokeObjectURL(w)}}return u}).finally(()=>demandes.delete(k)));return demandes.get(k)}
async function charge(i,v){
  let c=null,b=null;try{c=await caches.open('coran-voix-1');b=await(await c.match(url(i,v)))?.blob()}catch{}
  for(const u of[url(i,v),alt(i,v)]){if(b)break;const H=new URL(u).host;if(Date.now()<(bloque.get(H)||0))continue;
    try{const r=await fetch(u,{signal:AbortSignal.timeout?.(20000)});if(r.ok){b=await r.blob();if(b.size<500)b=null;else c?.put(url(i,v),new Response(b,{headers:{'content-type':'audio/mpeg'}})).catch(()=>{})}}catch{bloque.set(H,Date.now()+60000)}}
  return b?URL.createObjectURL(new Blob([b],{type:'audio/mpeg'})):null;
}
function stop(){clearTimeout(timer);const r=run;run=null;if(r)au.pause();mark(-1);show()}
function start(a,b,all,a0=a){clearTimeout(timer);au.pause();unlock();msg='';run={a:a0,b,all,n:a,i:1,j:1,on:true,k:0};step()}
async function step(){
  const r=run,i=r.n,k=++r.k;r.attend=true;r.reste=[];if(cur===q&&!vEl(i))await goTo(i);if(run!==r||r.k!==k)return;mark(i);if(cur===q){C.last=i;save()}
  const e=vEl(i,cur);if(e){const b=e.getBoundingClientRect(),w=vr();if(b.top<w.top||b.bottom>w.bottom){m.scrollTop+=b.top-w.top-12;still()}}
  if(!APP){msg="La voix marchera dans l'app installée";run.on=false;return show()}
  const t=setTimeout(()=>{if(run===r&&r.k===k&&r.attend){msg='Je charge la voix…';show()}},250);show();
  const u=await son(i);clearTimeout(t);if(run!==r||r.k!==k)return;
  r.reste=u?[]:[url(i),alt(i)];joue(u||r.reste.shift());
  if(r.n<r.b)son(r.n+1).catch(()=>{}); // le suivant est prêt d'avance
}
function joue(u){const r=run;if(!r)return;r.attend=false;r.fin=false;r.vu=-1;r.depuis=Date.now();msg='';
  if(au.src===u){try{au.currentTime=0}catch{}}else au.src=u;
  if(r.on)lance();show()}
function lance(){const r=run;au.play().then(()=>{ouvert=true},e=>{if(run===r&&e.name==='NotAllowedError'){r.on=false;msg='Touche le bouton lecture';show()}})}
function rate(){const r=run;if(!r||r.attend)return;if(r.reste.length)return joue(r.reste.shift());r.on=false;r.attend=true;msg=navigator.onLine?"Ce verset n'a pas pu se charger. Touche-le encore une fois.":'Il faut internet pour un verset jamais écouté.';show()}
function suivant(){const r=run;if(!r||r.attend||r.fin)return;r.fin=true;
  if(r.i<C.one)r.i++;else{r.i=1;if(r.n<r.b)r.n++;else if(r.j<r.all){r.j++;r.n=r.a}else{if(cur===q){C.last=-1;save()}return stop()}}
  r.attend=true;clearTimeout(timer);timer=setTimeout(()=>{if(run===r&&r.on)step()},C.gap*(au.duration||0)*1000);show()}
au.onerror=()=>{if(au.src!==SIL)rate()};
au.onended=()=>{if(au.src!==SIL)suivant()};
// filet de sécurité : l'iPad oublie parfois de dire qu'un son est fini, ou le met en pause tout seul
setInterval(()=>{const r=run;if(!r?.on||r.attend||r.fin||au.src===SIL)return;
  if(au.ended||au.duration&&au.currentTime>=au.duration-.05)return suivant();
  if(au.currentTime!==r.vu){r.vu=au.currentTime;r.depuis=Date.now();return}
  const t=Date.now()-r.depuis;if(au.paused&&t>700&&t<3000)lance();else if(t>9000)rate()},400);
const reprise=()=>{if(cur!==q||ps<0)return-1;const a=S[ps][2]+ra-1,b=S[ps][2]+rb-1,l=C.last;return l>a&&l<=b?l:-1};
function show(){
  const on=run?.on;$('ic').setAttribute('d',on?'M5 3h5v18H5zM14 3h5v18h-5z':'M6 2.5v19L21.5 12z');$('pl').setAttribute('aria-label',on?'Mettre en pause':'Écouter');
  $('l1').textContent=(run&&!on&&!msg?'En pause, ':'')+(run||cur===dq?`Verset ${ayaOf(run?run.n:dayV())}`:reprise()>=0?`Reprendre au verset ${ayaOf(reprise())}`:ra===rb?`Verset ${ra}`:`Versets ${ra} à ${rb}`);
  const p=[];if(on){if(C.one>1)p.push(`répétition ${run.i} sur ${C.one}`);if(run.all===1/0)p.push('en boucle');else if(run.all>1)p.push(`passage ${run.j} sur ${run.all}`)}else{if(C.one>1)p.push(`chaque verset ${C.one} fois`);if(C.all>1&&cur===q)p.push(`passage ${C.all} fois`)}
  $('l2').textContent=msg||p.join(', ')||VOIX[C.voix][0];
  for(const b of document.querySelectorAll('[data-play]')){const o=!!(run?.on&&run.a===+b.dataset.play&&run.b===+b.dataset.play);b.setAttribute('aria-pressed',o);b.setAttribute('aria-label',o?'Arrêter':'Écouter ce verset')}
}
const info=t=>{msg=t;show()};
$('pl').onclick=()=>run?.on?(run.on=false,clearTimeout(timer),au.pause(),show()):run?(unlock(),msg='',run.on=true,run.attend?step():lance(),show()):cur===dq?start(dayV(),dayV(),1):start(reprise()>=0?reprise():S[ps][2]+ra-1,S[ps][2]+rb-1,C.all,S[ps][2]+ra-1);
const tap=v=>{if(Date.now()-pinchEnd<350)return;const i=+v.dataset.i,s=suraOf(i);if(cur!==q)return start(i,i,1);
  if(s!==ps)range(s);const n=ayaOf(i),dans=n>=ra&&n<=rb; // jusqu'à la fin de la sourate, ou du passage choisi dans Répéter
  start(i,S[s][2]+(dans?rb:S[s][1])-1,dans?C.all:1,S[s][2]+(dans?ra:n)-1)};
// le verset touché : le mot sous le doigt, sinon le mot le plus proche sur la même ligne
const proche=(r,x,y)=>{let b=null,d=90;for(const w of r.querySelectorAll('.v i,.v em')){const R=w.getBoundingClientRect();if(y<R.top||y>=R.bottom)continue;const k=x<R.left?R.left-x:x>R.right?x-R.right:0;if(k<d){d=k;b=w}}return b};
q.onclick=dq.onclick=e=>{if(lpf){lpf=0;return}const s=document.elementsFromPoint(e.clientX,e.clientY).find(w=>w.matches('.v i,.v em'));const v=(s||proche(e.currentTarget,e.clientX,e.clientY)||e.target).closest('.v');if(v)tap(v)};
q.onkeydown=dq.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.v')){e.preventDefault();tap(e.target)}};
// appui long sur un verset : menu (écouter d'ici, répéter, favori)
let lpf=0,lpT=0,lpX=0,lpY=0,mv=-1,vmT=0;
const isFav=i=>C.fav.some(f=>f[0]===i);
const favMark=i=>document.querySelectorAll(`.v[data-i="${i}"]`).forEach(e=>e.classList.toggle('fav',isFav(i)));
function menu(i){mv=i;vmT=Date.now();$('vmt').textContent=`${S[suraOf(i)][0]}, verset ${ayaOf(i)}`;$('vm3').textContent=isFav(i)?'Retirer des favoris':'Ajouter aux favoris';$('vm').showModal()}
for(const r of[q,dq]){
  r.addEventListener('pointerdown',e=>{if(e.button)return;clearTimeout(lpT);lpf=0;lpX=e.clientX;lpY=e.clientY;
    lpT=setTimeout(()=>{if(P)return;const s=document.elementsFromPoint(lpX,lpY).find(w=>w.matches('.v i,.v em')),v=(s||proche(r,lpX,lpY))?.closest('.v');if(v){lpf=1;menu(+v.dataset.i)}},550)});
  r.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lpX,e.clientY-lpY)>10)clearTimeout(lpT)});
  for(const t of['pointerup','pointercancel'])r.addEventListener(t,()=>clearTimeout(lpT));
}
m.addEventListener('touchstart',e=>{if(e.touches.length>1)clearTimeout(lpT)},{passive:true});
m.addEventListener('contextmenu',e=>e.preventDefault());
$('vm').onclick=e=>{if(e.target===$('vm')&&Date.now()-vmT>700)$('vm').close()};$('vmc').onclick=()=>$('vm').close();
$('vm1').onclick=()=>{$('vm').close();const v=vEl(mv,cur);if(v)tap(v)};
$('vm2').onclick=()=>{$('vm').close();if(cur===q&&suraOf(mv)!==ps)range(suraOf(mv));start(mv,mv,1/0)};
$('vm3').onclick=()=>{$('vm').close();C.fav=isFav(mv)?C.fav.filter(f=>f[0]!==mv):[...C.fav,[mv,Date.now()]];save();favMark(mv)};
// la liste des favoris
async function favs(){
  const L=[...C.fav].sort((x,y)=>y[1]-x[1]);await Promise.allSettled([...new Set(L.map(f=>V[f[0]][0]))].map(font));
  $('fl').innerHTML=L.map(([i,t])=>`<li><span class="fv" style="font-family:p${V[i][0]}">${words(i).join(' ')}</span><span class="fr"><span><b>${S[suraOf(i)][0]}, verset ${ayaOf(i)}</b><small>Ajouté le ${new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</small></span>
    <button data-play="${i}" class="ic" aria-label="Écouter ce verset">${PLAY}</button><button data-g="${i}">Lire</button><button data-x="${i}" class="ic" aria-label="Retirer des favoris">${STAR}</button></span></li>`).join('')||`<li class="vide"><small>Aucun favori pour l'instant. Pour en ajouter un, garde le doigt appuyé sur un verset.</small></li>`;show()}
$('fb').onclick=()=>{if(sess)return;$('fd').showModal();favs()};$('fdc').onclick=()=>$('fd').close();$('fd').onclick=e=>{if(e.target===$('fd'))$('fd').close()};
$('fl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.x){const i=+b.dataset.x;C.fav=C.fav.filter(f=>f[0]!==i);save();favMark(i);favs()}
  else if(b.dataset.g){const i=+b.dataset.g;$('fd').close();if(cur!==q)await tab(0);stop();await goTo(i);mark(i);setTimeout(()=>{if(!run)mark(-1)},2500)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-play]');if(!b||sess||wait)return;const i=+b.dataset.play;run&&run.a===i&&run.b===i?stop():start(i,i,1)});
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

/* ---------- Récitation ---------- */
const ERR={wrong_word:'Mot incorrect',omitted_word:'Mot oublié',added_word:'Mot en trop',skipped_passage:'Passage sauté',short_vowel:'Voyelle courte à revoir',long_vowel:'Voyelle longue à revoir',vowel_length:'Longueur de la voyelle',missing_shadda:'Shadda manquante',madd_natural:'Madd',tafkheem:'Tafkhim, lettre lourde ou légère',ghunna:'Ghunnah',qalqalah:'Qalqalah',consonant_h_ha:'ه et ح confondus',consonant_ain_hamza:'ع et ء confondus',consonant_sad_sin:'ص et س confondus',consonant_dad_dal:'ض et د confondus',consonant_ta_ta:'ط et ت confondus',consonant_qaf_kaf:'ق et ك confondus',consonant_dhal_zay:'ذ et ز confondus',consonant_tha_sin:'ث et س confondus',consonant_zha_dhal:'ظ et ذ confondus',consonant_kha_ha:'خ et ح confondus',consonant_shin_sin:'ش et س confondus'};
const MEM=['wrong_word','omitted_word','added_word','skipped_passage'];
let sess=null,til=null,mod=null,rend=0,rlast=0,errs=new Map(),done=0,demo=0,rg=0;
const vid=w=>S[w.surah-1][2]+w.ayah-1,wEl=w=>vEl(vid(w),rq)?.querySelector(`i[data-w="${w.word}"]`);
async function passage(){ // sourate vide à partir du verset choisi
  const g=++rg,s=suraOf(C.rv);rend=S[s][2]+S[s][1]-1;errs.clear();done=0;curW=null;log();where(C.rv);
  const p=V[C.rv][0];try{await Promise.all([font(1),font(p)])}catch{$('r2').textContent="La page n'a pas pu se charger.";return}
  if(g!==rg)return;rq.replaceChildren(page(p,C.rv,rend));rlast=p;bars(true);m.scrollTop=0;still();more(p+1);say();
}
async function more(to){to=Math.min(to,V[rend][0]);const g=rg;while(rlast<to){const p=rlast+1;try{await font(p)}catch{return}if(g!==rg||rlast>=p)return;rq.append(page(p,C.rv,rend));rlast=p}}
let AC=null;const ctx=()=>{if(!AC||AC.state==='closed')AC=new AudioContext();AC.resume().catch(()=>{});return AC}; // un seul moteur audio, pour le micro et le signal
function beep(){try{const c=ctx();[[520,0],[390,.13]].forEach(([f,t])=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(0,c.currentTime+t);g.gain.linearRampToValueAtTime(.35,c.currentTime+t+.015);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.16);o.connect(g).connect(c.destination);o.start(c.currentTime+t);o.stop(c.currentTime+t+.18)})}catch{}}
const dans=(p,ms,v)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(v),ms))]);
const TAP=`registerProcessor('mc-tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0]&&i[0][0];if(c){this.b.set(c,this.n);this.n+=c.length;if(this.n>=2048){this.port.postMessage(this.b.slice(0));this.n=0}}return true}})`;
/* Le micro. Sur iPad, le système peut couper le moteur audio au moment où le micro s'ouvre :
   on vérifie donc que le son arrive vraiment, et on relance sinon. */
function ouvreMicro(){
  AS('play-and-record');const c0=ctx(),gum=x=>navigator.mediaDevices.getUserMedia({audio:x}),flux=navigator.mediaDevices?gum({channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}).catch(e=>{if(e.name==='NotAllowedError')throw e;return gum(true)}):Promise.reject(Object.assign(Error('pas de micro'),{name:'NotFoundError'}));
  const M={pousse:null,blocs:0,dernier:0,db:-99,max:-99,hz:0,essais:0,etat:()=>AC?.state};let stream=null,noeuds=[];
  const recu=x=>{M.blocs++;M.dernier=Date.now();let s=0;for(let k=0;k<x.length;k++)s+=x[k]*x[k];M.db=10*Math.log10(s/x.length+1e-12);M.max=Math.max(M.db,M.max-.12);$('mic').style.setProperty('--lv',Math.max(0,Math.min(1,(M.db+58)/40)).toFixed(2));M.pousse?.(x,M.hz)};
  const branche=async c=>{noeuds.forEach(n=>{try{n.disconnect()}catch{}});M.hz=c.sampleRate;const src=c.createMediaStreamSource(stream),mute=c.createGain();mute.gain.value=0;mute.connect(c.destination);let n=null;
    try{if(!c.mcTap){const u=URL.createObjectURL(new Blob([TAP],{type:'application/javascript'}));if(await dans(c.audioWorklet.addModule(u).then(()=>1),3000,0)!==1)throw 0;c.mcTap=true}
      n=new AudioWorkletNode(c,'mc-tap');n.port.onmessage=e=>recu(e.data)}
    catch{n=c.createScriptProcessor(2048,1,1);n.onaudioprocess=e=>recu(e.inputBuffer.getChannelData(0).slice(0));M.secours=true}
    src.connect(n);n.connect(mute);noeuds=[src,n,mute];M.dernier=Date.now()};
  M.relance=async()=>{M.essais++;if(M.essais>1){try{await AC.close()}catch{}AC=null}const c=ctx();await dans(c.resume(),600);await branche(c)};
  M.pret=(async()=>{stream=await flux;stream.getAudioTracks()[0].onended=()=>{M.perdu=true};await dans(c0.resume(),600);if(c0.state!=='running'){try{c0.close()}catch{}AC=null;ctx();await dans(AC.resume(),600)}await branche(AC);return M})();
  M.ferme=()=>{M.pousse=null;noeuds.forEach(n=>{try{n.disconnect()}catch{}});flux.then(x=>x.getTracks().forEach(t=>t.stop()),()=>{});$('mic').style.setProperty('--lv',0);AS('playback')};
  return M;
}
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
const item=(i,w,c,d,sub,k)=>`<li class="${MEM.includes(c)?'mem':'pro'}${k!=null&&C.hist[k][5]?' vu':''}"><span class="w" style="font-family:p${V[i][0]}">${words(i)[w-1]||''}</span><span>${d}<br><small>${sub}</small>`+(k==null?'</span>':`<span class="ac"><button data-play="${i}" class="ic" aria-label="Écouter ce verset">${PLAY}</button><button data-i="${i}">Revoir</button><button data-k="${k}" class="ok" aria-pressed="${!!C.hist[k][5]}">${C.hist[k][5]?'Revu':'Marquer revu'}</button><button data-x="${k}" class="ic" aria-label="Supprimer cette erreur">×</button></span></span>`)+'</li>';
async function log(){ // les plus récentes en haut
  const L=[...errs.values()].reverse(),nv=C.hist.filter(x=>!x[5]).length,n=sess?L.length:nv;$('eb').textContent=n?`Erreurs ${n}`:'Erreurs';
  if($('er').hidden)return;
  await Promise.allSettled([...new Set([...L.map(e=>V[vid(e.location)][0]),...C.hist.map(x=>V[x[0]][0])])].map(font));if($('er').hidden)return;
  $('lh').hidden=$('log').hidden=!sess;$('log').innerHTML=L.map(e=>item(vid(e.location),e.location.word,e.errorClass,why(e),`Verset ${e.location.ayah}`)).join('')||'<li><small>Aucune erreur pour le moment</small></li>';
  const H=C.hist.map((x,k)=>[x,k]).reverse();$('ef').hidden=!C.hist.some(x=>x[5]);
  $('past').innerHTML=H.map(([[i,w,c,d,t],k])=>item(i,w,c,d,`${S[suraOf(i)][0]}, verset ${ayaOf(i)}, le ${new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}`,k)).join('')||'<li><small>Aucune erreur enregistrée. Elles apparaîtront ici après une récitation.</small></li>';show();
}
$('eb').onclick=()=>{const o=$('er').hidden;$('er').hidden=!o;$('eb').setAttribute('aria-expanded',o);log();diag()};
$('er').onclick=e=>{if(sess||wait)return;const b=e.target.closest('button');if(!b)return;
  if(b.dataset.k){const x=C.hist[+b.dataset.k];x[5]=x[5]?0:1;save();log()}
  else if(b.dataset.x){C.hist.splice(+b.dataset.x,1);save();log()}
  else if(b.dataset.i){stop();C.rv=+b.dataset.i;save();$('eb').click();passage()}};
$('ef').onclick=()=>{C.hist=C.hist.filter(x=>!x[5]);save();log()};
let tic=0,mi=null,lag=0,entendu=0,etat='';
function say(t,d){
  $('mic').classList.toggle('rec',!!sess||!!demo);$('mic').classList.toggle('att',wait&&!sess);$('mic').setAttribute('aria-label',sess||demo?'Arrêter':'Réciter');
  const n=errs.size,e=n?`${n} erreur${n>1?'s':''}`:'aucune erreur';
  $('r1').textContent=(t||(demo?'Exemple, pas ta récitation':sess?etat||'Récite, je t\'écoute':done?'Terminé':APP?'Touche le micro et récite':'Voir un exemple'))+' ';
  $('r2').textContent=d||(sess||demo||done?`${done} mots, ${e}`:APP?'':"Ta vraie récitation marchera dans l'app installée");
}
const diag=()=>{$('dg2').textContent=`Version 8. Moteur : ${til?til.model?.tier+' '+til.model?.backend:lp?'en cours':'non chargé'}. Micro : ${mi?`${mi.etat()}, ${mi.hz} Hz, ${mi.blocs} blocs, niveau ${Math.round(mi.db)} dB${mi.secours?', secours':''}, relances ${mi.essais}`:'fermé'}. Retard ${(lag/1000).toFixed(1)} s. ${derr}`};
let derr='';const faute=(o,e)=>{derr=`${o} : ${e?.name||''} ${e?.message||e}`.slice(0,220);console.error(o,e)};
function veille(){ // surveille l'écoute et dit ce qui se passe
  diag();if(!sess||!mi||wait)return;const muet=Date.now()-mi.dernier;
  if(mi.perdu)return stopRec().then(()=>say("Le micro a été coupé",'Touche-le pour reprendre'));
  if(muet>1800){if(mi.essais<3){etat='Je relance le micro';say();mi.dernier=Date.now();return mi.relance().catch(e=>faute('relance',e))}etat="Le micro ne m'envoie aucun son";return say(null,"Ferme complètement l'app, rouvre-la et réessaie")}
  if(mi.db>-50)entendu++;
  if(mi.blocs>70&&mi.max<-62){etat="Je ne t'entends pas";return say(null,"Rapproche-toi de l'iPad")}
  if(lag>6000)etat='Continue, je te rattrape';
  else if(!done&&entendu>24){etat='Je t\'entends, mais je ne reconnais pas le passage';return say(null,`Choisis la sourate en haut et commence au verset ${ayaOf(C.rv)}`)}
  else etat='';say();
}
const need=()=>mod??=import('./tilawa.js').catch(e=>{mod=null;throw e});
let lp=null,wait=false,lockS=null,av=0; // le moteur se charge une fois, puis il est gardé sur l'appareil
const engine=()=>lp??=(async()=>{
  const{createTilawa}=await need();$('pb').hidden=false;av=0;
  til=await createTilawa({telemetry:false,tier:'lite',assetBase:new URL('ecoute/',location).href,onProgress:p=>{av=Math.max(av,p.fraction??0);$('pb').firstElementChild.style.width=av*100+'%';if(cur===rq&&!sess)say(wait?"Attends, l'écoute se prépare":"Je prépare l'écoute",av<.99?`${Math.round(av*100)} %`:'Presque prêt')}});
  C.eng=true;save();
})().catch(e=>{lp=null;faute('moteur',e);throw e}).finally(()=>{$('pb').hidden=true;diag()});
async function stopRec(){
  if(!sess||wait)return;wait=true;clearInterval(tic);const s=sess;mi?.ferme();say("Je termine l'analyse",'Un instant');
  try{await dans(s.end(),8000)}catch(e){faute('fin',e)}s.dispose?.();sess=null;wait=false;lockS?.release?.().catch(()=>{});lockS=null;curW?.classList.remove('cu');etat='';
  if(errs.size){C.hist=[...C.hist,...[...errs.values()].map(e=>[vid(e.location),e.location.word,e.errorClass,why(e),Date.now()])].slice(-100);save()}
  log();say();diag();
}
$('mic').onclick=async()=>{
  if(wait)return;if(demo)return endDemo();if(sess)return stopRec();if(!APP)return runDemo();
  stop();wait=true;derr='';const N=mi=ouvreMicro(); // dans le geste même, sinon l'iPad refuse
  say("Attends, l'écoute se prépare",'');
  const rate=(t,d)=>{N.ferme();sess?.dispose?.();sess=null;wait=false;clearInterval(tic);say(t,d);diag()};
  try{await N.pret}catch(e){faute('micro',e);return e.name==='NotAllowedError'?rate('Le micro est refusé',"Réglages de l'iPad > Apps > Safari > Micro, puis réessaie"):rate("Le micro ne s'est pas ouvert",'Touche-le encore une fois')}
  try{if(!til)await engine()}catch{return rate("L'écoute n'a pas pu se charger",'Vérifie ta connexion et réessaie')}
  if(cur!==rq)return rate();
  try{
    if(done||errs.size)await passage();const s=suraOf(C.rv);
    sess=til.startMemorization({surah:s+1,fromAyah:ayaOf(C.rv),toAyah:S[s][1]},{confirm:{after:'next-word'},pronunciation:C.rt});const moi=sess;
    sess.subscribe(e=>{if(sess===moi)try{onEvent(e)}catch(x){faute('affichage',x)}});
    lag=0;entendu=0;etat='';N.max=-99;N.blocs=0;
    N.pousse=(x,hz)=>{const ms=x.length/hz*1000;lag+=ms;moi.pushAudio(x,hz).then(()=>{lag-=ms},e=>{lag-=ms;if(sess===moi&&e.name!=='SessionEndedError'){faute('analyse',e);rate("L'écoute s'est arrêtée",'Touche le micro pour reprendre')}})};
    wait=false;tic=setInterval(veille,500);say();
    navigator.wakeLock?.request('screen').then(l=>lockS=l).catch(()=>{});
  }catch(e){faute('session',e);rate("L'écoute n'a pas démarré",'Touche le micro encore une fois')}
};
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
    if(APP&&!til)engine().then(()=>{if(!sess&&!wait)say()},()=>{if(!wait)say("L'écoute n'a pas pu se charger",'Touche le micro pour réessayer')})}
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
