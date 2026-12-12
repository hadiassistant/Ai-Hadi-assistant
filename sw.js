const CACHE='hadi-assistant-1797100516263';
const SHELL=['/','/index.html','/app.js','/manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(u=>fetch(u,{cache:'no-store'}).then(r=>r&&r.ok?c.put(u,r):null)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(cl=>cl.postMessage({type:'SW_UPDATED'})))));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/auth/'))return;
  if(e.request.mode==='navigate'||u.pathname==='/app.js'||u.pathname==='/index.html'||u.pathname==='/manifest.webmanifest'||u.pathname==='/'){
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r&&r.status===200){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request.mode==='navigate'?'/index.html':e.request,c));}return r;}).catch(()=>caches.match(e.request.mode==='navigate'?'/index.html':e.request)));
    return;
  }
  e.respondWith(fetch(e.request).then(r=>{if(r&&r.status===200){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request)));
});