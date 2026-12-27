// Keeps the app on this device, so it opens without internet. FILES comes from build.mjs: every file with a short sum of what is in it.
const FILES = __FILES__, KEPT = 'resume-files', HOME = './', key = f => `${f}?${FILES[f]}`, at = new Map(Object.keys(FILES).map(f => [new URL(f, registration.scope).href, f]))
const kept = async f => (await caches.open(KEPT)).match(key(f))
// Only what changed is fetched, and asked for anew: a picture the browser still holds from yesterday could be the old one. The version that is open keeps its own files until its last tab is closed.
addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(KEPT); await Promise.all(Object.keys(FILES).map(async f => { if (await c.match(key(f))) return; const r = await fetch(f, { cache: f === HOME ? 'reload' : 'no-cache' }); if (!r.ok || r.redirected) throw Error(f); await c.put(key(f), r) }))
})()))
addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(KEPT), ours = new Set(Object.keys(FILES).map(f => new URL(key(f), registration.scope).href)); for (const r of await c.keys()) if (!ours.has(r.url)) await c.delete(r); await clients.claim() })()))
addEventListener('fetch', e => {
  const { request: r } = e; if (r.method !== 'GET') return; const u = new URL(r.url); u.search = u.hash = ''
  // The page itself: the newest one when the internet answers within three seconds, else the kept one.
  if (r.mode === 'navigate') { if (at.get(u.href) !== HOME) return e.respondWith(fetch(r).catch(() => Response.redirect(registration.scope))); return e.respondWith((async () => { const net = fetch(r).then(x => x.ok ? x : null, () => null), first = await Promise.race([net, new Promise(f => setTimeout(f, 3000))]); return first ?? await kept(HOME) ?? await net ?? Response.error() })()) }
  const f = at.get(u.href); if (f) e.respondWith(kept(f).then(x => x ?? fetch(r)))
})
