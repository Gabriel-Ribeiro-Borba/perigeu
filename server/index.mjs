import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzip as gz } from 'node:zlib';
import { promisify } from 'node:util';
import { extname, join, normalize } from 'node:path';
import { Store } from './store.mjs';
import { backfill, refresh } from './ingest.mjs';
import { pullChecagem, pullCountry, pullFeeds, saude } from './rss.mjs';
import { COUNTRIES } from './geo.mjs';
import { pullCeu } from './ceu.mjs';
import { material } from './jogos.mjs';
import * as ia from './ia.mjs';

const gzip = promisify(gz), ROOT = new URL('../public/', import.meta.url).pathname, PORT = process.env.PORT || 3000;
const store = new Store(process.env.PERIGEU_DADOS || new URL('../data/store.json.gz', import.meta.url).pathname);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
let world = null, worldGz = null, index = null, dirty = true; const pages = new Map(), clients = new Set();

async function rebuild() { if (!dirty && world && Date.now() - world.at < 3e5) return; dirty = false; const w = store.world(Date.now() / 1000); w.ai = ia.ligada; index = store.index(); world = { at: Date.now() }; worldGz = await gzip(JSON.stringify(w)); pages.clear(); for (const c of clients) c.write(`data: ${JSON.stringify({ type: 'world', gen: w.gen })}\n\n`); }
async function countryPage(id, fresh) {
  const wait = pullCountry(store, id, fresh ? 45000 : 240000).then(n => { if (n) { pages.delete(id); index = store.index(); dirty = true; } }); await Promise.race([wait, new Promise(r => setTimeout(r, 3500))]);
  const c = pages.get(id); if (c && Date.now() - c.at < 60000) return c.b; const b = await gzip(JSON.stringify(store.country(id, Date.now() / 1000, index ||= store.index()))); pages.set(id, { b, at: Date.now() }); return b;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' wss://*.bsky.network https://earthquake.usgs.gov https://eonet.gsfc.nasa.gov https://api.open-meteo.com https://air-quality-api.open-meteo.com https://services.swpc.noaa.gov https://api.wheretheiss.at https://*.wikipedia.org https://data-api.binance.vision; media-src 'self' data:; manifest-src 'self'; worker-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'" };
const files = new Map();
async function file(path) { const full = normalize(join(ROOT, path)); if (!full.startsWith(ROOT)) return null; const s = await stat(full).catch(() => null); if (!s?.isFile()) return null; const k = files.get(full); if (k && k.m === s.mtimeMs) return k; const b = await readFile(full), ext = extname(full), z = /^\.(html|js|css|json|txt)$/.test(ext); const f = { m: s.mtimeMs, type: MIME[ext] || 'application/octet-stream', z, b: z ? await gzip(b) : b, tag: `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`, long: /^\.(jpg|png|webp|woff2)$/.test(ext) }; files.set(full, f); return f; }
const json = (res, code, body, z) => { res.writeHead(code, { ...HEAD, 'content-type': 'application/json', 'cache-control': 'no-store', ...(z && { 'content-encoding': 'gzip' }) }); res.end(z ? body : JSON.stringify(body)); };
const hits = new Map(); setInterval(() => hits.clear(), 60000).unref();
async function body(req) { let s = ''; for await (const c of req) { s += c; if (s.length > 20000) throw ia.erro(413, 'Pedido grande demais.'); } try { return JSON.parse(s); } catch { throw ia.erro(400, 'Pedido inválido.'); } }

// as mesmas peças que scripts/snapshot.mjs grava em public/data para o site publicado
const BLOCOS = JSON.parse(await readFile(join(ROOT, 'data/countries.json'))).blocs, NX = 32; let cx = null;
function conexoes() { if (cx && Date.now() - cx.at < 6e5) return cx; const [lista, man] = store.conexoes(Date.now() / 1000, index ||= store.index()), pacotes = Array.from({ length: NX }, () => ({})); lista.forEach((c, i) => { pacotes[i % NX][c.a + c.b] = { a: man[c.a + c.b] }; }); return cx = { at: Date.now(), lista, pacotes }; }
let ceu = null, jogos = null;
const EXTRAS = {
  tempo: () => store.timeline(), checagem: () => pullChecagem(), conexoes: () => conexoes().lista, blocos: () => store.aliancas(BLOCOS, Date.now() / 1000), jogos: () => jogos = material(store, jogos),
  ceu: async () => ceu = await pullCeu(ceu || {}),
  arquivo: () => { const a = store.arquivo(Date.now() / 1000); return Object.keys(a).map(Number).sort((x, y) => y - x).map(k => [k, a[k].length]); },
  saude: () => ({ ...saude(store), ia: ia.ligada, conectados: clients.size }),
};

async function api(req, res, path, q) {
  if (path === 'world') { if (!worldGz) { dirty = true; await rebuild(); } return json(res, 200, worldGz, true); }
  if (EXTRAS[path] || /^[bfx]\/\d+$/.test(path)) {
    const k = '*' + path, c = pages.get(k); if (c && Date.now() - c.at < 6e5) return json(res, 200, c.b, true);
    const [dir, n] = path.split('/'), d = EXTRAS[path] ? await EXTRAS[path]() : dir === 'b' ? store.arquivo(Date.now() / 1000)[n] : dir === 'f' ? store.fotos(store.arquivo(Date.now() / 1000))[n] : conexoes().pacotes[n]; if (!d) return json(res, 404, { error: 'Ainda não há esse arquivo.' });
    const b = await gzip(JSON.stringify(d)); pages.set(k, { b, at: Date.now() }); return json(res, 200, b, true);
  }
  if (path === 'stream') { res.writeHead(200, { ...HEAD, 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write('retry: 5000\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return; }
  const m = path.match(/^country\/([A-Za-z]{2})$/); if (m) { const id = m[1].toUpperCase(); if (!COUNTRIES[id]) return json(res, 404, { error: 'País não encontrado.' }); return json(res, 200, await countryPage(id, q.has('fresh')), true); }
  if (path === 'ia' && req.method === 'POST') {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0]; hits.set(ip, (hits.get(ip) || 0) + 1); if (hits.get(ip) > 6) return json(res, 429, { error: 'Muitos pedidos seguidos. Espere um minuto.' });
    const b = await body(req); // só aceita notícias que já estão no acervo: ninguém usa sua chave para outra coisa
    if (b.mode === 'agora' && COUNTRIES[b.id]) return json(res, 200, await ia.responder('agora', b.id, COUNTRIES[b.id]));
    if (b.mode === 'explicar') { const a = store.items.get(b.i); if (a) return json(res, 200, await ia.responder('explicar', a.i, { t: a.t, s: a.s, c: a.c, g: a.g, o: [] })); }
    if (b.mode === 'traduzir' && Array.isArray(b.ids)) { const l = b.ids.slice(0, 24).map(i => store.items.get(String(i))).filter(Boolean); if (l.length === Math.min(24, b.ids.length)) return json(res, 200, await ia.responder('traduzir', l.map(a => a.i).join(), l.map(a => a.t))); }
    return json(res, 400, { error: 'Essa notícia saiu do acervo. Recarregue a página.' });
  }
  json(res, 404, { error: 'Endereço não encontrado.' });
}
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname); if (p.startsWith('/api/')) return await api(req, res, p.slice(5), u.searchParams); if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    const f = await file(p === '/' ? 'index.html' : p.slice(1)); if (!f) { res.writeHead(404, { ...HEAD, 'content-type': 'text/plain; charset=utf-8' }); return res.end('Página não encontrada'); }
    if (req.headers['if-none-match'] === f.tag) { res.writeHead(304); return res.end(); } res.writeHead(200, { ...HEAD, 'content-type': f.type, etag: f.tag, 'cache-control': f.long ? 'public, max-age=604800' : 'no-cache', ...(f.z && { 'content-encoding': 'gzip' }) }); res.end(req.method === 'HEAD' ? undefined : f.b);
  } catch (e) { if (!e.status) console.error(e); if (!res.headersSent) json(res, e.status || 500, { error: e.status ? e.message : 'Algo falhou no servidor. Tente de novo.' }); else res.end(); }
});

const every = (ms, fn, name) => { const run = async () => { try { await fn(); } catch (e) { log(`${name}: ${e.message}`); } setTimeout(run, ms); }; run(); };
await ia.iniciar();
server.listen(PORT, () => log(`Perigeu em http://localhost:${PORT} | ${store.items.size} notícias em memória | IA ${ia.ligada ? 'ligada' : 'desligada'}`));
setInterval(() => { for (const c of clients) c.write(': ping\n\n'); }, 25000);
every(60000, async () => { const f = await refresh(store); if (f.length) { dirty = true; store.prune(); store.save(); log(`GDELT: ${f.length} notícias novas`); } await rebuild(); }, 'GDELT');
every(120000, async () => { const f = await pullFeeds(store); if (f.length) { dirty = true; log(`Feeds: ${f.length} notícias novas`); } }, 'Feeds');
if (process.env.PERIGEU_BACKFILL !== '0') backfill(store, { full: 6, hourly: 24, perDay: 2, concurrency: 1 }, log).then(n => { if (n) { dirty = true; log(`Histórico: ${n} arquivos`); } }).catch(e => log('Histórico: ' + e.message));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { store.save(); process.exit(0); });
