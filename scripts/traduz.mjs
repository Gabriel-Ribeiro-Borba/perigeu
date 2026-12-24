// Traduz as manchetes que aparecem no site para os idiomas da interface e guarda em data/trad/<idioma>.json ({ id: texto }).
// Uso: node scripts/traduz.mjs <segundos> <idiomas separados por vírgula>. Lê a edição montada em public/data (rode scripts/snapshot.mjs --site antes).
// O grupo separa a memória do inglês intermediário, porque três máquinas trabalham ao mesmo tempo.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { abre } from './tradutor.mjs';
const raiz = new URL('..', import.meta.url).pathname, P = raiz + 'public/data/', T = raiz + 'data/trad/', [seg = 480, ids = 'pt,en', grupo = 'a'] = process.argv.slice(2), fim = Date.now() + seg * 1000, ALVOS = ids.split(','), le = f => existsSync(f) ? JSON.parse(readFileSync(f)) : null;
mkdirSync(T, { recursive: true }); const G = Object.fromEntries([...new Set(['en', ...ALVOS])].map(l => [l, le(T + l + '.json') || {}])); if (!ALVOS.includes('en')) G.en = le(`${T}pivo-${grupo}.json`) || {};
// ---------- o que traduzir, do mais visto para o menos visto ----------
const itens = new Map(), poe = (o, onda) => { if (Array.isArray(o)) o.forEach(x => poe(x, onda)); else if (o && typeof o === 'object') { if (o.i && o.l && typeof o.t === 'string' && !itens.has(o.i)) itens.set(o.i, { i: o.i, t: o.t, l: o.l, onda }); if (o.r?.en) { const i = `ia${o.r.at}${o.r.en.length}`; if (!itens.has(i)) itens.set(i, { i, t: o.r.en, l: 'en', onda }); } Object.values(o).forEach(x => x && typeof x === 'object' && poe(x, onda)); } };
for (const f of ['shot', 'world', 'temas', 'blocos', 'tempo', 'jogos', 'ceu']) poe(le(P + f + '.json'), 0);
const cs = readdirSync(P + 'c').flatMap(f => Object.values(le(P + 'c/' + f))); for (const c of cs) poe((c.items || []).slice(0, 12), 1); for (const f of readdirSync(P + 'x')) poe(le(P + 'x/' + f), 2); for (const c of cs) poe((c.items || []).slice(12, 60), 3);
for (const l in G) for (const i in G[l]) if (!itens.has(i)) delete G[l][i]; // o que saiu do site sai da memória
// ---------- conferência ----------
const FEIO = /\b(fod\w*|caralh\w*|porra|merd\w*|put[ao]s?|buceta|fuck\w*|shit\w*|cunt|mierda|joder|putain|merde|cazzo|scheiße)\b/i, OUTRA = { latina: /[\u0400-\u04ff\u0590-\u06ff\u0900-\u0dff\u0e00-\u0e7f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/g }, LAT = new Set(['pt', 'en', 'es', 'fr', 'de', 'it']);
export const ruim = (r, o, l) => !r || r.length < 6 || r.length > o.length * 4 + 40 || (FEIO.test(r) && !FEIO.test(o)) || /(\b[\p{L}]{3,}\b)(?:\W+\1){2,}/iu.test(r) || (LAT.has(l) && (r.match(OUTRA.latina) || []).length > 1);
const arruma = (t, l) => { let s = t.replace(/\s+/g, ' ').trim(); const m = s.replace(/[^\p{L}]/gu, ''); if (m.length > 12 && m === m.toLocaleUpperCase(l) && m !== m.toLocaleLowerCase(l)) s = s[0] + s.slice(1).toLocaleLowerCase(l === 'tr' ? 'tr' : undefined); return s; };
const TRAD = /[這國們說時會對個為與後來學經點實際發現關開東車長門間題體區]/;
// ---------- fila: cada máquina pega lotes do mesmo par, para não ficar trocando de modelo ----------
let feitos = 0, fora = 0; const nada = new Set();
async function roda(lotes) {
  const quatro = await maquinas, resta = lotes.sort((a, b) => a.par < b.par ? -1 : a.par > b.par ? 1 : 0);
  await Promise.all(quatro.map(async (m, n) => { let par = resta[Math.floor(n * resta.length / quatro.length)]?.par; while (resta.length && Date.now() < fim) { let k = resta.findIndex(x => x.par === par); if (k < 0) k = 0; const [b] = resta.splice(k, 1); par = b.par; if (nada.has(par)) continue; try { const r = await m.traduz(b.de, b.para, b.l.map(x => x.txt)); if (!r) { nada.add(par); continue; } b.l.forEach((x, j) => { const ok = !ruim(r[j], x.txt, b.para); G[b.para][x.i] = ok ? r[j] : ''; ok ? feitos++ : fora++; }); } catch (e) { nada.add(par); console.log('par', par, String(e.message || e).slice(0, 120)); } } }));
}
const lotes = (l, de, para) => { const o = []; for (let k = 0; k < l.length; k += 48) o.push({ de, para, par: de + '-' + para, l: l.slice(k, k + 48) }); return o; };
const maquinas = Promise.all(Array.from({ length: 4 }, () => abre())), t0 = Date.now();
for (const onda of [0, 1, 2, 3]) {
  const l = [...itens.values()].filter(x => x.onda === onda), por = {}; for (const x of l) if (x.l !== 'en' && !(x.i in G.en)) { const de = x.l === 'zh' && TRAD.test(x.t) ? 'zh_hant' : x.l; (por[de] ||= []).push({ i: x.i, txt: arruma(x.t, x.l) }); }
  await roda(Object.entries(por).flatMap(([de, v]) => lotes(v, de, 'en')));
  for (const para of ALVOS) if (para !== 'en' && Date.now() < fim) await roda(lotes(l.filter(x => x.l !== para && !(x.i in G[para]) && (x.l === 'en' || G.en[x.i])).map(x => ({ i: x.i, txt: x.l === 'en' ? arruma(x.t, 'en') : G.en[x.i] })), 'en', para));
  console.log('onda', onda, l.length, 'manchetes;', feitos, 'traduções,', fora, 'descartadas,', Math.round((Date.now() - t0) / 1000), 's');
}
for (const l in G) writeFileSync(T + (l === 'en' && !ALVOS.includes('en') ? 'pivo-' + grupo : l) + '.json', JSON.stringify(G[l]));
console.log('faltam:', ALVOS.map(l => `${l} ${[...itens.values()].filter(x => x.l !== l && !(x.i in G[l])).length}`).join(', '), 'de', itens.size); process.exit(0);
