// Feeds diretos dos jornais (a cada 2 min) e busca do Google Notícias por país (quando alguém abre o país).
import { classify, cleanTitle, decode } from './classify.mjs';
import { countriesIn, COUNTRIES } from './geo.mjs';
import { hash } from './gdelt.mjs';

export const FEEDS = [
  ['pt', 'g1.globo.com', 'https://g1.globo.com/rss/g1/mundo/'], ['pt', 'g1.globo.com', 'https://g1.globo.com/rss/g1/economia/', 'BR'], ['pt', 'g1.globo.com', 'https://g1.globo.com/rss/g1/politica/', 'BR'],
  ['pt', 'bbc.com/portuguese', 'https://feeds.bbci.co.uk/portuguese/rss.xml'], ['pt', 'folha.uol.com.br', 'https://feeds.folha.uol.com.br/mundo/rss091.xml'], ['pt', 'folha.uol.com.br', 'https://feeds.folha.uol.com.br/mercado/rss091.xml', 'BR'],
  ['pt', 'agenciabrasil.ebc.com.br', 'https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml', 'BR'], ['pt', 'rfi.fr', 'https://www.rfi.fr/br/rss'], ['pt', 'dw.com', 'https://rss.dw.com/rdf/rss-br-all'], ['pt', 'news.un.org', 'https://news.un.org/feed/subscribe/pt/news/all/rss.xml'], ['pt', 'pt.euronews.com', 'https://pt.euronews.com/rss?format=mrss&level=theme&name=news'],
  ['en', 'bbc.com', 'https://feeds.bbci.co.uk/news/world/rss.xml'], ['en', 'bbc.com', 'https://feeds.bbci.co.uk/news/business/rss.xml'], ['en', 'aljazeera.com', 'https://www.aljazeera.com/xml/rss/all.xml'], ['en', 'theguardian.com', 'https://www.theguardian.com/world/rss'], ['en', 'nytimes.com', 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml'], ['en', 'france24.com', 'https://www.france24.com/en/rss'], ['en', 'cnbc.com', 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362'],
  ['es', 'elpais.com', 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada'], ['es', 'bbc.com/mundo', 'https://feeds.bbci.co.uk/mundo/rss.xml'],
];
const UA = 'Mozilla/5.0 (compatible; Perigeu/1.0; leitor de RSS)';
const pick = (x, t) => { const m = x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? decode(m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')).trim() : ''; };
export function parseRss(xml) {
  return [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(([x]) => ({
    title: pick(x, 'title'), link: pick(x, 'link') || (x.match(/<link[^>]*href="([^"]+)"/i)?.[1] || ''), source: x.match(/<source[^>]*url="([^"]+)"/i)?.[1] || '', sourceName: pick(x, 'source'),
    date: Date.parse(pick(x, 'pubDate') || pick(x, 'dc:date') || pick(x, 'published') || pick(x, 'updated')), img: x.match(/<(?:media:content|media:thumbnail|enclosure)[^>]*url="(https:[^"]+?\.(?:jpe?g|png|webp)[^"]*)"/i)?.[1], desc: pick(x, 'description').replace(/<[^>]+>/g, ' ').slice(0, 400) }));
}
async function xml(u, ms = 9000) { const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(`${r.status} ${new URL(u).host}`); return r.text(); }

const SOCIAL = /(instagram|facebook|youtube|tiktok|twitter|x|linkedin|threads|reddit)\.(com|net)$|cob\.org\.br/i;
function toItem(r, l, s, home) {
  if (SOCIAL.test(s)) return null;
  const t = cleanTitle(r.title, s), d = Math.min(Date.now(), r.date) / 1000; if (!t || t.length < 20 || !(d > Date.now() / 1000 - 31 * 86400) || !/^https?:\/\//.test(r.link)) return null;
  const cl = classify(t, r.link); if (!cl) return null; let c = countriesIn(t); if (!c.length) c = countriesIn(r.desc || '').slice(0, 2); if (home && !c.includes(home)) c = c.length ? [...c, home] : [home]; if (!c.length) return null;
  return { i: hash(r.link), u: r.link, t, s, l, d: Math.round(d), k: cl.k, g: cl.tags, w: cl.score + 5, c: c.slice(0, 5), o: 0, e: [], ...(r.img && { m: r.img }) };
}
const health = {}; export const feedHealth = health;
export async function pullFeeds(store) {
  const fresh = [];
  await Promise.all(FEEDS.map(async ([l, s, u, home]) => { const h = (health[u] ||= { ok: 0, fail: 0, skip: 0 }); if (h.skip > 0) { h.skip--; return; }
    try { for (const r of parseRss(await xml(u))) { const a = toItem(r, l, s, home); if (a && store.add(a)) fresh.push(a); } h.ok++; h.fail = 0; } catch (e) { h.fail++; h.err = e.message; h.skip = Math.min(30, 2 ** h.fail); } }));
  return fresh;
}
const seen = new Map(), busy = new Map();
/** Manchetes em português do Google Notícias para um país. */
export function pullCountry(store, id, maxAge = 240000) {
  const c = COUNTRIES[id]; if (!c || Date.now() - (seen.get(id) || 0) < maxAge) return Promise.resolve(0); if (busy.has(id)) return busy.get(id);
  const p = (async () => { let n = 0; try { const q = `"${c.n}" (governo OR economia OR guerra OR eleição OR presidente OR comércio) when:2d`;
    for (const r of parseRss(await xml(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`))) { const s = r.source ? new URL(r.source).hostname.replace(/^www\./, '') : 'news.google.com'; if (r.sourceName && r.title.endsWith(' - ' + r.sourceName)) r.title = r.title.slice(0, -r.sourceName.length - 3); const a = toItem(r, 'pt', s, id); if (a) { if (!a.c.slice(0, 3).includes(id)) a.c = [id, ...a.c]; if (store.add(a)) n++; } }
    seen.set(id, Date.now()); health.google = { ok: 1 }; } catch (e) { health.google = { ok: 0, err: e.message }; seen.set(id, Date.now() - maxAge + 60000); } finally { busy.delete(id); } return n; })();
  busy.set(id, p); return p;
}

// Agências de checagem, por idioma, lidas pelo Google Notícias (e o Fato ou Fake direto do g1).
const CHECA = { pt: ['aosfatos.org', 'lupa.uol.com.br', 'projetocomprova.com.br', 'checamos.afp.com'], en: ['fullfact.org', 'politifact.com', 'factcheck.org', 'factcheck.afp.com', 'snopes.com'], es: ['maldita.es', 'newtral.es', 'chequeado.com', 'factual.afp.com', 'verifica.efe.com'], fr: ['factuel.afp.com'], de: ['correctiv.org/faktencheck', 'faktencheck.afp.com', 'dpa-factchecking.com'], it: ['pagellapolitica.it', 'facta.news'], tr: ['teyit.org', 'dogrulukpayi.com'], id: ['turnbackhoax.id', 'cekfakta.com'], ar: ['misbar.com', 'fatabyyano.net'], hi: ['hindi.boomlive.in', 'altnews.in/hindi'], ru: ['provereno.media'], ja: ['factcheckcenter.jp'], ko: ['factcheck.afp.com'], zh: ['tfc-taiwan.org.tw', 'mygopen.com'] };
const ED = { pt: 'hl=pt-BR&gl=BR&ceid=BR:pt-419', en: 'hl=en-US&gl=US&ceid=US:en', es: 'hl=es-419&gl=MX&ceid=MX:es-419', zh: 'hl=zh-TW&gl=TW&ceid=TW:zh-Hant', ar: 'hl=ar&gl=EG&ceid=EG:ar', hi: 'hl=hi&gl=IN&ceid=IN:hi', ja: 'hl=ja&gl=JP&ceid=JP:ja', ko: 'hl=ko&gl=KR&ceid=KR:ko', id: 'hl=id&gl=ID&ceid=ID:id' };
const LISTA = /^(\d+ |our top|top \d|looking back|últimas notícias|what we checked|week in|quiz)|\b(quiz|newsletter|podcast)\b/i;
/** Checagens recentes que tratam de política, economia ou de outros países. */
export async function pullChecagem() {
  const o = [], ls = Object.entries(CHECA), um = async ([l, sites]) => { const v = [];
    if (l === 'pt') try { for (const r of parseRss(await xml('https://g1.globo.com/rss/g1/fato-ou-fake/')).slice(0, 25)) v.push({ t: r.title, u: r.link, s: 'g1 Fato ou Fake', d: r.date }); } catch {}
    try { for (const r of parseRss(await xml(`https://news.google.com/rss/search?q=${encodeURIComponent(`(${sites.map(s => 'site:' + s).join(' OR ')}) when:6d`)}&${ED[l] || `hl=${l}&gl=${l.toUpperCase()}&ceid=${l.toUpperCase()}:${l}`}`))) v.push({ t: r.title.replace(` - ${r.sourceName}`, ''), u: r.link, s: r.sourceName || new URL(r.source).hostname, d: r.date }); } catch {}
    const n = {}, t = new Set(); for (const x of v.sort((a, b) => b.d - a.d)) { const k = x.t.toLowerCase().slice(0, 50); if (x.t.length < (/zh|ja|ko/.test(l) ? 12 : 28) || t.has(k) || LISTA.test(x.t) || !/^https:/.test(x.u) || !(x.d > Date.now() - 7 * 864e5) || !(classify(x.t, '') || countriesIn(x.t, l).length) || (n[x.s] = (n[x.s] || 0) + 1) > 4) continue; t.add(k); o.push({ ...x, l, d: Math.round(Math.min(x.d, Date.now()) / 1000) }); if (t.size >= 12) break; } };
  while (ls.length) await Promise.all(ls.splice(0, 5).map(um)); return o;
}
