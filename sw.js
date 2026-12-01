const CACHE='kumpulan-cp-v8.0.0-modular';
const ASSETS=['./','./index.html','./styles.css','./app.js','./cp-relations.js','./cp-formatter.js','./manifest.webmanifest','./icons/app.svg','./icons/icon-192.png','./icons/icon-512.png','./data/cp.json'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(async cache=>{for(const url of ASSETS){try{await cache.add(url)}catch(e){console.warn('Belum tersedia untuk cache:',url)}}}));self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(res=>{if(res.ok){const clone=res.clone();caches.open(CACHE).then(c=>c.put(event.request,clone))}return res})))})
