/* Guarda solo los archivos de la app para abrir sin conexión. Nunca datos ni correos. */
const C='mf-13',F=['./','index.html','style.css','vista.js','config.js','lector.js','excel.js','correo.js','app.js','manifest.webmanifest','icons/192.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('mf-')&&k!==C)await caches.delete(k);await clients.claim()})()));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.search)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!r.redirected){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(async()=>await caches.match(e.request)||(e.request.mode==='navigate'?caches.match('index.html'):Response.error())))});
