/* Offline cache for the Daily Rosary app.
   First visit (online): saves the app on the phone. After that it opens from the saved copy,
   even in airplane mode, and quietly fetches any update for the next open.
   Keep this file in the same folder as index.html. */
const CACHE="rosary-offline-v1";
const APP=["./","./index.html"];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP)).then(()=>self.skipWaiting()));
});

self.addEventListener("activate",e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const saved=await cache.match(req,{ignoreSearch:true});
    // fetch the latest copy in the background and keep it for next time
    const fresh=fetch(req).then(res=>{if(res&&res.ok)cache.put(req,res.clone());return res}).catch(()=>null);
    if(saved){e.waitUntil(fresh);return saved}
    return (await fresh)||(await cache.match("./index.html"))||Response.error();
  })());
});
