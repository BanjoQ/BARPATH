/* BARPATH service worker — offline cache of the application shell.
   Data (programme, logs, videos, analyses) never goes through the service worker:
   it stays in IndexedDB on the device. */
const VERSION = '2.2.0';
const SHELL = 'barpath-shell-' + VERSION;
const ENGINE = 'barpath-engine-mediapipe-pose-0.5.1675469404';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './css/styles.css', './css/motion.css',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-1024.png', './icons/apple-touch-icon.png', './icons/favicon.svg', './icons/favicon-32.png',
  ...['core', 'data', 'calc', 'charts', 'ui', 'views_main', 'views_plan', 'views_log', 'views_analysis', 'views_more', 'views_settings', 'export', 'main'].map(f => './js/' + f + '.js'),
  ...['signal', 'mp4meta', 'videoio', 'bartrack_core', 'bartrack.worker', 'pose', 'biomech', 'scoring', 'knowledge', 'learning', 'coach', 'analysis', 'ui_common', 'views_videos', 'views_player', 'views_lab', 'views_intel', 'exports_motion', 'integration', 'simple'].map(f => './js/motion/' + f + '.js')];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== ENGINE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => {
  // Explicit request from the app: download the pose engine files for offline use
  if (e.data && e.data.type === 'cache-engine') e.waitUntil(caches.open(ENGINE).then(c => c.addAll(e.data.files)).then(() => e.source && e.source.postMessage({ type: 'engine-cached', ok: true })).catch(err => e.source && e.source.postMessage({ type: 'engine-cached', ok: false, error: String(err) })));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/vendor/')) { // large immutable engine files: cache first
    e.respondWith(caches.open(ENGINE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; })))); return; }
  if (e.request.mode === 'navigate') { // network first to pick up updates, cache fallback offline
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(SHELL).then(c => c.put('./index.html', copy)); return r; }).catch(() => caches.match('./index.html'))); return; }
  // stale-while-revalidate for the shell
  e.respondWith(caches.open(SHELL).then(c => c.match(e.request).then(hit => { const net = fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }).catch(() => hit); return hit || net; })));
});
