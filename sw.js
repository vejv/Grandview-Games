// Lets the game open and play without a connection. It keeps two things on the phone:
// 1. The pictures, so they're fetched once and not again until one changes. The number after ?v= in a picture's address is the start of its SHA-256 (see tools/stamp.js).
//    One that doesn't match, such as an old copy sent while an update is going out, is shown but not kept.
// 2. A whole copy of the page and its code. Nobody can get stuck on an old version: the site is always asked first, and the copy only opens when the site doesn't answer.
//    The copy is made all at once and only used all together, so two versions never mix. Its files have &kept at the end of their addresses, and those always come from the copy.
const BOX = 'grandview-pictures', COPY = 'grandview-page-', HOME = new URL('./', location.href).href, SLOW = 5000;      // SLOW: how long the site gets to answer
const number = u => { u = new URL(u); return u.origin === location.origin && /\/img\/[\w/-]+\.webp$/.test(u.pathname) ? /^\?v=([0-9a-f]{8})$/.exec(u.search)?.[1] : null };
async function put(url, res) {
  const data = await res.clone().arrayBuffer(), sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data)).slice(0, 4)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (sum === number(url)) await (await caches.open(BOX)).put(url, res);
}
async function give(e) {
  const url = e.request.url; try { const was = await (await caches.open(BOX)).match(url); if (was) return was } catch {}
  const res = await fetch(e.request); if (res.ok) e.waitUntil(put(url, res.clone()).catch(() => {})); return res;
}

// ---- the copy of the page ----
// the copies here, newest first. The page itself goes in last, so one without it was never finished
const copies = async () => { const l = []; for (const k of (await caches.keys()).filter(k => k.startsWith(COPY)).sort().reverse()) { const box = await caches.open(k); if (await box.match(HOME)) l.push([k, box]) } return l };
const kept = async (url, o) => { for (const [, box] of await copies()) { const r = await box.match(url, o); if (r) return r } };
// the site's answer, or nothing when it fails or takes too long
const site = (req, ms) => Promise.race([fetch(req).catch(() => null), new Promise(ok => setTimeout(ok, ms, null))]);
async function page(e) {
  const now = fetch(e.request), res = await Promise.race([now.catch(() => null), new Promise(ok => setTimeout(ok, SLOW, null))]);
  if (res && res.status < 500) return res;
  return await kept(HOME) || res || now;
}
const fromCopy = async e => await kept(e.request.url.replace('&kept', '')) || fetch(e.request);
// the title and other pictures without a number of their own
const plain = async e => { const was = await kept(e.request.url, { ignoreSearch: true }); return was ? await site(e.request, SLOW).then(r => r?.ok ? r : was) : fetch(e.request) };
// Firebase's code and the lettering come from Google. Their addresses never change what they hold, so the copy will do
const google = async e => await kept(e.request.url) || fetch(e.request);

const get = async url => { const r = await fetch(url, url.startsWith(location.origin) ? { cache: 'no-cache' } : { mode: 'cors', credentials: 'omit' }); if (!r.ok) throw new Error(url); return r };
// Makes a new copy when the page has changed. Right after an update the site can still send an old file, so a copy made then is made once more later. So is one without the lettering, which some browsers block. more: Firebase's code.
// Returns the version the newest copy has
let making = Promise.resolve();
const copy = more => making = making.catch(() => {}).then(async () => {
  const res = await get(HOME), html = await res.text(), v = /game\.js\?v=(\d+)/.exec(html)?.[1], [last] = await copies(), old = last && await last[1].match(HOME); if (!v) throw new Error('not the game');
  const mark = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(html + more)))].slice(0, 8).join('.'), fresh = Date.now() - Date.parse(res.headers.get('last-modified') || 0) < 9e5;
  if (old?.headers.get('x-mark') === mark + false || fresh && old?.headers.get('x-mark') === mark + true) return v;
  const name = COPY + Date.now(), box = await caches.open(name);
  try {
    const list = [...new Set([...[...html.matchAll(/<(?:script|link)\b[^>]*>/g)].filter(m => !m[0].includes('preconnect')).map(m => /(?:src|href)="([^"]+)"/.exec(m[0])?.[1]).filter(Boolean).map(u => new URL(u.replace(/&amp;/g, '&'), HOME).href), ...more])], done = new Set(); let whole = true;
    const one = async url => {
      if (done.has(url)) return; done.add(url); let r; try { r = await get(url) } catch (e) { if (/^https:\/\/fonts\./.test(url)) return void (whole = false); throw e } const css = /css/.test(r.headers.get('content-type')) && await r.clone().text(); await box.put(url, r);
      if (css) for (const m of css.matchAll(/url\(['"]?([^'")]+)/g)) if (!m[1].startsWith('data:')) list.push(new URL(m[1], url).href);
    };
    while (list.length) await Promise.all(list.splice(0, 8).map(one));
    if (await (await get(HOME)).text() !== html) throw new Error('an update came in between');
    await box.put(HOME, new Response(html.replace(/\?v=\d+(?=")/g, '$&&kept'), { headers: { 'content-type': 'text/html; charset=utf-8', 'x-mark': mark + (fresh || !whole) } }));
  } catch (e) { await caches.delete(name); throw e }
  // the one before stays until the next time, for a page that's still opening from it
  const keep = (await copies()).slice(0, 2).map(([k]) => k); for (const k of await caches.keys()) if (k.startsWith(COPY) && !keep.includes(k)) await caches.delete(k);
  return v;
});

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (number(r.url)) return e.respondWith(give(e));
  if (r.mode === 'navigate') { if (u.origin + u.pathname === HOME || u.origin + u.pathname === HOME + 'index.html') e.respondWith(page(e)); return }
  if (u.origin === location.origin) { if (u.search.endsWith('&kept')) e.respondWith(fromCopy(e)); else if (u.pathname.includes('/img/')) e.respondWith(plain(e)) }
  else if (u.host === 'www.gstatic.com' || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') e.respondWith(google(e));
});
// from the game: v, its version, use, every picture it has now, have, those it has fetched, and more, the code it loads from elsewhere
self.addEventListener('message', e => {
  const { v, use, have, more } = e.data || {}; if (!Array.isArray(use) || !Array.isArray(have) || !use.length) return;
  e.waitUntil((async () => {
    // pictures only go once the copy is of the same version as the page that doesn't need them any more
    const same = await copy(Array.isArray(more) ? more : []).then(n => n === v, () => false), box = await caches.open(BOX), was = (await box.keys()).map(r => r.url);
    if (same) for (const u of was) if (!use.includes(u)) await box.delete(u);
    for (const u of have) if (number(u) && !was.includes(u)) try { const r = await fetch(u); if (r.ok) await put(u, r) } catch {}
  })());
});
