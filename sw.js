// Bordbuch Service Worker: App offline verfügbar machen, Kartenkacheln zwischenspeichern
const V='bordbuch-v11';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='bordbuch-tiles').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.hostname.endsWith('tile.openstreetmap.org')){ // Kacheln: Cache zuerst, max. ~2000
    e.respondWith(caches.open('bordbuch-tiles').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);c.put(e.request,r.clone());c.keys().then(k=>{if(k.length>2000)c.delete(k[0])});return r}catch(err){return new Response('',{status:504})}}));return}
  if(e.request.mode==='navigate'){ // Seite: Netz zuerst, offline aus dem Cache
    e.respondWith(fetch(e.request).then(r=>{const rc=r.clone();caches.open(V).then(c=>c.put('./index.html',rc));return r}).catch(()=>caches.match('./index.html')));return}
  e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||u.hostname==='cdnjs.cloudflare.com')){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})));
});
