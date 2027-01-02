// Congela o estado atual em public/data para o site funcionar sem servidor.
// --sem-rede: usa só o acervo local.  --site: versão do GitHub Pages (com fotos e aviso de atualização).
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { Store } from '../server/store.mjs';
import { refresh } from '../server/ingest.mjs';
import { pullCountry, pullFeeds } from '../server/rss.mjs';
import { cleanTitle } from '../server/classify.mjs';
import { isTop, rank } from '../server/store.mjs';
import { vencido } from '../server/confere.mjs';
import { material } from '../server/jogos.mjs';
import editorial, { FEITO } from '../content/editorial.mjs';
const root = new URL('..', import.meta.url).pathname, s = new Store(root + 'data/store.json.gz');
const tem = f => process.argv.includes(f), SITE = tem('--site');
if (!tem('--sem-rede') && !SITE) { await refresh(s).catch(e => console.error(e.message)); await pullFeeds(s);
  const fila = JSON.parse(readFileSync(root + 'public/data/countries.json')).list.map(c => c.id); let n = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (fila.length) { const k = await pullCountry(s, fila.shift()); n += k; } })); console.log('Google Notícias:', n, 'manchetes');
  s.updated = Date.now(); s.prune(); s.save(); }
const pt = JSON.parse(readFileSync(root + 'content/traducoes.json')); for (const a of s.items.values()) a.t = cleanTitle(a.t, a.s);
const now = Math.max(s.updated / 1000, 0), ids = JSON.parse(readFileSync(root + 'public/data/countries.json')).list.map(c => c.id), idx = s.index(), out = root + 'public/data/';
const tr = v => v && typeof v === 'object' && v.i && v.t && pt[v.i] ? { ...v, pt: pt[v.i] } : v;
const lean = o => JSON.stringify(o, (k, v) => k === 'm' && !SITE ? undefined : tr(v));
rmSync(out + 'c', { recursive: true, force: true }); mkdirSync(out + 'c', { recursive: true });
const all = [...s.items.values()].filter(a => now - a.d < 1.6 * 86400 && ['pt', 'en', 'es'].includes(a.l)).sort((a, b) => (isTop(b.s) - isTop(a.s)) * 12 + rank(b) - rank(a));
writeFileSync(out + 'editorial.json', JSON.stringify({ gen: FEITO, items: editorial.map(({ re, ...e }) => { const seen = new Set(), a = all.filter(x => re.test(x.t) && x.c.some(c => e.c.slice(0, 2).includes(c)) && !seen.has(x.s) && seen.add(x.s)).slice(0, 5).map(x => ({ s: x.s, u: x.u, t: x.t })); if (a.length < 2) console.log('poucas fontes:', e.t, a.length); return { ...e, a }; }) }));
// resumos do robô (data/ia/resumos.json, ver scripts/resumos.mjs)
const IA = existsSync(root + 'data/ia/resumos.json') ? JSON.parse(readFileSync(root + 'data/ia/resumos.json')) : {}, r = k => { const g = IA[k]; return g && !vencido(k, g) && now - g.at < 2 * 86400 ? { r: { pt: g.pt, en: g.en, es: g.es, at: g.at } } : {}; };
const mundo = s.world(now); mundo.stories = mundo.stories.map(h => ({ ...h, ...r('h:' + h.i) })); // as notícias de cada assunto vão num arquivo à parte, que o site busca depois de abrir
if (SITE) { const leve = { ...mundo, tags: Object.fromEntries(Object.entries(mundo.tags).map(([g, v]) => [g, { ...v, a: [] }])) }; writeFileSync(out + 'world.json', lean(leve)); writeFileSync(out + 'temas.json', lean(Object.fromEntries(Object.entries(mundo.tags).map(([g, v]) => [g, v.a])))); } else writeFileSync(out + 'world.json', lean(mundo));
writeFileSync(out + 'tempo.json', lean(s.timeline(now)));
// arquivo para a pesquisa: um pacote por dia
const arq = s.arquivo(now); rmSync(out + 'b', { recursive: true, force: true }); mkdirSync(out + 'b', { recursive: true }); if (SITE) { for (const k in arq) writeFileSync(`${out}b/${k}.json`, `[${arq[k].map(x => JSON.stringify(x)).join(',\n')}]`); }
rmSync(out + 'f', { recursive: true, force: true }); if (SITE) { mkdirSync(out + 'f', { recursive: true }); const fs = s.fotos(arq); for (const k in fs) writeFileSync(`${out}f/${k}.json`, JSON.stringify(fs[k])); }
writeFileSync(out + 'arquivo.json', JSON.stringify(Object.keys(arq).map(Number).sort((a, b) => b - a).map(k => [k, arq[k].length])));
// conexões: lista leve de todos os pares e, em 32 pacotes, as manchetes e o resumo de cada um
const NX = 32, geo = JSON.parse(readFileSync(root + 'public/data/countries.json')), [cx, man] = s.conexoes(now, idx), xs = Array.from({ length: NX }, () => ({})); cx.forEach((c, i) => { const k = c.a + c.b, q = r('r:' + k); if (q.r) c.s = 1; xs[i % NX][k] = { ...q, a: man[k] }; });
rmSync(out + 'x', { recursive: true, force: true }); mkdirSync(out + 'x', { recursive: true }); xs.forEach((o, i) => writeFileSync(`${out}x/${i}.json`, lean(o))); writeFileSync(out + 'conexoes.json', JSON.stringify(cx));
const al = s.aliancas(geo.blocs, now); for (const k in al) Object.assign(al[k], r('b:' + k)); writeFileSync(out + 'blocos.json', lean(al));
const JG = root + 'data/ia/jogos.json', mat = material(s, existsSync(JG) ? JSON.parse(readFileSync(JG)) : null); mkdirSync(root + 'data/ia', { recursive: true }); writeFileSync(JG, JSON.stringify(mat)); writeFileSync(out + 'jogos.json', JSON.stringify(mat));
// checagens por idioma, para a página Checar baixar só o seu; a do inglês serve de apoio aos demais
{ const f = root + 'data/ia/checa.json', l = existsSync(f) ? JSON.parse(readFileSync(f)) : JSON.parse(readFileSync(root + 'content/checagens.json')), por = {}; for (const x of l) (por[x.l] ||= []).push([x.t, x.u, x.s, x.d, x.v || '']); mkdirSync(out + 'fc', { recursive: true }); for (const k in por) writeFileSync(`${out}fc/${k}.json`, JSON.stringify(por[k])); }
if (existsSync(root + 'data/ia/hoje.json')) cpSync(root + 'data/ia/hoje.json', out + 'hoje.json');
if (existsSync(root + 'data/ia/mercado.json')) cpSync(root + 'data/ia/mercado.json', out + 'mercado.json');
// jornais: [site, notícias em 60 dias, idioma, países que mais cobre, assuntos]
{ const J = {}; for (const a of s.items.values()) { const j = J[a.s] ||= { n: 0, l: {}, c: {}, g: {} }; j.n++; j.l[a.l] = (j.l[a.l] || 0) + 1; j.c[a.c[0]] = (j.c[a.c[0]] || 0) + 1; j.g[a.g[0]] = (j.g[a.g[0]] || 0) + 1; } const top = (o, n) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => x[0]); writeFileSync(out + 'jornais.json', JSON.stringify(Object.entries(J).filter(([d, j]) => j.n > 5 && d.includes('.') && d !== 'news.google.com').sort((x, y) => y[1].n * (isTop(y[0]) ? 4 : 1) - x[1].n * (isTop(x[0]) ? 4 : 1)).slice(0, 2500).map(([d, j]) => [d, j.n, top(j.l, 1)[0], top(j.c, 3).join(''), top(j.g, 2)]))); }
// shot: o que aconteceu e o que isso muda, em uma frase cada
const shot = mundo.stories.flatMap(h => { const g = IA['s:' + h.i]; return g && now - g.at < 2 * 86400 ? [{ id: h.i, at: g.at, pt: g.pt, es: g.es, en: Object.fromEntries(['o', 'i'].map(k => [k, { i: `s${k}${g.at}${h.i}`, t: g.en[k], l: 'en' }])) }] : []; }); writeFileSync(out + 'shot.json', JSON.stringify(shot));
if (existsSync(root + 'data/ia/ceu.json')) cpSync(root + 'data/ia/ceu.json', out + 'ceu.json');
{ // as gravações das duas máquinas viram uma pasta e um índice só
  const clipes = {}; rmSync(out + 'voz', { recursive: true, force: true }); mkdirSync(out + 'voz', { recursive: true }); for (const g of ['pt', 'en', 'es', 'c', 'd', 'e']) { const d = `${root}data/ia/voz-${g}/`; if (!existsSync(d + 'indice.json')) continue; for (const [i, x] of Object.entries(JSON.parse(readFileSync(d + 'indice.json')).clipes)) for (const l in x) if (existsSync(d + x[l])) { cpSync(d + x[l], out + 'voz/' + x[l]); (clipes[i] ||= {})[l] = x[l]; } }
  writeFileSync(out + 'voz/indice.json', JSON.stringify({ clipes })); }
// traduções do robô (data/trad, ver scripts/traduz.mjs), separadas nos mesmos pacotes das notícias
const TRAD = existsSync(root + 'data/trad') ? readdirSync(root + 'data/trad').filter(f => /^[a-z]{2}\.json$/.test(f)).map(f => [f.slice(0, 2), JSON.parse(readFileSync(root + 'data/trad/' + f))]) : []; rmSync(out + 't', { recursive: true, force: true });
const traduz = (nome, ...obs) => { const v = new Map(), anda = o => { if (Array.isArray(o)) o.forEach(anda); else if (o && typeof o === 'object') { if (o.i && o.l && typeof o.t === 'string') v.set(o.i, o.l); if (o.r?.en) v.set(`ia${o.r.at}${o.r.en.length}`, 'en'); for (const k in o) if (o[k] && typeof o[k] === 'object') anda(o[k]); } }; anda(obs); for (const [l, t] of TRAD) { const p = {}; for (const [i, ol] of v) if (ol !== l && t[i]) p[i] = t[i]; mkdirSync(`${out}t/${l}`, { recursive: true }); writeFileSync(`${out}t/${l}/${nome}.json`, JSON.stringify(p)); } };
let tot = 0; const N = 24, packs = Array.from({ length: N }, () => []);
ids.forEach((id, i) => { const j = lean({ ...s.country(id, now, idx), ...r('p:' + id) }); tot += j.length; packs[i % N].push(`"${id}":${j}`); });
packs.forEach((p, i) => { const txt = `{${p.join(',\n')}}`; writeFileSync(`${out}c/${i}.json`, txt); traduz('c' + i, JSON.parse(txt)); }); xs.forEach((o, i) => traduz('x' + i, o)); if (existsSync(root + 'data/ia/ceu.json')) traduz('cu', JSON.parse(readFileSync(root + 'data/ia/ceu.json')).surtos || []); traduz('jg', { man: mat.man, lin: mat.lin }); traduz('w', { ...mundo, tags: 0 }, shot); traduz('g', mundo.tags); traduz('al', al); traduz('td', s.timeline(now));
// na pesquisa, um pacote por dia da última semana
Object.keys(arq).sort((a, b) => b - a).slice(0, 8).forEach(k => traduz('b' + k, arq[k].map(r => ({ i: r[9], l: r[2], t: r[0] }))));
console.log(new Date(now * 1000).toISOString(), ids.length, 'países', (tot / 1e6).toFixed(1), 'MB;', cx.length, 'conexões;', Object.keys(IA).length, 'resumos');
if (SITE) writeFileSync(out + 'version.json', JSON.stringify({ gen: Math.round(now) })); else rmSync(out + 'version.json', { force: true });
