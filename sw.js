// 홈 화면에 설치했을 때 쓰는 서비스 워커. 늘 새 파일을 먼저 받고, 인터넷이 끊겼을 때만 저장해 둔 화면을 보여 준다.
// 공부 기록(Supabase 요청)은 다른 주소라서 여기서 다루거나 저장하지 않는다.
const CACHE = 'study-quest';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  }).catch(async err => { const hit = await caches.match(key); if (hit) return hit; throw err; }));
});
