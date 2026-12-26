// 서비스 워커: 앱 화면 파일을 휴대폰에 두어 인터넷이 없어도 앱이 켜지게 한다.
// 빌드할 때 vite.config.js 가 __FILES__ 와 __VERSION__ 을 채워 dist/sw.js 로 만든다.
// 내역은 다루지 않는다(내역 사본은 cache.js). 시트와의 통신도 그대로 지나가게 둔다.
const PREFIX = 'family-ledger-'
const CACHE = PREFIX + 'aef1a4929177'
const FILES = ["apple-touch-icon.png","assets/banksaladFile-DovUrwjJ.js","assets/index-C5buJVMe.js","assets/index-CRB1A-Zm.css","favicon.svg","icon-192.png","icon-512.png","icon-maskable-512.png","./","manifest.webmanifest"]

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

// 옛 버전만 지운다. 같은 주소를 쓰는 다른 앱(할일 앱)의 것은 건드리지 않는다
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// 첫 화면은 새것을 먼저 받아 본다. 3초 안에 못 받으면 휴대폰에 둔 것을 쓴다
async function page(request) {
  const saved = async () => (await caches.open(CACHE)).match('./', { ignoreVary: true })
  // 올린 곳(GitHub Pages)이 첫 화면을 10분 동안 옛것으로 쓰게 하므로, 새것이 있는지 매번 물어본다
  const fresh = fetch(request.url, { cache: 'no-cache' })
  fresh.catch(() => {})
  try {
    const slow = new Promise((resolve) => setTimeout(resolve, 3000))
    const res = await Promise.race([fresh, slow])
    if (res?.ok) return res
    return (await saved()) ?? fresh
  } catch {
    return (await saved()) ?? Response.error()
  }
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  if (request.mode === 'navigate') e.respondWith(page(request))
  else e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(request, { ignoreVary: true })) ?? fetch(request)))
})
