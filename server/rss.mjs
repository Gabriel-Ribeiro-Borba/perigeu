// Feeds diretos dos jornais (a cada 2 min) e busca do Google Notícias por país (quando alguém abre o país).
import { classify, cleanTitle, decode } from './classify.mjs';
import { countriesIn, COUNTRIES } from './geo.mjs';
import { hash } from './gdelt.mjs';
import { TAGS } from './themes.mjs';
import { GOOGLE, doGoogle, podeLer } from './licencas.mjs';

// idioma | site | endereço | país de quem publica (usado quando a manchete não cita nenhum)
export const FEEDS = `
pt|cartacapital.com.br|https://www.cartacapital.com.br/feed/|BR
pt|gazetadopovo.com.br|https://www.gazetadopovo.com.br/feed/rss/mundo.xml|
pt|jovempan.com.br|https://jovempan.com.br/feed|BR
pt|exame.com|https://exame.com/feed/|BR
pt|olhardigital.com.br|https://olhardigital.com.br/feed/|BR
pt|operamundi.uol.com.br|https://operamundi.uol.com.br/feed/|
pt|eco.sapo.pt|https://eco.sapo.pt/feed/|PT
en|cbsnews.com|https://www.cbsnews.com/latest/rss/world|US
en|abcnews.go.com|https://abcnews.go.com/abcnews/internationalheadlines|US
en|foxnews.com|https://moxie.foxnews.com/google-publisher/world.xml|US
en|news.sky.com|https://feeds.skynews.com/feeds/rss/world.xml|GB
en|independent.co.uk|https://www.independent.co.uk/news/world/rss|GB
en|ndtv.com|https://feeds.feedburner.com/ndtvnews-world-news|IN
en|smh.com.au|https://www.smh.com.au/rss/world.xml|AU
en|jpost.com|https://www.jpost.com/rss/rssfeedsfrontpage.aspx|IL
en|arabnews.com|https://www.arabnews.com/rss.xml|SA
en|cgtn.com|https://www.cgtn.com/subscribe/rss/section/world.xml|CN
en|dailymaverick.co.za|https://www.dailymaverick.co.za/dmrss/|ZA
en|bangkokpost.com|https://www.bangkokpost.com/rss/data/world.xml|TH
en|tass.com|https://tass.com/rss/v2.xml|RU
en|euronews.com|https://www.euronews.com/rss?level=theme&name=news|
es|elmundo.es|https://e00-elmundo.uecdn.es/elmundo/rss/internacional.xml|ES
es|france24.com|https://www.france24.com/es/rss|
es|elcomercio.pe|https://elcomercio.pe/arc/outboundfeeds/rss/?outputType=xml|PE
es|lavanguardia.com|https://www.lavanguardia.com/rss/internacional.xml|ES
fr|francetvinfo.fr|https://www.francetvinfo.fr/titres.rss|FR
fr|lefigaro.fr|https://www.lefigaro.fr/rss/figaro_international.xml|FR
fr|radio-canada.ca|https://ici.radio-canada.ca/rss/4159|CA
de|zeit.de|https://newsfeed.zeit.de/index|DE
de|faz.net|https://www.faz.net/rss/aktuell/|DE
de|n-tv.de|https://www.n-tv.de/rss|DE
de|orf.at|https://rss.orf.at/news.xml|AT
it|corriere.it|https://xml2.corriereobjects.it/rss/homepage.xml|IT
it|ilsole24ore.com|https://www.ilsole24ore.com/rss/mondo.xml|IT
it|ilfattoquotidiano.it|https://www.ilfattoquotidiano.it/feed/|IT
ru|meduza.io|https://meduza.io/rss/all|RU
ru|interfax.ru|https://www.interfax.ru/rss.asp|RU
ru|rbc.ru|https://rssexport.rbc.ru/rbcnews/news/30/full.rss|RU
ru|dw.com|https://rss.dw.com/xml/rss-ru-all|
ar|aljazeera.net|https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9|
ar|dw.com|https://rss.dw.com/rdf/rss-ar-all|
ar|news.un.org|https://news.un.org/feed/subscribe/ar/news/all/rss.xml|
hi|ndtv.in|https://feeds.feedburner.com/ndtvkhabar-latest|IN
hi|amarujala.com|https://www.amarujala.com/rss/breaking-news.xml|IN
hi|dw.com|https://rss.dw.com/rdf/rss-hin-all|
zh|dw.com|https://rss.dw.com/rdf/rss-chi-all|
zh|rfi.fr|https://www.rfi.fr/cn/rss|
zh|cna.com.tw|https://feeds.feedburner.com/rsscna/intworld|TW
zh|ltn.com.tw|https://news.ltn.com.tw/rss/world.xml|TW
ja|asahi.com|https://www.asahi.com/rss/asahi/newsheadlines.rdf|JP
ja|mainichi.jp|https://mainichi.jp/rss/etc/mainichi-flash.rss|JP
ja|gigazine.net|https://gigazine.net/news/rss_2.0/|JP
ja|itmedia.co.jp|https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml|JP
ja|cnn.co.jp|https://feeds.cnn.co.jp/rss/cnn/cnn.rdf|
pt|g1.globo.com|https://g1.globo.com/rss/g1/mundo/|
pt|g1.globo.com|https://g1.globo.com/rss/g1/economia/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/politica/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/ciencia/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/saude/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/tecnologia/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/educacao/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/meio-ambiente/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/pop-arte/|BR
pt|g1.globo.com|https://g1.globo.com/rss/g1/turismo-e-viagem/|BR
pt|ge.globo.com|https://ge.globo.com/rss/ge/|BR
pt|bbc.com/portuguese|https://feeds.bbci.co.uk/portuguese/rss.xml|
pt|folha.uol.com.br|https://feeds.folha.uol.com.br/mundo/rss091.xml|
pt|folha.uol.com.br|https://feeds.folha.uol.com.br/mercado/rss091.xml|BR
pt|folha.uol.com.br|https://feeds.folha.uol.com.br/esporte/rss091.xml|BR
pt|folha.uol.com.br|https://feeds.folha.uol.com.br/ilustrada/rss091.xml|BR
pt|folha.uol.com.br|https://feeds.folha.uol.com.br/ciencia/rss091.xml|BR
pt|folha.uol.com.br|https://feeds.folha.uol.com.br/equilibrioesaude/rss091.xml|BR
pt|agenciabrasil.ebc.com.br|https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml|BR
pt|cnnbrasil.com.br|https://www.cnnbrasil.com.br/feed/|BR
pt|metropoles.com|https://www.metropoles.com/feed|BR
pt|poder360.com.br|https://www.poder360.com.br/feed/|BR
pt|canaltech.com.br|https://canaltech.com.br/rss/|BR
pt|tecnoblog.net|https://tecnoblog.net/feed/|BR
pt|infomoney.com.br|https://www.infomoney.com.br/feed/|BR
pt|rfi.fr|https://www.rfi.fr/br/rss|
pt|dw.com|https://rss.dw.com/rdf/rss-br-all|
pt|news.un.org|https://news.un.org/feed/subscribe/pt/news/all/rss.xml|
pt|pt.euronews.com|https://pt.euronews.com/rss?format=mrss&level=theme&name=news|
pt|publico.pt|https://feeds.feedburner.com/PublicoRSS|PT
pt|observador.pt|https://observador.pt/feed/|PT
pt|rtp.pt|https://www.rtp.pt/noticias/rss|PT
en|bbc.com|https://feeds.bbci.co.uk/news/world/rss.xml|
en|bbc.com|https://feeds.bbci.co.uk/news/business/rss.xml|GB
en|bbc.com|https://feeds.bbci.co.uk/news/technology/rss.xml|GB
en|bbc.com|https://feeds.bbci.co.uk/news/science_and_environment/rss.xml|GB
en|bbc.com|https://feeds.bbci.co.uk/news/health/rss.xml|GB
en|bbc.com|https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml|GB
en|bbc.com|https://feeds.bbci.co.uk/sport/rss.xml|GB
en|aljazeera.com|https://www.aljazeera.com/xml/rss/all.xml|
en|nytimes.com|https://rss.nytimes.com/services/xml/rss/nyt/World.xml|
en|nytimes.com|https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml|US
en|nytimes.com|https://rss.nytimes.com/services/xml/rss/nyt/Science.xml|US
en|nytimes.com|https://rss.nytimes.com/services/xml/rss/nyt/Health.xml|US
en|nytimes.com|https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml|US
en|nytimes.com|https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml|US
en|washingtonpost.com|https://feeds.washingtonpost.com/rss/world|
en|npr.org|https://feeds.npr.org/1004/rss.xml|
en|cnbc.com|https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362|
en|france24.com|https://www.france24.com/en/rss|
en|dw.com|https://rss.dw.com/rdf/rss-en-all|
en|news.un.org|https://news.un.org/feed/subscribe/en/news/all/rss.xml|
en|cbc.ca|https://www.cbc.ca/webfeed/rss/rss-world|CA
en|abc.net.au|https://www.abc.net.au/news/feed/51120/rss.xml|AU
en|rnz.co.nz|https://www.rnz.co.nz/rss/world.xml|NZ
en|japantimes.co.jp|https://www.japantimes.co.jp/feed/|JP
en|scmp.com|https://www.scmp.com/rss/91/feed|HK
en|straitstimes.com|https://www.straitstimes.com/news/world/rss.xml|SG
en|channelnewsasia.com|https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml|SG
en|rappler.com|https://www.rappler.com/feed/|PH
en|thehindu.com|https://www.thehindu.com/news/international/feeder/default.rss|IN
en|hindustantimes.com|https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml|IN
en|dawn.com|https://www.dawn.com/feeds/home|PK
en|en.yna.co.kr|https://en.yna.co.kr/RSS/news.xml|KR
en|allafrica.com|https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf|
en|premiumtimesng.com|https://www.premiumtimesng.com/feed|NG
en|middleeasteye.net|https://www.middleeasteye.net/rss|
en|aa.com.tr|https://www.aa.com.tr/en/rss/default?cat=live|TR
en|kyivindependent.com|https://kyivindependent.com/news-archive/rss/|UA
en|themoscowtimes.com|https://www.themoscowtimes.com/rss/news|RU
en|globalvoices.org|https://globalvoices.org/feed/|
pt|globalvoices.org|https://pt.globalvoices.org/feed/|
es|globalvoices.org|https://es.globalvoices.org/feed/|
fr|globalvoices.org|https://fr.globalvoices.org/feed/|
en|nasa.gov|https://www.nasa.gov/news-release/feed/|US
en|nature.com|https://www.nature.com/nature.rss|GB
en|phys.org|https://phys.org/rss-feed/|GB
en|sciencedaily.com|https://www.sciencedaily.com/rss/top/science.xml|US
en|space.com|https://www.space.com/feeds/all|US
en|who.int|https://www.who.int/rss-feeds/news-english.xml|CH
en|techcrunch.com|https://techcrunch.com/feed/|US
en|theverge.com|https://www.theverge.com/rss/index.xml|US
en|arstechnica.com|https://feeds.arstechnica.com/arstechnica/index|US
en|wired.com|https://www.wired.com/feed/rss|US
en|espn.com|https://www.espn.com/espn/rss/news|US
en|skysports.com|https://www.skysports.com/rss/12040|GB
en|variety.com|https://variety.com/feed/|US
en|billboard.com|https://www.billboard.com/feed/|US
en|ign.com|https://feeds.feedburner.com/ign/all|US
en|vaticannews.va|https://www.vaticannews.va/en.rss.xml|VA
es|elpais.com|https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada|
es|elpais.com|https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada|ES
es|elpais.com|https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada|ES
es|elpais.com|https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/cultura/portada|ES
es|bbc.com/mundo|https://feeds.bbci.co.uk/mundo/rss.xml|
es|infobae.com|https://www.infobae.com/arc/outboundfeeds/rss/|AR
es|lanacion.com.ar|https://www.lanacion.com.ar/arc/outboundfeeds/rss/?outputType=xml|AR
es|clarin.com|https://www.clarin.com/rss/lo-ultimo/|AR
es|eltiempo.com|https://www.eltiempo.com/rss/mundo.xml|CO
es|jornada.com.mx|https://www.jornada.com.mx/rss/edicion.xml|MX
es|latercera.com|https://www.latercera.com/arc/outboundfeeds/rss/?outputType=xml|CL
es|marca.com|https://e00-marca.uecdn.es/rss/portada.xml|ES
es|xataka.com|https://www.xataka.com/feedburner.xml|ES
es|dw.com|https://rss.dw.com/rdf/rss-sp-all|
fr|lemonde.fr|https://www.lemonde.fr/rss/une.xml|FR
fr|france24.com|https://www.france24.com/fr/rss|
fr|rfi.fr|https://www.rfi.fr/fr/rss|
fr|lequipe.fr|https://dwh.lequipe.fr/api/edito/rss?path=/|FR
de|tagesschau.de|https://www.tagesschau.de/index~rss2.xml|DE
de|spiegel.de|https://www.spiegel.de/schlagzeilen/index.rss|DE
de|dw.com|https://rss.dw.com/rdf/rss-de-all|
it|ansa.it|https://www.ansa.it/sito/ansait_rss.xml|IT
it|repubblica.it|https://www.repubblica.it/rss/homepage/rss2.0.xml|IT
ru|bbc.com/russian|https://feeds.bbci.co.uk/russian/rss.xml|
ar|bbc.com/arabic|https://feeds.bbci.co.uk/arabic/rss.xml|
ar|france24.com|https://www.france24.com/ar/rss|
hi|bbc.com/hindi|https://feeds.bbci.co.uk/hindi/rss.xml|IN
zh|bbc.com/zhongwen|https://feeds.bbci.co.uk/zhongwen/simp/rss.xml|
ja|bbc.com/japanese|https://feeds.bbci.co.uk/japanese/rss.xml|
ja|www3.nhk.or.jp|https://www3.nhk.or.jp/rss/news/cat0.xml|JP
`.trim().split('\n').map(l => { const [a, b, c, d] = l.split('|'); return [a, b, c, d || undefined]; });
const UA = 'Mozilla/5.0 (compatible; Perigeu/1.0; leitor de RSS)';
const pick = (x, t) => { const m = x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? decode(m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')).trim() : ''; };
export function parseRss(xml) {
  return [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(([x]) => ({
    title: pick(x, 'title'), link: pick(x, 'link') || (x.match(/<link[^>]*href="([^"]+)"/i)?.[1] || ''), source: x.match(/<source[^>]*url="([^"]+)"/i)?.[1] || '', sourceName: pick(x, 'source'),
    date: Date.parse(pick(x, 'pubDate') || pick(x, 'dc:date') || pick(x, 'published') || pick(x, 'updated')), desc: pick(x, 'description').replace(/<[^>]+>/g, ' ').slice(0, 400) }));
}
export async function xml(u, ms = 9000) { if (!GOOGLE && doGoogle(u)) throw Error('Google Notícias desligado'); const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml, */*;q=0.5' }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(`${r.status} ${new URL(u).host}`); return r.text(); }

const SOCIAL = /(instagram|facebook|youtube|tiktok|twitter|x|linkedin|threads|reddit)\.(com|net)$|cob\.org\.br/i;
function toItem(r, l, s, home, dica) {
  if (SOCIAL.test(s)) return null;
  const t = cleanTitle(r.title, s), d = Math.min(Date.now(), r.date) / 1000; if (!t || t.length < 20 || !(d > Date.now() / 1000 - 31 * 86400) || !/^https?:\/\//.test(r.link)) return null;
  const cl = classify(t, r.link) || (dica && { k: TAGS[dica].k, tags: [dica], score: 5 }); if (!cl) return null; let c = countriesIn(t); if (!c.length) c = countriesIn(r.desc || '').slice(0, 2); if (home && !c.includes(home)) c = c.length ? [...c, home] : [home]; if (!c.length) return null;
  return { i: hash(r.link), u: r.link, t, s, l, d: Math.round(d), k: cl.k, g: cl.tags, w: cl.score + 5, c: c.slice(0, 5), o: 0, e: [] };
}
const health = {}; export const feedHealth = health;
export async function pullFeeds(store) {
  const fresh = [];
  const fila = FEEDS.filter(f => podeLer(f[1])); await Promise.all(Array.from({ length: 16 }, async () => { while (fila.length) { const [l, s, u, home] = fila.shift(), h = (health[u] ||= { ok: 0, fail: 0, skip: 0, nome: `${s} ${l}` }); if (h.skip > 0) { h.skip--; continue; }
    try { const it = parseRss(await xml(u)); h.n = it.length; for (const r of it) { const a = toItem(r, l, s, home); if (a && store.add(a)) fresh.push(a); } h.ok = 1; h.fail = 0; } catch (e) { h.ok = 0; h.fail++; h.err = e.message; h.skip = Math.min(30, 2 ** h.fail); } } }));
  return fresh;
}
const seen = new Map(), busy = new Map();
/** Manchetes em português do Google Notícias para um país. */
export function pullCountry(store, id, maxAge = 240000) {
  const c = COUNTRIES[id]; if (!GOOGLE || !c || Date.now() - (seen.get(id) || 0) < maxAge) return Promise.resolve(0); if (busy.has(id)) return busy.get(id);
  const p = (async () => { let n = 0; try { const q = `"${c.n}" (governo OR economia OR guerra OR eleição OR presidente OR comércio) when:2d`;
    for (const r of parseRss(await xml(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`))) { const s = r.source ? new URL(r.source).hostname.replace(/^www\./, '') : 'news.google.com'; if (r.sourceName && r.title.endsWith(' - ' + r.sourceName)) r.title = r.title.slice(0, -r.sourceName.length - 3); const a = toItem(r, 'pt', s, id); if (a) { if (!a.c.slice(0, 3).includes(id)) a.c = [id, ...a.c]; if (store.add(a)) n++; } }
    seen.set(id, Date.now()); health.google = { ok: 1 }; } catch (e) { health.google = { ok: 0, err: e.message }; seen.set(id, Date.now() - maxAge + 60000); } finally { busy.delete(id); } return n; })();
  busy.set(id, p); return p;
}

// Agências de checagem, por idioma, lidas pelo Google Notícias (e o Fato ou Fake direto do g1).
export const CHECA = { pt: ['aosfatos.org', 'lupa.uol.com.br', 'projetocomprova.com.br', 'checamos.afp.com'], en: ['fullfact.org', 'politifact.com', 'factcheck.org', 'factcheck.afp.com', 'snopes.com'], es: ['maldita.es', 'newtral.es', 'chequeado.com', 'factual.afp.com', 'verifica.efe.com'], fr: ['factuel.afp.com'], de: ['correctiv.org/faktencheck', 'faktencheck.afp.com', 'dpa-factchecking.com'], it: ['pagellapolitica.it', 'facta.news'], tr: ['teyit.org', 'dogrulukpayi.com'], id: ['turnbackhoax.id', 'cekfakta.com'], ar: ['misbar.com', 'fatabyyano.net'], hi: ['hindi.boomlive.in', 'altnews.in/hindi'], ru: ['provereno.media'], ja: ['factcheckcenter.jp'], ko: ['factcheck.afp.com'], zh: ['tfc-taiwan.org.tw', 'mygopen.com'] };
export const ED_G = { pt: 'hl=pt-BR&gl=BR&ceid=BR:pt-419', en: 'hl=en-US&gl=US&ceid=US:en', es: 'hl=es-419&gl=MX&ceid=MX:es-419', zh: 'hl=zh-TW&gl=TW&ceid=TW:zh-Hant', ar: 'hl=ar&gl=EG&ceid=EG:ar', hi: 'hl=hi&gl=IN&ceid=IN:hi', ja: 'hl=ja&gl=JP&ceid=JP:ja', ko: 'hl=ko&gl=KR&ceid=KR:ko', id: 'hl=id&gl=ID&ceid=ID:id' };
const LISTA = /^(\d+ |our top|top \d|looking back|últimas notícias|what we checked|week in|quiz)|\b(quiz|newsletter|podcast)\b/i;
/** Checagens recentes que tratam de política, economia ou de outros países. */
export async function pullChecagem() {
  const o = [], ls = Object.entries(CHECA), um = async ([l, sites]) => { const v = [];
    if (l === 'pt' && podeLer('g1.globo.com')) try { for (const r of parseRss(await xml('https://g1.globo.com/rss/g1/fato-ou-fake/')).slice(0, 25)) v.push({ t: r.title, u: r.link, s: 'g1 Fato ou Fake', d: r.date }); } catch {}
    try { for (const r of parseRss(await xml(`https://news.google.com/rss/search?q=${encodeURIComponent(`(${sites.map(s => 'site:' + s).join(' OR ')}) when:6d`)}&${ED_G[l] || `hl=${l}&gl=${l.toUpperCase()}&ceid=${l.toUpperCase()}:${l}`}`))) v.push({ t: r.title.replace(` - ${r.sourceName}`, ''), u: r.link, s: r.sourceName || new URL(r.source).hostname, d: r.date }); } catch {}
    const n = {}, t = new Set(); for (const x of v.sort((a, b) => b.d - a.d)) { const k = x.t.toLowerCase().slice(0, 50); if (x.t.length < (/zh|ja|ko/.test(l) ? 12 : 28) || t.has(k) || LISTA.test(x.t) || !/^https:/.test(x.u) || !(x.d > Date.now() - 7 * 864e5) || !(classify(x.t, '') || countriesIn(x.t, l).length) || (n[x.s] = (n[x.s] || 0) + 1) > 4) continue; t.add(k); o.push({ ...x, l, d: Math.round(Math.min(x.d, Date.now()) / 1000) }); if (t.size >= 12) break; } };
  while (ls.length) await Promise.all(ls.splice(0, 5).map(um)); return o;
}

// Seções do Google Notícias (cada uma reúne milhares de veículos), por idioma e país.
const SECOES = { WORLD: '', BUSINESS: 'mercados', TECHNOLOGY: 'tecnologia', SCIENCE: 'ciencia', HEALTH: 'saude', SPORTS: 'esportes', ENTERTAINMENT: 'famosos' };
const EDICOES = ['pt-BR|BR|BR:pt-419', 'en-US|US|US:en', 'es-419|MX|MX:es-419', 'pt-PT|PT|PT:pt-150', 'en-GB|GB|GB:en', 'en-IN|IN|IN:en', 'es|ES|ES:es', 'es-419|AR|AR:es-419', 'es-419|CO|CO:es-419', 'en-AU|AU|AU:en', 'en-NG|NG|NG:en', 'en-ZA|ZA|ZA:en', 'fr|FR|FR:fr', 'de|DE|DE:de', 'it|IT|IT:it', 'ja|JP|JP:ja', 'ko|KR|KR:ko', 'ru|RU|RU:ru', 'ar|EG|EG:ar', 'hi|IN|IN:hi', 'tr|TR|TR:tr', 'id|ID|ID:id', 'en-PH|PH|PH:en', 'en-KE|KE|KE:en', 'en-CA|CA|CA:en'];
// Assuntos que não têm seção própria: busca por palavra, nos três idiomas com mais notícias.
const BUSCAS = {
  fofoca: ['fofoca famosos', 'celebrity gossip', 'farándula famosos'], tv: ['novela OR série OR "reality show"', '"TV series" OR "reality show"', 'serie OR telenovela OR reality'], pop: ['"cultura pop" OR k-pop OR anime', '"pop culture" OR k-pop OR anime', '"cultura pop" OR k-pop OR anime'], moda: ['moda OR "semana de moda"', 'fashion', 'moda tendencias'], internet: ['viralizou OR influenciador', 'viral OR influencer', 'viral OR influencer'], animais: ['animais OR pets', 'animals OR pets', 'animales OR mascotas'],
  acoes: ['Ibovespa OR ações bolsa', '"stock market"', 'bolsa de valores acciones'], cripto: ['bitcoin OR criptomoedas', 'bitcoin OR crypto', 'bitcoin OR criptomonedas'], commodities: ['commodities OR "preço do petróleo" OR "preço do ouro"', '"oil prices" OR "gold price" OR commodities', '"precio del petróleo" OR "precio del oro"'], mineracao: ['mineração OR "terras raras"', 'mining OR "rare earths"', 'minería OR litio'], imoveis: ['"fundos imobiliários" OR imóveis', '"real estate" OR "housing market"', 'inmobiliario OR vivienda'], negocios: ['empresas negócios', 'company acquisition OR CEO', 'empresas negocios'], agro: ['agronegócio OR safra', 'farmers OR crops', 'agricultura OR cosecha'],
  carros: ['carros elétricos OR montadora', '"electric cars" OR automaker', 'coches eléctricos OR automotriz'], motor: ['"Fórmula 1" OR MotoGP', '"Formula 1" OR MotoGP', '"Fórmula 1" OR MotoGP'], basquete: ['NBA basquete', 'NBA', 'NBA baloncesto'], lutas: ['UFC OR boxe', 'UFC OR boxing', 'UFC OR boxeo'],
};
export async function pullBuscas(store, quantas = 14) {
  if (!GOOGLE) return 0;
  const fila = Object.keys(BUSCAS).flatMap(g => [0, 1, 2].map(i => `${g}|${i}`)).sort((a, b) => (store.google['?' + a] || 0) - (store.google['?' + b] || 0)).slice(0, quantas); let n = 0, ok = 0, err = '';
  await Promise.all(Array.from({ length: 3 }, async () => { while (fila.length) { const k = fila.shift(), [g, i] = k.split('|'), [hl, gl, ceid] = EDICOES[i].split('|'), l = hl.slice(0, 2); try {
    for (const r of parseRss(await xml(`https://news.google.com/rss/search?q=${encodeURIComponent(BUSCAS[g][i] + ' when:1d')}&hl=${hl}&gl=${gl}&ceid=${ceid}`)).slice(0, 60)) { const s = r.source ? new URL(r.source).hostname.replace(/^www\./, '') : 'news.google.com'; if (r.sourceName && r.title.endsWith(' - ' + r.sourceName)) r.title = r.title.slice(0, -r.sourceName.length - 3); r.desc = ''; const a = toItem(r, l, s, undefined, g) || toItem(r, l, s, gl, g); if (!a) continue; if (!a.g.includes(g) && TAGS[g].re.test(a.t)) a.g.unshift(g); if (store.add(a)) n++; }
    store.google['?' + k] = Date.now(); ok++; } catch (e) { err = e.message; } } }));
  health['google-buscas'] = { ok, n, err, nome: 'Google Notícias, por assunto' }; return n;
}
/** Lê algumas seções por rodada, começando pelas que estão há mais tempo sem leitura. */
export async function pullTemas(store, quantas = 26) {
  if (!GOOGLE) return 0;
  const todas = EDICOES.flatMap(e => Object.keys(SECOES).map(s => `${e}|${s}`)), dono = k => { const i = EDICOES.findIndex(e => k.startsWith(e + '|')); return i < 3 ? 3 : i < 9 ? 1.6 : 1; };
  const fila = todas.sort((a, b) => (Date.now() - (store.google['#' + b] || 0)) * dono(b) - (Date.now() - (store.google['#' + a] || 0)) * dono(a)).slice(0, quantas); let n = 0, ok = 0, err = '';
  await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) { const k = fila.shift(), [hl, gl, ceid, sec] = k.split('|'), l = hl.slice(0, 2); try {
    for (const r of parseRss(await xml(`https://news.google.com/rss/headlines/section/topic/${sec}?hl=${hl}&gl=${gl}&ceid=${ceid}`))) { const s = r.source ? new URL(r.source).hostname.replace(/^www\./, '') : 'news.google.com'; if (r.sourceName && r.title.endsWith(' - ' + r.sourceName)) r.title = r.title.slice(0, -r.sourceName.length - 3); r.desc = ''; const a = toItem(r, l, s, undefined, SECOES[sec] || undefined) || toItem(r, l, s, gl, SECOES[sec] || undefined); if (a && store.add(a)) n++; }
    store.google['#' + k] = Date.now(); ok++; } catch (e) { err = e.message; } } }));
  health['google-secoes'] = { ok, n, err, nome: 'Google Notícias, seções' }; return n;
}
/** Situação das fontes, para a página "Fontes das notícias". */
export const saude = store => ({ gen: Math.round(Date.now() / 1000), itens: store.items.size, gdelt: store.lastSlot, fontes: Object.entries(feedHealth).map(([u, h]) => ({ f: h.nome || u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60), ok: !!h.ok, n: h.n || 0, ...(h.ok ? {} : { e: String(h.err).slice(0, 60) }) })) });
