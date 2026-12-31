/* Network first, cache as the offline fallback. Updates show up on the next online load. */
const PREFIX = 'cartooncode-';
const CACHE = PREFIX + 'v5'; // raise the number when the file list changes
const FILES = [
  './', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'css/style.css', 'css/mobile.css',
  'js/storage.js', 'js/project-manager.js', 'js/app.js',
  'css/character.css', 'js/character-art.js', 'js/character-manager.js', 'js/character-studio.js',
  'css/scene.css', 'js/scene-assets.js', 'js/scene-renderer.js', 'js/scene-manager.js', 'js/scene-studio.js',
  'css/generator.css', 'js/story.js', 'js/video.js', 'js/generator-ui.js', 'js/backup.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  // Only remove this app's old caches: other sites on the same github.io address share storage.
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response.ok) event.waitUntil(cache.put(request, response.clone()));
      return response;
    } catch (err) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') return cache.match('index.html');
      throw err;
    }
  })());
});
