// OFFbricks – service worker (funciona offline e guarda as imagens dos sets)
const CACHE='offsets-V8.8.2';
const SHELL=['./','index.html','spares.html','cores.html','catalogo.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','logo-off.png','logo-offbricks.png','logo-offbricks-claro.png','pecas.json','idiomas.js','idiomas-dic.js','bricklink.js','instrucoes.html','parts.html'];
// cache das fotos com limite: guarda no máximo IMG_MAX fotos e apaga as mais antigas
const IMG_MAX=1500;let trimN=0;
async function trimImg(c){if(++trimN%25)return;try{const k=await c.keys();for(let i=0;i<k.length-IMG_MAX;i++)await c.delete(k[i])}catch(e){}}
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!=='offsets-img').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.pathname.includes('/api/')||u.pathname.endsWith('version.json'))return; // sempre pela rede
  if(u.hostname.endsWith('rebrickable.com')){ // imagens dos sets: cache primeiro
    e.respondWith(caches.open('offsets-img').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      const r=await fetch(e.request);if(r.ok||r.type==='opaque'){await c.put(e.request,r.clone());trimImg(c)}return r;}));
    return;
  }
  if(u.origin===location.origin){ // app: rede primeiro, cache se offline
    e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
  }
});
