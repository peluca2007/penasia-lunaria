/* Guarda o que já foi lido, para o livro abrir sem internet na mesa. */
const RAIZ = new URL('./', location).pathname;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(RAIZ)) return;
  if (u.pathname.startsWith(RAIZ + 'ficha/')) return;
  const v = u.pathname.startsWith(RAIZ + 'marca/') ? 'marca' : u.searchParams.get('v');
  e.respondWith(v ? guardado(e.request, 'lunaria-' + v) : redePrimeiro(e.request));
});

/* arquivo com versão nunca muda: guardado vale para sempre */
async function guardado(req, nome) {
  const c = await caches.open(nome), g = await c.match(req);
  if (g) return g;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  if (r.ok && nome !== 'lunaria-marca') {
    for (const k of await caches.keys()) if (/^lunaria-/.test(k) && k !== nome && !/-(base|marca)$/.test(k)) caches.delete(k);
  }
  return r;
}

async function redePrimeiro(req) {
  const c = await caches.open('lunaria-base');
  try {
    const r = await fetch(req);
    if (r.ok) c.put(req, r.clone());
    return r;
  } catch (erro) {
    const g = await c.match(req, { ignoreSearch: true });
    if (g) return g;
    throw erro;
  }
}
