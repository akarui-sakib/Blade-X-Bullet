const version = 'blade-phone-BUILD_VERSION'
const files = ['/', '/manifest.webmanifest', '/icon192.png', '/icon512.png']
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith('blade-phone-') && k !== version)
          await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url),
    path = u.pathname === '/index.html' ? '/' : u.pathname
  if (
    u.origin === location.origin &&
    e.request.method === 'GET' &&
    files.includes(path)
  )
    e.respondWith(
      caches
        .open(version)
        .then((c) => c.match(path))
        .then((r) => r || fetch(e.request)),
    )
})
