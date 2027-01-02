// Keeps a full copy of the app on the phone, so it opens with no signal.
// stamp.js fills in the next two lines. A new version makes phones fetch a new copy.
const VERSION = 'a4882ac7a1';
const FILES = ["app.js","backup.js","charts.js","demo.js","drafts.css","exercise.js","exercises.js","icon.png","index.html","keep.js","library.js","manifest.webmanifest","past.js","plan.js","progress.js","routine.js","rules.js","search.js","sessions.js","stats.js","steel.css","steel.js","style.css","ui.js","updates.js","workout.js"];

const PREFIX = 'gym-tracker-';
const NAME = PREFIX + VERSION;

// Fetches every file before using any, so a phone never mixes old and new.
async function fetchAll() {
  const cache = await caches.open(NAME);
  await Promise.all(FILES.map(async (file) => {
    const answer = await fetch(`${file}?${VERSION}`, { cache: 'reload' });
    if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
    await cache.put(file, answer);
  }));
  await self.skipWaiting();
}

async function removeOld() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== NAME).map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function answer(request) {
  const cache = await caches.open(NAME);
  const file = request.mode === 'navigate' ? 'index.html' : request;
  return (await cache.match(file, { ignoreSearch: true })) ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(fetchAll()));
self.addEventListener('activate', (event) => event.waitUntil(removeOld()));
self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET' && event.request.url.startsWith(self.registration.scope)) event.respondWith(answer(event.request));
});
