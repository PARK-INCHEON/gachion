// 앱 파일을 바꾸면 C(캐시 이름)의 숫자를 올려야 설치된 폰에도 새 버전이 퍼집니다.
const C='club-v18';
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

self.addEventListener('notificationclick',e=>{
  if(!e.notification.tag.startsWith('approval-')&&e.notification.title!=='다보 라이온스 · 푸시 테스트')return;
  e.stopImmediatePropagation();
  e.notification.close();
  const approvalUrl=new URL('#approve',self.registration.scope).href;
  e.waitUntil((async ()=>{
    const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const page=pages.find(client=>client.url.startsWith(self.registration.scope));
    if(page){
      const destination=page.url===approvalUrl?page:await page.navigate(approvalUrl).catch(()=>null);
      if(destination)return destination.focus();
    }
    return self.clients.openWindow(approvalUrl);
  })());
});

// FCM displays background notifications on devices that opted in.
try {
  importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:"AIzaSyA7U_3SBHTGgenuz6JY5A7ZhdFYxn_vKFI",authDomain:"lionsclub-app-4e6e2.firebaseapp.com",projectId:"lionsclub-app-4e6e2",storageBucket:"lionsclub-app-4e6e2.firebasestorage.app",messagingSenderId:"674201135057",appId:"1:674201135057:web:0e3c8af4a54eb8cd7d22f0"});
  firebase.messaging();
} catch {
  // Offline caching still works on browsers without Firebase Messaging support.
}
