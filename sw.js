// 앱 파일을 바꾸면 C(캐시 이름)의 숫자를 올려야 설치된 폰에도 새 버전이 퍼집니다.
const C='club-v11';
const FILES=['./','./index.html','./manifest.json?v=dabo','./icon-192.png?v=dabo','./icon-512.png?v=dabo','./apple-touch-icon.png?v=dabo','./lions354c-logo.png','./lions354c-symbol.png','./district/volunteer-banner.jpg'];
const FB='https://www.gstatic.com/firebasejs/';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=e.request.url,same=new URL(u).origin===location.origin;
  // Firebase 서버 통신(로그인·데이터)은 건드리지 않고, 앱 파일과 Firebase SDK 파일만 캐시
  if(!same&&!u.startsWith(FB))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request).then(r=>r||(same?caches.match('./index.html'):Response.error()))));
});
