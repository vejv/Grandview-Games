// Keeps the game's pictures on the phone, so they're fetched once and not again until one changes. Only pictures: the page and its code always come from the site, so nobody can get stuck on an old version.
// The number after ?v= in a picture's address is the start of its SHA-256 (see tools/stamp.js). One that doesn't match, such as an old copy sent while an update is going out, is shown but not kept.
const BOX = 'grandview-pictures';
const number = u => { u = new URL(u); return u.origin === location.origin && /\/img\/[\w/-]+\.webp$/.test(u.pathname) ? /^\?v=([0-9a-f]{8})$/.exec(u.search)?.[1] : null };
async function put(url, res) {
  const data = await res.clone().arrayBuffer(), sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data)).slice(0, 4)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (sum === number(url)) await (await caches.open(BOX)).put(url, res);
}
async function give(e) {
  const url = e.request.url; try { const was = await (await caches.open(BOX)).match(url); if (was) return was } catch {}
  const res = await fetch(e.request); if (res.ok) e.waitUntil(put(url, res.clone()).catch(() => {})); return res;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && number(e.request.url)) e.respondWith(give(e)) });
// from the game: use, every picture it has now, and have, those it has fetched
self.addEventListener('message', e => {
  const { use, have } = e.data || {}; if (!Array.isArray(use) || !Array.isArray(have) || !use.length) return;
  e.waitUntil((async () => {
    const box = await caches.open(BOX), was = (await box.keys()).map(r => r.url); for (const u of was) if (!use.includes(u)) await box.delete(u);
    for (const u of have) if (number(u) && !was.includes(u)) try { const r = await fetch(u); if (r.ok) await put(u, r) } catch {}
  })());
});
