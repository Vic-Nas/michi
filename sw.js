// Offline support. The app's own files are served from the copy kept here, as one set that belongs
// together. A new version is fetched as a whole in the background and then takes the old one's
// place, so a slow or broken connection never mixes two versions and never delays the start.

// Written by tools/stamp.py from the files themselves: run it before publishing.
const CACHE = 'michi-4bbe9532e7';
// The speech model and what runs it (js/hear.js): large, and unchanged by updates.
const VOICE = 'michi-voice';
// Things with a version in their own address, and the dictionary. Kept through updates.
const LIBRARY = 'michi-library';
const DICTIONARY = 'michi-dictionary-1';
const KEEP = [VOICE, LIBRARY, DICTIONARY];
const RUNTIME = /cdn\.jsdelivr\.net\/npm\/onnxruntime-web@/;
const FOREVER = /www\.gstatic\.com\/firebasejs\//;

const SHELL = [
  './', './index.html', './css/app.css', './admin.html', './css/admin.css', './manifest.webmanifest', './icons/icon.svg', './content/course.json', './content/classes.json', './content/accent.json', './content/strokes.json',
  ...['main', 'util', 'kana', 'fsrs', 'db', 'state', 'content', 'srs', 'planner', 'pitch', 'hear', 'hear-model', 'hear-worker', 'sounds', 'ex/heard', 'session', 'placement', 'audio',
    'strokes', 'ui', 'report', 'fluency', 'keep', 'model', 'doubts', 'sentences', 'director', 'config', 'cloud', 'ai', 'admin', 'grading/handwriting', 'ex/render', 'ex/questions', 'ex/pad',
    'art', 'sfx', 'stamps', 'ears', 'life', 'text', 'conjugate', 'lexicon', 'dict', 'maker', 'patterns', 'views/library', 'views/text', 'views/today', 'views/sitting', 'views/course', 'views/progress', 'views/onboarding', 'views/settings', 'views/about',
  ].map(name => `./js/${name}.js`),
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Past the browser's own cache, which may still hold the previous version.
    const fresh = url => new Request(url, { cache: 'reload' });
    await cache.addAll(SHELL.map(fresh));
    const course = await (await cache.match('./content/course.json')).json();
    await cache.addAll([
      ...course.stages.flatMap(s => s.units).map(id => `./content/units/${id}.json`),
      ...course.stages.filter(s => s.file).flatMap(s => [`./content/${s.file}`, `./content/stories/${s.file}`, `./content/drills/${s.file}`]),
      './content/sentences/2.json', './content/sentences/3.json',
      ...[2, 3, 4, 5, 6].map(n => `./content/side/stage${n}.json`),
    ].map(fresh));
    // What the previous version had picked up along the way (later sentence banks) stays at hand too.
    for (const request of await extras(cache)) await cache.add(fresh(request.url)).catch(() => {});
    await self.skipWaiting();
  })());
});

async function extras(cache) {
  const found = new Map();
  for (const name of await caches.keys()) {
    if (name === CACHE || KEEP.includes(name)) continue;
    for (const request of await (await caches.open(name)).keys()) {
      const url = new URL(request.url);
      if (url.origin === location.origin && url.pathname.includes('/content/') && !isDictionary(url) && !(await cache.match(request))) found.set(request.url, request);
    }
  }
  return [...found.values()];
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('michi-') && name !== CACHE && !KEEP.includes(name)) await caches.delete(name);
    await self.clients.claim();
  })());
});

const isDictionary = url => url.pathname.includes('/content/dict/') && !url.pathname.endsWith('/common.json');

async function cacheFirst(request, name = CACHE, options) {
  const cache = await caches.open(name);
  const hit = await cache.match(request, options);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (RUNTIME.test(request.url)) event.respondWith(cacheFirst(request, VOICE));
  else if (FOREVER.test(request.url)) event.respondWith(cacheFirst(request, LIBRARY));
  else if (url.origin === location.origin && url.href.startsWith(self.registration.scope)) {
    if (isDictionary(url)) event.respondWith(cacheFirst(request, DICTIONARY));
    // The pages used for testing are not part of the app and always come from the server.
    else if (!/tests\.(html|js)$|\/tools\//.test(url.pathname)) event.respondWith(cacheFirst(request, CACHE, { ignoreSearch: true }));
  }
  // Everything else, Google's services included, goes straight to the network.
});
