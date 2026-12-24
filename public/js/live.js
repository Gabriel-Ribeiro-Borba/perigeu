// Fio ao vivo: ouve no navegador o canal público do Bluesky (Jetstream) só com os jornais de data/fontes.json.
import { D, TR } from './data.js';
import { T, passa } from './trad.js';
import { legivel } from './util.js';
import { makeGeo } from './core/geo.js';
import { toItem } from './core/wire.js';
const HOSTS = ['jetstream2.us-west', 'jetstream2.us-east', 'jetstream1.us-west', 'jetstream1.us-east'], MAX = 400;
export const W = { list: [], on: false, last: 0, byId: new Map() };
let ws, src, geo, cursor = 0, tries = 0, casa = 0, vigia, timer, idle, cbs = {}; const titles = new Set();
const norm = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 70);
export async function start(h) {
  cbs = h; if (!D.auto || !('WebSocket' in self)) return; try { src = await (await fetch('data/fontes.json' + D.v)).json(); } catch { return; } ligaLeitor(); W.jornais = Object.keys(src).length;
  semeia(); const agora = Date.now(); cursor = (agora - 25 * 6e4) * 1000; open(); setTimeout(() => passado(agora - 5 * 36e5, agora - 25 * 6e4), 2500);
  document.addEventListener('visibilitychange', () => { clearTimeout(idle); if (document.hidden) idle = setTimeout(() => { ws?.close(); }, 90000); else if (!ws || ws.readyState > 1) { tries = 0; open(); } });
  addEventListener('online', () => { if (!ws || ws.readyState > 1) { tries = 0; open(); } });
}
const OPCOES = () => JSON.stringify({ type: 'options_update', payload: { wantedCollections: ['app.bsky.feed.post'], wantedDids: Object.keys(src), maxMessageSizeBytes: 15000 } });
// Achar o país e a editoria de cada postagem passa por centenas de regras: isso corre fora da página (core/leitor.js), para a tela e os jogos não engasgarem a cada notícia.
let leitor = null, pedidos = 0; const espera = new Map(), aqui = ([m, f]) => f(toItem(m.commit.record, m.did, m.commit.rkey, src[m.did], geo ||= makeGeo(D.geo.list)));
function ligaLeitor() { try { leitor = new Worker(new URL('./core/leitor.js', import.meta.url), { type: 'module' }); leitor.onmessage = e => { const x = espera.get(e.data[0]); espera.delete(e.data[0]); x?.[1](e.data[1]); }; leitor.onerror = () => { leitor = null; const l = [...espera.values()]; espera.clear(); l.forEach(aqui); }; leitor.postMessage(D.geo.list.map(({ id, n, en, es, dem, cap }) => ({ id, n, en, es, dem, cap }))); } catch { leitor = null; } }
/** Lê uma postagem e entrega a notícia a f se ela for inédita e servir. */
function le(m, f) { const c = m.commit; if (c?.operation !== 'create' || c.collection !== 'app.bsky.feed.post') return; const x = [m, a => { if (!a || W.byId.has(a.i)) return; const k = norm(a.t); if (titles.has(k)) return; titles.add(k); W.byId.set(a.i, a); f(a); }]; if (!leitor) return aqui(x); espera.set(++pedidos, x); leitor.postMessage([pedidos, c.record, m.did, c.rkey, src[m.did]]); }
// O que chega em outro idioma espera aqui: entra assim que o navegador traduzir ou quando o robô trouxer a tradução na edição seguinte.
let fora = [], traduzindo = false; const guarda = a => { fora.unshift(a); if (fora.length > 150) fora.pop(); traduz(); };
async function traduz() { if (traduzindo || !T.on) return; traduzindo = true; while (fora.length && T.on) { const a = fora.shift(), s = await passa(a.l, a.t); if (!s) continue; TR.set(a.i, s); if (Date.now() / 1000 - a.d < 120) { W.list.unshift(a); cbs.item?.(a); } else junta(a); } traduzindo = false; }
T.ligou = () => traduz();
/** Traz para o fio as notícias traduzidas da edição que acabou de chegar. */
export function semeia() { for (const a of [...(D.world.live || []), ...fora.filter(legivel)]) { if (!legivel(a) || W.byId.has(a.i) && W.list.includes(a)) continue; const k = norm(a.t); if (!W.byId.has(a.i) && titles.has(k)) continue; titles.add(k); W.byId.set(a.i, a); if (!W.list.some(b => b.i === a.i)) junta(a); } fora = fora.filter(a => !legivel(a)); }
let lote = [], flush; const junta = a => { lote.push(a); flush ||= setTimeout(() => { flush = null; W.list = [...lote, ...W.list].sort((x, y) => y.d - x.d).slice(0, MAX); lote = []; cbs.batch?.(); }, 450); };
/** Primeiro as mais novas (acima); depois, em segundo plano, as horas anteriores. Servidor mudo por 12 s: tenta o seguinte. */
function passado(de, ate, h = casa) { if (h >= casa + HOSTS.length) return; let veio = 0; const w = new WebSocket(`wss://${HOSTS[h % HOSTS.length]}.bsky.network/subscribe?requireHello=true&cursor=${de * 1000}`), fim = setTimeout(() => w.close(), 90000); setTimeout(() => { if (!veio) { clearTimeout(fim); w.close(); passado(de, ate, h + 1); } }, 12000); w.onopen = () => w.send(OPCOES()); w.onerror = () => {}; w.onmessage = e => { veio = 1; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.time_us / 1000 > ate) { clearTimeout(fim); return w.close(); } le(m, a => legivel(a) ? junta(a) : guarda(a)); }; }
function open() {
  clearTimeout(timer); clearInterval(vigia); let ouviu = Date.now(), ja = false; const w = ws = new WebSocket(`wss://${HOSTS[casa % HOSTS.length]}.bsky.network/subscribe?requireHello=true&cursor=${cursor}`);
  w.onopen = () => { w.send(OPCOES()); ouviu = Date.now(); vigia = setInterval(() => { if (Date.now() - ouviu > (ja ? 240000 : 9000)) { casa++; w.close(); } }, 3000); };
  w.onmessage = e => { ouviu = Date.now(); if (!ja) { ja = W.on = true; tries = 0; cbs.state?.(); } let m; try { m = JSON.parse(e.data); } catch { return; } if (m.time_us > cursor) cursor = m.time_us; le(m, a => { if (!legivel(a)) { W.last = Math.max(W.last, a.d); return guarda(a); } W.last = Math.max(W.last, a.d);
    if (Date.now() - m.time_us / 1000 < 20000) { W.list.unshift(a); if (W.list.length > MAX) W.list.pop(); cbs.item?.(a); } else junta(a); }); };
  w.onclose = () => { if (ws !== w) return; clearInterval(vigia); if (!ja && Date.now() - ouviu < 8000) casa++; W.on = false; cbs.state?.(); if (document.hidden) return; timer = setTimeout(open, Math.min(30000, (tries < HOSTS.length ? 300 : 1500) * 1.7 ** tries++)); }; w.onerror = () => {};
}
export const wireFor = id => W.list.filter(a => a.c.slice(0, 3).includes(id));
/** O mesmo fato em quatro ou mais jornais do fio na última hora: vira a manchete da tela inicial. */
const SOLTA = new Set('government president minister presidente governo ministro gobierno after sobre dezembro december police'.split(' ')), nomes = s => new Set((s.normalize('NFD').replace(/\p{M}/gu, '').match(/(?<=\S\s+)\p{Lu}[\p{L}\d-]{3,}/gu) || []).map(w => w.toLowerCase()).filter(w => !SOLTA.has(w)).map(w => w.slice(0, 6)));
export function emAlta(z = Date.now() / 1000) {
  // junta por país antes de comparar: cada notícia só é confrontada com as do mesmo lugar
  const l = W.list.filter(a => z - a.d < 3600).slice(0, 220).map(a => ({ a, p: a.p ||= nomes(a.t) })), por = new Map(); for (const x of l) for (const c of new Set(x.a.c)) (por.get(c) || por.set(c, []).get(c)).push(x); let m = null;
  for (const x of l) { if (x.p.size < 2) continue; const g = new Set([x]); for (const c of x.a.c) for (const y of por.get(c)) { if (g.has(y)) continue; let n = 0; for (const w of y.p) if (x.p.has(w) && ++n === 2) { g.add(y); break; } } if (g.size < 4) continue; const n = new Set([...g].map(y => y.a.s)).size; if (n >= 4 && (!m || n > m.n)) m = { n, x: x.a, l: [...g].map(y => y.a) }; }
  if (!m) return null; const v = new Set(), a = m.l.sort((p, q) => q.d - p.d).filter(p => !v.has(p.s) && v.add(p.s)); return { ...m.x, a, n: m.n, nl: new Set(a.map(p => p.l)).size, d0: a.at(-1).d, d1: a[0].d, ja: 1 };
}
