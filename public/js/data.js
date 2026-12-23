// Fonte dos dados, nesta ordem: site publicado (data/version.json avisa quando há edição nova),
// servidor ao vivo (/api) ou, sem nenhum dos dois, a edição salva em /data.
const get = async (u, ms = 12000) => { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.json(); };
export const D = { live: false, auto: false, v: '', world: null, geo: null, byId: {}, flags: null, editorial: null, ai: false };
// referência dos filtros de tempo: agora mesmo, ou a hora da edição quando ela é antiga
export const now = () => { const t = Date.now() / 1000; return D.live || (D.auto && t - D.world.gen < 21600) ? t : D.world.gen; };
export const extra = n => { D.x ||= {}; return D.x[n] ||= get(D.live ? `api/${n}` : `data/${n}.json${D.v}`, 30000).catch(e => { delete D.x[n]; throw e; }); };
/** Um pacote numerado: x/3 (conexões), b/20450 (arquivo de um dia). */
export const pacote = (dir, k) => extra(`${dir}/${k}`);
const cache = new Map(), packs = new Map();
// na edição salva, os países vêm em 24 pacotes (ver scripts/snapshot.mjs)
async function packed(id) { const k = D.geo.list.findIndex(c => c.id === id) % 24; if (!packs.has(k)) packs.set(k, get(`data/c/${k}.json${D.v}`, 30000)); try { return (await packs.get(k))[id]; } catch (e) { packs.delete(k); throw e; } }

export async function boot() {
  const [geo, flags] = await Promise.all([get('data/countries.json'), get('data/flags.json')]);
  D.geo = geo; D.flags = flags; geo.list.forEach(c => D.byId[c.id] = c); geo.blocById = Object.fromEntries(geo.blocs.map(b => [b.id, b]));
  const ver = await get(`data/version.json?t=${Date.now()}`, 6000).catch(() => null);
  if (ver?.gen) { D.auto = true; D.v = `?v=${ver.gen}`; D.world = await get('data/world.json' + D.v, 25000); }
  else try { D.world = await get('api/world', 4000); D.live = D.auto = true; } catch { D.world = await get('data/world.json', 25000); }
  D.editorial = await get('data/editorial.json').catch(() => null);
  if (D.editorial && Date.now() / 1000 - D.editorial.gen > 40 * 3600) D.editorial = null;
}
export async function country(id, fresh) {
  const c = cache.get(id); if (c && !fresh && (!D.live || Date.now() - c.at < 9e4)) return c.d;
  const d = D.live ? await get(`api/country/${id}${fresh ? '?fresh=1' : ''}`, 20000) : await packed(id); cache.set(id, { d, at: Date.now() }); return d;
}
/** Avisa quando chega notícia nova: pelo servidor (na hora) ou olhando data/version.json a cada 2 min. */
export function listen(cb) {
  if (D.live) {
    let es; const open = () => { es = new EventSource('api/stream'); es.onmessage = async e => { const m = JSON.parse(e.data); if (m.type === 'world') { try { D.world = await get('api/world'); cache.clear(); } catch {} } cb(m); }; }; open();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && es.readyState === 2) open(); });
  } else if (D.auto) {
    let at = Date.now(); const look = async () => { if (document.hidden) return; at = Date.now(); try { const { gen } = await get(`data/version.json?t=${at}`, 8000); if (gen > D.world.gen) { const w = await get(`data/world.json?v=${gen}`, 25000); D.v = `?v=${gen}`; D.world = w; cache.clear(); packs.clear(); D.x = {}; cb({ type: 'world', gen }); } } catch {} };
    setInterval(look, 120000); document.addEventListener('visibilitychange', () => { if (Date.now() - at > 60000) look(); });
  }
}
