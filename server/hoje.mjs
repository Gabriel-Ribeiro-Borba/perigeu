// Trends do dia: música, filme e livro mais pedidos (listas públicas da Apple) e a página mais lida da Wikipédia, por país e idioma.
// Guardamos só título, autor, capa, endereço e o trecho de demonstração que a própria Apple oferece.
import { decode } from './classify.mjs';
export const LOJAS = { pt: ['br', 'pt'], en: ['us', 'gb'], es: ['mx', 'es', 'ar'], fr: ['fr'], de: ['de'], it: ['it'], ru: ['kz'], ar: ['eg', 'sa'], hi: ['in'], zh: ['tw', 'hk'], ja: ['jp'] };
const UA = { 'user-agent': 'Perigeu/1.0 (+https://gabriel-ribeiro-borba.github.io/perigeu/)' }, pega = async (u, ms = 20000) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(`${r.status} ${new URL(u).host}`); return r.json(); };
const capa = (u, n = 400) => (u || '').replace(/\/\d+x\d+(bb|h|w)?[^/]*\.(png|jpg|webp)$/, `/${n}x${n}bb.jpg`), txt = s => decode(String(s || '')).trim();
export async function musicas(p) {
  const l = (await pega(`https://rss.marketingtools.apple.com/api/v2/${p}/music/most-played/25/songs.json`)).feed.results.filter(x => !/^expl/i.test(x.contentAdvisoryRating || '')).slice(0, 5); if (!l.length) return [];
  const d = Object.fromEntries((await pega(`https://itunes.apple.com/lookup?id=${l.map(x => x.id).join()}&country=${p}&entity=song`)).results.map(x => [x.trackId, x]));
  return l.map(x => ({ n: txt(x.name), a: txt(x.artistName), u: x.url, c: capa(x.artworkUrl100), p: d[x.id]?.previewUrl || null }));
}
export async function livros(p) { return (await pega(`https://rss.marketingtools.apple.com/api/v2/${p}/books/top-paid/10/books.json`)).feed.results.slice(0, 3).map(x => ({ n: txt(x.name), a: txt(x.artistName), u: x.url, c: capa(x.artworkUrl100) })); }
export async function filmes(p) {
  const e = [].concat((await pega(`https://itunes.apple.com/${p}/rss/topmovies/limit=5/json`)).feed.entry || []);
  return e.slice(0, 3).map(x => { const ls = [].concat(x.link || []); return { n: txt(x['im:name'].label), a: txt(x['im:artist']?.label), g: txt(x.category?.attributes?.label), u: ls.find(z => z.attributes.rel === 'alternate')?.attributes.href, c: (x['im:image'] || []).at(-1)?.label.replace(/\/\d+x\d+bb\.png$/, '/400x600bb.jpg'), p: ls.find(z => /video/.test(z.attributes.type || ''))?.attributes.href || null, r: txt(x.summary?.label).slice(0, 220) }; });
}
// páginas de serviço e temas que não combinam com uma vitrine pública
const FORA = /^(Main_Page|Wikip|Wikipedia|Special|Especial|Spécial|Spezial|Speciale|Служебная|خاص|विशेष|特別|特殊|Portal|Port|File|Ficheiro|Archivo|Ajuda|Help|User|Usu|Template|\.|-$)|:|porn|xxx|sex|hentai|nude|xvideos|onlyfans|^\d+$/i;
export async function maisLidas(l) {
  const d = new Date(Date.now() - 864e5 * 1.3), v = (await pega(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/${l}.wikipedia/all-access/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`)).items[0].articles.filter(a => !FORA.test(a.article)).slice(0, 9), o = [];
  const q = await pega(`https://${l}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=description|pageimages|pageprops&piprop=thumbnail&pithumbsize=400&titles=${encodeURIComponent(v.map(a => a.article).join('|'))}`), por = new Map(); for (const p of q.query.pages) por.set(p.title, p); for (const r of [...(q.query.normalized || []), ...(q.query.redirects || [])].reverse()) if (por.has(r.to)) por.set(r.from, por.get(r.to));
  for (const a of v) { const p = por.get(a.article) || por.get(a.article.replace(/_/g, ' ')); if (!p || p.missing || p.pageprops?.disambiguation !== undefined) continue; const ja = o.find(y => y.n === p.title); if (ja) { ja.v += a.views; continue; } /* dois endereços que levam à mesma página: soma */ o.push({ n: p.title, d: p.description || '', v: a.views, u: `https://${l}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`, c: p.thumbnail?.source || null }); if (o.length === 5) break; } return o.sort((x, y) => y.v - x.v);
}
/** A cada rodada renova só os quatro países e idiomas mais antigos: a Apple e a Wikipédia recusam quem pede tudo de uma vez. O que falhar fica com o anterior por até dois dias. */
export async function pullHoje(antes = {}, { n = 4, pausa = 700 } = {}) {
  const z = Math.round(Date.now() / 1000), o = { gen: z, m: { ...antes.m }, f: { ...antes.f }, l: { ...antes.l }, w: { ...antes.w }, q: { ...antes.q }, erros: [] }, dorme = () => new Promise(r => setTimeout(r, pausa)), velho = k => (o.q[k] || 0) < z - 5 * 3600;
  const faz = async (g, k, f) => { try { const v = await f(k); if (!v.length) throw Error('vazio'); o[g][k] = v; o.q[g + k] = z; } catch (e) { if ((o.q[g + k] || 0) < z - 2 * 86400) delete o[g][k]; o.erros.push(`${g} ${k}: ${e.message}`); } await dorme(); };
  const lojas = Object.values(LOJAS).flat().filter(p => velho('m' + p) || velho('f' + p)).sort((a, b) => (o.q['m' + a] || 0) - (o.q['m' + b] || 0)).slice(0, n); for (const p of lojas) { await faz('m', p, musicas); await faz('f', p, filmes); await faz('l', p, livros); }
  for (const l of Object.keys(LOJAS).filter(l => velho('w' + l)).sort((a, b) => (o.q['w' + a] || 0) - (o.q['w' + b] || 0)).slice(0, n)) await faz('w', l, maisLidas); return o;
}
