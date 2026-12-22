// Fonte dos dados: servidor ao vivo (/api) quando existe; senão, a edição salva em /data.
const get = async (u, ms = 12000) => { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.json(); };
export const D = { live: false, world: null, geo: null, byId: {}, flags: null, editorial: null, ai: false };
export const now = () => D.live ? Date.now() / 1000 : D.world.gen;      // referência dos filtros de tempo
const cache = new Map(), packs = new Map();
// na edição salva, os países vêm em 24 pacotes (ver scripts/snapshot.mjs)
async function packed(id) { const k = D.geo.list.findIndex(c => c.id === id) % 24; if (!packs.has(k)) packs.set(k, get(`data/c/${k}.json`, 30000)); try { return (await packs.get(k))[id]; } catch (e) { packs.delete(k); throw e; } }

export async function boot() {
  const [geo, flags] = await Promise.all([get('data/countries.json'), get('data/flags.json')]);
  D.geo = geo; D.flags = flags; geo.list.forEach(c => D.byId[c.id] = c); geo.blocById = Object.fromEntries(geo.blocs.map(b => [b.id, b]));
  try { D.world = await get('api/world', 4000); D.live = true; } catch { D.world = await get('data/world.json'); }
  D.editorial = await get('data/editorial.json').catch(() => null);
  if (D.editorial && now() - D.editorial.gen > 40 * 3600) D.editorial = null;
}
export async function country(id, fresh) {
  const c = cache.get(id); if (c && !fresh && (!D.live || Date.now() - c.at < 9e4)) return c.d;
  const d = D.live ? await get(`api/country/${id}${fresh ? '?fresh=1' : ''}`, 20000) : await packed(id); cache.set(id, { d, at: Date.now() }); return d;
}
/** Avisos em tempo real do servidor. */
export function listen(cb) {
  if (!D.live) return; let es; const open = () => { es = new EventSource('api/stream'); es.onmessage = async e => { const m = JSON.parse(e.data); if (m.type === 'world') { try { D.world = await get('api/world'); cache.clear(); } catch {} } cb(m); }; }; open();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && es.readyState === 2) open(); });
}
