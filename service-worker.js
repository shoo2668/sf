const CACHE_NAME = 'delivery-sheet-cache-v2.0.18';
const urlsToCache = [
  '/sf/',
  '/sf/index.html',
  '/sf/manifest.json',
  'https://raw.githubusercontent.com/shoo2668/sf/main/icon-192-maskable.png',
  'https://raw.githubusercontent.com/shoo2668/sf/main/icon-512-maskable.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
       // ▼▼▼ [추가 시작: 프리캐시 강화] ▼▼▼
      .then(() => {
        // 핵심 파일들을 추가로 미리 캐싱합니다.
        return caches.open(CACHE_NAME).then(cache => {
          return cache.addAll([
            '/sf/index.html',
            'https://raw.githubusercontent.com/shoo2668/sf/main/icon-192-maskable.png',
            'https://raw.githubusercontent.com/shoo2668/sf/main/icon-512-maskable.png'
          ]);
        });
      })
      // ▲▲▲ [추가 끝] ▲▲▲
  );
  self.skipWaiting();
});

// [수정된 부분] 네트워크 우선 전략
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const isAppFile = request.method === 'GET' && url.origin === self.location.origin && url.pathname.startsWith('/sf/');

  if (!isAppFile) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  // 앱 파일은 주소 뒤의 ?hawb= 등을 떼고 하나로 저장. /sf/ 와 /sf/index.html 은 같은 화면
  const path = url.pathname === '/sf/' ? '/sf/index.html' : url.pathname;
  const key = url.origin + path;

  event.respondWith(
    // no-cache: 브라우저에 저장된 파일을 쓰기 전에 서버에 최신인지 확인
    fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(key, copy)));
        }
        return response;
      })
      // 오프라인: 마지막으로 받은 최신 파일
      .catch(() => caches.match(key))
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
// ▼▼▼ [이 블록을 새로 추가합니다] ▼▼▼
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const data = event.data.payload;
    const title = `[${data.no}번] ${data.location} 배송 완료`;
    const options = {
      body: `이름: ${data.receiverName} (${data.companyName})\n` +
            `주소: ${data.address}\n` +
            `시간: ${data.time}`,
      icon: 'https://raw.githubusercontent.com/shoo2668/sf/main/icon-192-maskable.png', // 알림 아이콘
      badge: 'https://raw.githubusercontent.com/shoo2668/sf/main/noti_icon.png', // 단색 아이콘 (상단 바용)
      vibrate: [200, 100, 200] // 진동 패턴
    };
    event.waitUntil(self.registration.showNotification(title, options));
  }
});
// ▲▲▲ [추가 끝] ▲▲▲