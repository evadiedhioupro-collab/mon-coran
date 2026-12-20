// Pages du mushaf et moteur d'écoute : copie locale d'abord. Le reste : internet d'abord pour recevoir les mises à jour, copie locale sinon.
const APPC='coran-app-1',PAGES='coran-pages-2',ENG='coran-ecoute-2';
const BASE=['./','index.html','app.js','data.js','names.woff2','tilawa.js','manifest.webmanifest','icone-180.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(APPC).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('coran-ecoute-1')])));
const first=async(n,r)=>{const c=await caches.open(n),h=await c.match(r,{ignoreVary:true});if(h)return h;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x};
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.origin!==location.origin)return;
  if(u.pathname.includes('/ecoute/'))return u.pathname.includes('/runtime/')?e.respondWith(first(ENG,r)):undefined; // le modèle est déjà gardé par le moteur
  if(/\/f\/p\d+\.woff2$/.test(u.pathname))return e.respondWith(first(PAGES,r).catch(async x=>{const h=await caches.match(r,{ignoreSearch:true});if(h)return h;throw x}));
  e.respondWith((async()=>{const c=await caches.open(APPC);try{const a=new AbortController(),t=setTimeout(()=>a.abort(),4000),x=await fetch(r,{signal:a.signal,cache:'no-cache'});clearTimeout(t);if(x.ok)c.put(r,x.clone());return x}catch{return(await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?c.match('./'):Response.error())}})());
});
