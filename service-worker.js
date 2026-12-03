/* NecroScroll: public assets only. Personal documents never enter this cache. */
const CACHE="necroscroll-3b3fe08f76cc",PREFIX="necroscroll-";
const FILES=[
  "ATTRIBUTION.md",
  "MEDIA_REVIEW.json",
  "codex/app.js",
  "codex/index.html",
  "codex/style.css",
  "icon.svg",
  "index.html",
  "manifest.webmanifest",
  "necroscroll/app.js",
  "necroscroll/backup.js",
  "necroscroll/keepsake.js",
  "necroscroll/letters.js",
  "necroscroll/assets/audio/chapter-open.ogg",
  "necroscroll/assets/audio/light-low.ogg",
  "necroscroll/assets/audio/memory-gone.ogg",
  "necroscroll/assets/audio/memory-return.ogg",
  "necroscroll/assets/audio/page-turn.ogg",
  "necroscroll/assets/chapter2-1.png",
  "necroscroll/assets/chapter2-2.png",
  "necroscroll/assets/chapter2-3.png",
  "necroscroll/assets/chapter2-4.png",
  "necroscroll/assets/chapter2-5.png",
  "necroscroll/assets/chapter2-6.png",
  "necroscroll/assets/chapter2-7.png",
  "necroscroll/index.html",
  "necroscroll/polish.css",
  "necroscroll/reader-notes.js",
  "necroscroll/route-compare.js",
  "necroscroll/route-transcript.js",
  "necroscroll/sample-comparison.js",
  "necroscroll/story.js",
  "necroscroll/style.css",
  "package.json",
  "shared/audio-cues.js",
  "shared/base.css",
  "shared/bestiary.js",
  "shared/common.js",
  "shared/product-ui/bootstrap.js",
  "shared/product-ui/image-previews.js",
  "shared/product-ui/interactions.js",
  "shared/product-ui/state.js",
  "shared/product-ui/ui.css",
  "shared/product-ui/vendor/glisse/spring.js"
];
const allowed=new Set(FILES.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...allowed]))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==new URL(self.registration.scope).origin||url.search)return;
 if(url.pathname.endsWith('/'))url.pathname+='index.html';
 if(!allowed.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),saved=await cache.match(url.href);
  const refresh=async()=>{const response=await fetch(url.href);if(response.ok&&response.type!=='opaque')await cache.put(url.href,response.clone());return response;};
  if(saved){if(/\.(?:avif|webp|png|jpg|jpeg|svg)$/.test(url.pathname))event.waitUntil(refresh().catch(()=>{}));return saved;}
  return refresh();
 })());
});
