const CACHE='kumpulan-cp-v14.0.0-tema-pengaturan';
// Naikkan nomor CACHE setiap kali berkas aplikasi (html/js/css) berubah, agar pengguna ditawari pembaruan.
const ASSETS=['./','./index.html','./styles.css','./app.js','./cp-search.js','./cp-worker.js','./cp-extras.js','./cp-export.js','./cp-relations.js','./cp-formatter.js','./manifest.webmanifest','./icons/app.svg','./icons/icon-192.png','./icons/icon-512.png','./data/shards/manifest.json','./data/shards/umum.json','./data/shards/khusus.json','./data/shards/paket.json','./data/shards/paud.json','./data/shards/smk.json'];
self.addEventListener('install',event=>{
 // Tanpa skipWaiting otomatis: versi baru menunggu sampai pengguna memilih "Perbarui sekarang".
 event.waitUntil(caches.open(CACHE).then(async cache=>{for(const url of ASSETS){try{await cache.add(new Request(url,{cache:'reload'}))}catch(e){console.warn('Belum tersedia untuk cache:',url)}}}));
});
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const networkFirst=async(request,timeoutMs)=>{
 const cache=await caches.open(CACHE);
 try{
  const res=await Promise.race([fetch(request),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),timeoutMs))]);
  if(res&&res.ok)cache.put(request,res.clone());
  return res;
 }catch(e){
  const hit=await cache.match(request,{ignoreSearch:true});
  if(hit)return hit;
  throw e;
 }
};
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin)return;
 // Data: ambil yang terbaru bila ada sinyal; jika lambat atau offline, pakai salinan tersimpan.
 if(url.pathname.includes('/data/')){event.respondWith(networkFirst(req,5000));return}
 // Berkas aplikasi: dari cache versi ini (konsisten), cadangan ke jaringan.
 event.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c))}return res}).catch(()=>req.mode==='navigate'?caches.match('./index.html'):Response.error())));
});
