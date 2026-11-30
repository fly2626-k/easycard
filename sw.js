// 이지카드 사용처 — 오프라인용 (v1.1)
const C = 'ec-v1.1';
const TILE = 'ec-tiles';
const PRE = ['./', 'index.html', 'banner.jpg', 'banner-s.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.allSettled(PRE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== TILE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trimTiles() {
  const c = await caches.open(TILE), ks = await c.keys();
  for (let i = 0; i < ks.length - 400; i++) await c.delete(ks[i]);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // 시트 데이터·구글 폼은 앱이 직접 처리
  if (u.hostname === 'docs.google.com') return;

  // 페이지: 인터넷 우선, 안 되면 저장본
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
    return;
  }

  // 지도 타일: 본 곳만 저장
  if (u.hostname.endsWith('tile.openstreetmap.org')) {
    e.respondWith(caches.open(TILE).then(c => c.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok) { c.put(r, res.clone()); trimTiles(); }
      return res;
    }))));
    return;
  }

  // 그림·글꼴·지도 프로그램: 저장본 우선
  if (u.origin === location.origin || /unpkg\.com|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});
