// Offline support. Online, the network always wins, so updates arrive at once; the copy kept
// here is used when the network is missing or slow.

const CACHE = 'michi-v20';
// The speech model and what runs it (js/hear.js): large, and unchanged by updates.
const VOICE = 'michi-voice';
const RUNTIME = /cdn\.jsdelivr\.net\/npm\/onnxruntime-web@/;
const FOREVER = /cdn\.jsdelivr\.net\/gh\/KanjiVG|www\.gstatic\.com\/firebasejs\/|\/data\/strokes\//;

const SHELL = [
  './', './index.html', './css/app.css', './admin.html', './css/admin.css', './manifest.webmanifest', './icons/icon.svg', './content/course.json', './content/classes.json', './content/accent.json',
  ...['main', 'util', 'kana', 'fsrs', 'db', 'state', 'content', 'srs', 'planner', 'pitch', 'hear', 'hear-model', 'hear-worker', 'sounds', 'ex/heard', 'session', 'placement', 'audio',
    'strokes', 'ui', 'report', 'fluency', 'keep', 'model', 'sentences', 'director', 'config', 'cloud', 'ai', 'admin', 'grading/handwriting', 'ex/render', 'ex/questions', 'ex/pad',
    'art', 'sfx', 'stamps', 'ears', 'life', 'text', 'conjugate', 'lexicon', 'dict', 'maker', 'patterns', 'views/library', 'views/text', 'views/today', 'views/sitting', 'views/course', 'views/progress', 'views/onboarding', 'views/settings',
  ].map(name => `./js/${name}.js`),
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Past the browser's own cache, which may still hold the previous version.
    const addAll = urls => cache.addAll(urls.map(url => new Request(url, { cache: 'reload' })));
    await addAll(SHELL);
    const course = await (await fetch('./content/course.json')).json();
    await addAll([
      ...course.stages.flatMap(s => s.units).map(id => `./content/units/${id}.json`),
      ...course.stages.filter(s => s.file).flatMap(s => [`./content/${s.file}`, `./content/stories/${s.file}`, `./content/drills/${s.file}`]),
      './content/sentences/2.json', './content/sentences/3.json',
      ...[2, 3, 4, 5, 6].map(n => `./content/side/stage${n}.json`),
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE && name !== VOICE) await caches.delete(name);
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const own = new URL(request.url).origin === self.location.origin;
  const network = fetch(request, own ? { cache: 'no-cache' } : undefined).then(response => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  try {
    return await Promise.race([network, new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 3000))]);
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? network;
  }
}

async function cacheFirst(request, name = CACHE) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (RUNTIME.test(request.url)) event.respondWith(cacheFirst(request, VOICE));
  else if (FOREVER.test(request.url)) event.respondWith(cacheFirst(request));
  else if (new URL(request.url).origin === location.origin) event.respondWith(networkFirst(request));
  // Everything else, Google's services included, goes straight to the network.
});
