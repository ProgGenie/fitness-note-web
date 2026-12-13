const nameOfCache='fitness-note-web-5'
const root=self.registration.scope
self.addEventListener('install',event=>event.waitUntil(
  caches.open(nameOfCache).then(cache=>cache.addAll(['./','./index.html','./icon.png','./manifest.webmanifest','./catalog.js','./energy.js','./app.js','./training.js','./online.js','./camera.js','./vision.mjs','./vendor/lucide.min.js','./assets/vision_bundle.mjs','./assets/equipment.tflite','./assets/pose.task',...['','_nosimd'].flatMap(s=>['js','wasm'].map(ext=>'./assets/wasm/vision_wasm'+s+'_internal.'+ext))]))
))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(root))return
  event.respondWith(caches.open(nameOfCache).then(async cache=>{
    const hit=await cache.match(req)
    if(hit && req.url.startsWith(root+'assets/'))return hit
    try{
      const res=await fetch(req)
      if(hit && res.ok)await cache.put(req,res.clone())
      return res
    }catch(error){if(hit)return hit;throw error}
  }))
})
