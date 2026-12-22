// Fio ao vivo: ouve no navegador o canal público do Bluesky (Jetstream) só com os jornais de data/fontes.json.
import { D } from './data.js';
import { makeGeo } from './core/geo.js';
import { toItem } from './core/wire.js';
const HOSTS = ['jetstream2.us-east', 'jetstream1.us-east', 'jetstream2.us-west', 'jetstream1.us-west'], MAX = 400;
export const W = { list: [], on: false, last: 0, byId: new Map() };
let ws, src, geo, cursor = 0, tries = 0, timer, idle, cbs = {}; const titles = new Set();
const norm = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 70);
export async function start(h) {
  cbs = h; if (!D.auto || !('WebSocket' in self)) return; try { src = await (await fetch('data/fontes.json' + D.v)).json(); } catch { return; } geo = makeGeo(D.geo.list);
  const agora = Date.now(); cursor = (agora - 25 * 6e4) * 1000; open(); setTimeout(() => passado(agora - 5 * 36e5, agora - 25 * 6e4), 2500);
  document.addEventListener('visibilitychange', () => { clearTimeout(idle); if (document.hidden) idle = setTimeout(() => { ws?.close(); }, 90000); else if (!ws || ws.readyState > 1) { tries = 0; open(); } });
  addEventListener('online', () => { if (!ws || ws.readyState > 1) { tries = 0; open(); } });
}
const OPCOES = () => JSON.stringify({ type: 'options_update', payload: { wantedCollections: ['app.bsky.feed.post'], wantedDids: Object.keys(src), maxMessageSizeBytes: 15000 } });
/** Lê uma postagem; devolve a notícia se for inédita e servir. */
function le(m) { const c = m.commit; if (c?.operation !== 'create' || c.collection !== 'app.bsky.feed.post') return null; const a = toItem(c.record, m.did, c.rkey, src[m.did], geo); if (!a || W.byId.has(a.i)) return null; const k = norm(a.t); if (titles.has(k)) return null; titles.add(k); W.byId.set(a.i, a); return a; }
let lote = [], flush; const junta = a => { lote.push(a); flush ||= setTimeout(() => { flush = null; W.list = [...lote, ...W.list].sort((x, y) => y.d - x.d).slice(0, MAX); lote = []; cbs.batch?.(); }, 450); };
/** Primeiro as mais novas (acima); depois, em segundo plano, as horas anteriores. */
function passado(de, ate) { const w = new WebSocket(`wss://${HOSTS[1]}.bsky.network/subscribe?requireHello=true&cursor=${de * 1000}`), fim = setTimeout(() => w.close(), 90000); w.onopen = () => w.send(OPCOES()); w.onerror = () => {}; w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.time_us / 1000 > ate) { clearTimeout(fim); return w.close(); } const a = le(m); if (a) junta(a); }; }
function open() {
  clearTimeout(timer); const w = ws = new WebSocket(`wss://${HOSTS[tries % HOSTS.length]}.bsky.network/subscribe?requireHello=true&cursor=${cursor}`);
  w.onopen = () => { w.send(OPCOES()); W.on = true; tries = 0; cbs.state?.(); };
  w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.time_us > cursor) cursor = m.time_us; const a = le(m); if (!a) return; W.last = Math.max(W.last, a.d);
    if (Date.now() - m.time_us / 1000 < 20000) { W.list.unshift(a); if (W.list.length > MAX) W.list.pop(); cbs.item?.(a); } else junta(a); };
  w.onclose = () => { if (ws !== w) return; W.on = false; cbs.state?.(); if (document.hidden) return; timer = setTimeout(open, Math.min(30000, 1500 * 2 ** tries++)); }; w.onerror = () => {};
}
export const wireFor = id => W.list.filter(a => a.c.slice(0, 3).includes(id));
