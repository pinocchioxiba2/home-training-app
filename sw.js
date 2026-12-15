const CACHE_NAME = "homefit-v2";
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(["./","./index.html","./manifest.webmanifest"])));
});
self.addEventListener("activate", event => {
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if(event.request.method!=="GET" || new URL(event.request.url).origin!==self.location.origin) return;
  const isPage=event.request.mode==="navigate" || event.request.destination==="document" || new URL(event.request.url).pathname.endsWith(".html");
  if(isPage){
    event.respondWith((async()=>{
      try {
        const fresh=await fetch(event.request,{cache:"no-store"});
        const copy=fresh.clone();
        caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy));
        return fresh;
      } catch(error) {
        return (await caches.match(event.request)) || (await caches.match("./index.html"));
      }
    })());
  } else {
    event.respondWith((async()=>{
      const cached=await caches.match(event.request);
      if(cached) return cached;
      const response=await fetch(event.request);
      if(response.ok) caches.open(CACHE_NAME).then(cache=>cache.put(event.request,response.clone()));
      return response;
    })());
  }
});