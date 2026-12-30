importScripts('./catalog.js')

// Stage updates without disrupting an open game or dropping previously saved titles.
self.addEventListener('install', event => event.waitUntil((async () => {
  const previous = (await caches.keys()).filter(key => key.startsWith(cachePrefix) && key !== cacheName)
  // A player can save another game while this worker waits to activate.
  // On upgrades, include all eight small modules so those late saves survive.
  const keep = previous.length ? games.map(game => gameFile(game.id)) : []
  const cache = await caches.open(cacheName)
  await cache.addAll([...shell, ...keep].map(path => new Request(path, { cache: 'reload' })))
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key)
  }
  await self.clients.claim()
})()))

const base = self.registration.scope
const allowed = new Set([...shell, ...games.map(g => gameFile(g.id))].map(path => new URL(path, base).href))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  const path = url.href === base ? new URL('index.html', base).href : url.href
  if (!allowed.has(path)) return
  // An unsaved game can be selected in airplane mode. Give the loader a
  // failed response instead of rejecting the worker's fetch event in WebKit.
  event.respondWith(caches.match(path, { cacheName }).then(hit =>
    hit || fetch(request).catch(() => new Response('Unavailable offline', { status: 503 }))
  ))
})
