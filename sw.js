// WoodWave Service Worker — 한 번 열어 두면 인터넷 없이도 열린다 (iPhone·iPad Safari, Android Chrome)
// 버전·파일 목록은 version.js 에 있다.
importScripts('version.js');
const CACHE = self.WW_CACHE;
const ART = self.WW_ART_CACHE;

// 예비용 외부 그림 주소 (앱 안에 못 담은 그림이 있을 때만 쓰인다)
const EXTERNAL_HOSTS = ['mzstatic.com', 'dzcdn.net', 'melon.co.kr', 'coverartarchive.org', 'archive.org'];
// 내려받기 파일(.apk 등)과 서버 전용 주소는 저장하지 않는다
const SKIP = /\/downloads\/|\/__lan$/;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // 하나가 실패해도 나머지는 저장되도록 따로따로
      .then(c => Promise.all(self.WW_SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(err => console.warn('[sw] 저장 실패', u, err)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('woodwave-') && k !== CACHE && k !== ART).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && SKIP.test(url.pathname)) return;
  const external = !sameOrigin && EXTERNAL_HOSTS.some(h => url.hostname === h || url.hostname.endsWith('.' + h));
  if (!sameOrigin && !external) return;

  // 앨범 그림: 저장본이 있으면 그것만 쓴다 (바뀌지 않는 파일)
  if (external || /\/art\/[^/]+\.jpg$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(ART);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }

  // 화면 파일: 저장본을 바로 보여 주고, 연결돼 있으면 뒤에서 새 것으로 바꿔 둔다 (다음에 열 때 반영)
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.origin + url.pathname; // ?mode=... 가 달라도 같은 파일
    const hit = await cache.match(key);
    const fresh = fetch(req)
      .then(res => { if (res && res.ok) cache.put(key, res.clone()).catch(() => {}); return res; })
      .catch(() => null);
    if (hit) { e.waitUntil(fresh); return hit; }
    const res = await fresh;
    return res || new Response('오프라인 상태이고, 이 파일은 아직 저장되지 않았습니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
