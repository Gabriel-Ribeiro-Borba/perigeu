// Pesquisa no arquivo de 60 dias, dentro do navegador: lê um pacote por dia, do mais novo ao mais antigo.
import { D, extra, pacote, traducoes } from './data.js';
import { I, t } from './i18n.js';
import { TAGS } from './topics.js';
import { W } from './live.js';
import { legivel, C, fold, tag } from './util.js';
let nomes = null; const aprende = () => { if (nomes) return; nomes = new Map(); for (const c of D.geo.list) for (const x of [c.n, c.pt, c.en, c.es]) if (x) nomes.set(fold(x), c.id); for (const [k, v] of [['eua', 'US'], ['usa', 'US'], ['estados unidos', 'US'], ['uk', 'GB'], ['inglaterra', 'GB'], ['england', 'GB'], ['holanda', 'NL'], ['coreia', 'KR']]) nomes.set(k, v); };
/** Entende o pedido: "frase exata", nomes de países (em qualquer idioma) e assuntos conhecidos. */
export function entende(q) {
  aprende(); let s = fold(q).replace(/[“”]/g, '"'), frases = [], paises = [], g = null; s = s.replace(/"([^"]{2,})"/g, (_, f) => { frases.push(f.trim()); return ' '; });
  for (const [n, id] of [...nomes].sort((a, b) => b[0].length - a[0].length)) if (n.length > 2 && (` ${s} `).includes(` ${n} `)) { paises.push(id); s = (` ${s} `).replace(` ${n} `, ' '); }
  const VAZIA = new Set('a o as os um uma de da do das dos e em no na nos nas para por com sobre que se ao the of in on for and to is what la el los las del y en un una por para que es con le les des et du au aux der die das und von im'.split(' ')), resto = s.replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && !VAZIA.has(w));
  const alvo = resto.join(' '); for (const k in TAGS) if (fold(tag(k)) === alvo || k === alvo.replace(/\s/g, '')) g = k; return { orig: q, palavras: resto, frases, paises: [...new Set(paises)], g, vazio: !resto.length && !frases.length && !paises.length };
}
/** Linha do arquivo: [título, site, idioma, países, editoria, assunto, hora, endereço, portais, id]. */
export const vira = r => ({ i: r[9] || 'q' + r[7], t: r[0], s: r[1], l: r[2], c: r[3].match(/../g) || [], k: r[4], g: [r[5]], d: r[6], u: r[7], n: r[8], arq: 1 });
const PAL = s => fold(s).replace(/\s*\(.*\)/, '').trim(), memoria = new Map();
/** O mesmo termo em outros idiomas, pelos títulos da Wikipédia: "vacina" também encontra "vaccine", "vacuna", "Impfstoff". */
export async function outrosIdiomas(q) {
  const k = PAL(q.replace(/"/g, '')); if (k.length < 4 || k.split(' ').length > 4) return []; if (memoria.has(k)) return memoria.get(k); let o = [];
  try { const r = await fetch(`https://${I.l}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(q.replace(/"/g, '').trim())}&redirects=1&prop=langlinks&lllimit=500&format=json&origin=*`, { signal: AbortSignal.timeout(6000) }), p = Object.values((await r.json()).query.pages)[0]; o = (p.langlinks || []).filter(x => ['en', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'ar', 'tr', 'nl', 'pl', 'uk', 'ja', 'zh', 'id'].includes(x.lang)).map(x => PAL(x['*'])).filter(x => x.length > (/[^\x00-\x7f]/.test(x) ? 1 : 3)); o = [...new Set(o)].filter(x => x !== k && !x.startsWith(k)); memoria.set(k, o); } catch {} return o;
}
const teste = p => { const alt = (p.alts || []).map(x => /^[\x00-\x7f\u00c0-\u024f\u0400-\u04ff]+$/.test(x) ? new RegExp('(^|[^\\p{L}\\p{N}])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u') : { test: f => f.includes(x) }); const re = p.palavras.map(w => new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u')); return r => { if (p.paises.some(c => !r[3].includes(c) || r[3].indexOf(c) % 2)) return false; if (p.g && r[5] === p.g) return true; if (!re.length && !p.frases.length) return !!p.paises.length; const f = fold(r[0]); return (re.every(x => x.test(f)) && p.frases.every(x => f.includes(x))) || alt.some(x => x.test(f)); }; };
// ---------- erro de digitação ----------
const vocab = new Map(), lidosV = new WeakSet(), aprendeV = l => { if (lidosV.has(l)) return; lidosV.add(l); for (const r of l) if (r[2] === I.l || r[2] === 'en') for (const w of fold(r[0]).split(/[^\p{L}\p{N}]+/u)) if (w.length > 3) vocab.set(w, (vocab.get(w) || 0) + 1); };
const dobra = w => w.replace(/(.)\1+/g, '$1');
/** Quantas letras separam duas palavras (troca de vizinhas conta uma só). Passou de m, desiste. */
export function longe(a, b, m = 2) { if (Math.abs(a.length - b.length) > m) return 9; let p = [], q = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const r = [i]; let mn = i; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); mn = Math.min(mn, r[j]); } if (mn > m) return 9; p = q; q = r; } return q[b.length]; }
/** Troca cada palavra desconhecida pela mais parecida entre as que aparecem nas notícias, nos países e nos assuntos. Devolve '' se não houver o que corrigir. */
export function corrige(q) {
  aprende(); const certas = new Map(vocab); for (const n of nomes.keys()) for (const w of n.split(' ')) if (w.length > 3) certas.set(w, (certas.get(w) || 0) + 60); for (const k in TAGS) for (const w of fold(tag(k)).split(/[^\p{L}]+/u)) if (w.length > 3) certas.set(w, (certas.get(w) || 0) + 60);
  let mudou = false; const o = q.replace(/[\p{L}]{4,}/gu, w => { const f = fold(w); if ((certas.get(f) || 0) > 3) return w; const m = f.length < 6 ? 1 : 2; let melhor = '', nota = 0; for (const [c, n] of certas) { if (n < 4) continue; const d = dobra(c) === dobra(f) ? .5 : c[0] === f[0] || f.length > 6 ? longe(f, c, m) : 9; if (d > m) continue; const p = Math.log2(1 + n) / (1 + d * d * 2.2); if (p > nota) { nota = p; melhor = c; } } if (!melhor) return w; mudou = true; return melhor; });
  return mudou ? o : '';
}
/** Percorre os dias; chama passo(achadas, diasLidos, totalDias) e devolve tudo. Pare devolvendo false em passo. */
export async function procura(q, { dias = 60, passo, todos } = {}) {
  const p = typeof q === 'string' ? entende(q) : q; if (!p.vazio && !p.todos && !p.alts && !p.paises.length) p.alts = await outrosIdiomas(typeof q === 'string' ? q : p.orig || [...p.frases, ...p.palavras].join(' ')); const base = p.todos ? () => true : teste(p), ok = p.filtro ? r => p.filtro(r) && base(r) : base, achou = [], visto = new Set(); if (p.vazio && !p.todos) return { p, l: [] }; p.fora = 0; const junta = r => { if (visto.has(r[7])) return; visto.add(r[7]); const x = vira(r); if (todos || legivel(x)) achou.push(x); else p.fora++; };
  for (const a of W.list) { const r = [a.t, a.s, a.l, a.c.join(''), a.k, a.g[0], a.d, a.u, 1, a.i]; if (ok(r)) junta(r); }
  const idx = (await extra('arquivo')).slice(0, dias + 1); for (let i = 0; i < idx.length; i += 4) { const lote = await Promise.all(idx.slice(i, i + 4).map(async ([k], j) => (await Promise.all([pacote('b', k).catch(() => []), i + j < 8 ? traducoes('b' + k) : null]))[0])); for (const l of lote) { aprendeV(l); for (const r of l) if (ok(r)) junta(r); } if (passo && passo(achou, Math.min(idx.length, i + 4), idx.length) === false) return { p, l: achou, parou: true }; }
  return { p, l: achou };
}
/** Contas usadas pela pesquisa e pelo Entenda. */
export function conta(l, dias = 60) {
  const hj = Math.floor(Date.now() / 864e5), por = Array(dias).fill(0), c = {}, g = {}, s = {}, k = {}; for (const a of l) { const d = hj - Math.floor(a.d / 86400); if (d >= 0 && d < dias) por[dias - 1 - d]++; a.c.slice(0, 3).forEach(x => c[x] = (c[x] || 0) + 1); g[a.g[0]] = (g[a.g[0]] || 0) + 1; s[a.s] = (s[a.s] || 0) + 1; k[a.k] = (k[a.k] || 0) + 1; }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]), sem = por.slice(-7).reduce((a, b) => a + b, 0), ant = por.slice(-14, -7).reduce((a, b) => a + b, 0); return { por, c: top(c).filter(x => D.byId[x[0]]), g: top(g).filter(x => TAGS[x[0]]), s: top(s), k: top(k), sem, ant, tend: ant > 3 ? sem / ant : null };
}
/** Barras por dia, com dica ao passar o mouse. */
export function barras(por, loc, rot) { const mx = Math.max(1, ...por), hj = Math.floor(Date.now() / 864e5), d = i => new Date((hj - por.length + 1 + i) * 864e5).toLocaleDateString(loc, { day: 'numeric', month: 'short', timeZone: 'UTC' }); return `<div class="hist" role="img" aria-label="${rot}">${por.map((n, i) => `<i style="height:${n ? Math.max(4, n / mx * 100) : 1.5}%" data-tip="<b>${d(i)}</b><br>${n}"></i>`).join('')}</div><div class="eixo"><span>${d(0)}</span><span>${t('hojeeixo')}</span></div>`; }
