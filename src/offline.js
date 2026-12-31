// Vite injects the hashed build inventory. Never intercept GitHub, API, or media requests.
const shell = __ROOTED_FILES__;
const version = 'rooted-shell-' + __ROOTED_VERSION__;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names
    .filter(name => name.startsWith('rooted-shell-') && name !== version)
    .map(name => caches.delete(name)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(fetch(request).catch(() => caches.open(version).then(cache => cache.match('/'))));
  } else if (shell.includes(url.pathname) && url.pathname !== '/') {
    event.respondWith(caches.open(version).then(async cache => (await cache.match(url.pathname)) || fetch(request)));
  }
});
