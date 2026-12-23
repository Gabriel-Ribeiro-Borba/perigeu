// Aplicativo instalável e leitura sem internet: a rede vem sempre primeiro; o que foi guardado só aparece se ela falhar.
const C = 'perigeu-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(api|data\/(b|voz))\//.test(u.pathname)) return; // o arquivo da pesquisa e as vozes são grandes demais para guardar
  const fixo = /\/(assets|fonts|vendor)\//.test(u.pathname), chave = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(C); if (fixo) { const g = await c.match(chave); if (g) return g; }
    try { const r = await fetch(e.request, fixo ? {} : { cache: 'no-cache' }); // confere sempre, para não misturar peças de duas versões
      if (r.ok && r.status === 200) c.put(chave, r.clone()).catch(() => {}); return r; }
    catch (err) { const g = await c.match(chave) || (e.request.mode === 'navigate' && await c.match(new URL('./', location).href)); if (g) return g; throw err; }
  })());
});
