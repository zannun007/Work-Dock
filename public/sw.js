/*
 * Workdock offline cache.
 * Install caches the app shell and the hashed build files, so the app opens
 * with no network after the first successful load.
 * Bump CACHE when the release changes.
 */
const CACHE = 'workdock-shell-v6'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png']

async function precache() {
  const cache = await caches.open(CACHE)
  await cache.addAll(SHELL)

  // The build file names change on each release, so read them from the page.
  try {
    const response = await fetch('/index.html', { cache: 'reload' })
    const html = await response.text()
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1])
    await Promise.all(assets.map((url) => cache.add(url).catch(() => undefined)))
  } catch {
    // A failed precache must not block the install.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function cachedResponse(request) {
  const cache = await caches.open(CACHE)
  // Match by URL text: a Request match also compares Vary headers, which
  // differ between a page load and a script tag fetch.
  return (await cache.match(request.url)) ?? (await cache.match('/index.html'))
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          void caches.open(CACHE).then((cache) => cache.put('/index.html', copy))
          return response
        })
        .catch(() => cachedResponse(request)),
    )
    return
  }

  event.respondWith(
    caches.match(request.url).then((cached) => {
      if (cached) return cached
      return fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE).then((cache) => cache.put(request.url, copy))
          }
          return response
        })
        .catch(() => cachedResponse(request))
    }),
  )
})
