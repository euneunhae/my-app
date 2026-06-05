/* =============================================
   K팝 퀴즈 - Service Worker
   전략: Cache First (오프라인 우선)
   ============================================= */

const CACHE_NAME = 'kpop-quiz-v1';

/* 앱 실행에 필요한 핵심 파일 목록 */
const PRECACHE_URLS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

/* ── install: 핵심 파일 선(先)캐시 ── */
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(PRECACHE_URLS);
    })
  );
  /* 새 SW가 즉시 활성화되도록 대기 스킵 */
  self.skipWaiting();
});

/* ── activate: 오래된 캐시 정리 ── */
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames
          .filter(function(name) { return name !== CACHE_NAME; })
          .map(function(name)   { return caches.delete(name); })
      );
    })
  );
  /* 모든 클라이언트를 즉시 제어 */
  self.clients.claim();
});

/* ── fetch: Cache First → Network Fallback ── */
self.addEventListener('fetch', function(event) {
  /* 구글 폰트 등 외부 요청은 Network First로 처리 */
  if (!event.request.url.startsWith(self.location.origin)) {
    event.respondWith(
      fetch(event.request).catch(function() {
        return caches.match(event.request);
      })
    );
    return;
  }

  /* 로컬 파일: 캐시 우선, 없으면 네트워크 후 캐시 저장 */
  event.respondWith(
    caches.match(event.request).then(function(cached) {
      if (cached) return cached;

      return fetch(event.request).then(function(response) {
        /* 유효한 응답만 캐시에 저장 */
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }
        var toCache = response.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(event.request, toCache);
        });
        return response;
      });
    })
  );
});
