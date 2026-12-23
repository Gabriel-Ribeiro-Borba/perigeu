// Congela o estado atual em public/data para o site funcionar sem servidor.
// --sem-rede: usa só o acervo local.  --site: versão do GitHub Pages (com fotos e aviso de atualização).
import { cpSync, existsSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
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
const mundo = s.world(now); mundo.stories = mundo.stories.map(h => ({ ...h, ...r('h:' + h.i) })); writeFileSync(out + 'world.json', lean(mundo));
writeFileSync(out + 'tempo.json', lean(s.timeline(now)));
// arquivo para a pesquisa: um pacote por dia
const arq = s.arquivo(now); rmSync(out + 'b', { recursive: true, force: true }); mkdirSync(out + 'b', { recursive: true }); if (SITE) { for (const k in arq) writeFileSync(`${out}b/${k}.json`, `[${arq[k].map(x => JSON.stringify(x)).join(',\n')}]`); }
writeFileSync(out + 'arquivo.json', JSON.stringify(Object.keys(arq).map(Number).sort((a, b) => b - a).map(k => [k, arq[k].length])));
// conexões: lista leve de todos os pares e, em 32 pacotes, as manchetes e o resumo de cada um
const NX = 32, geo = JSON.parse(readFileSync(root + 'public/data/countries.json')), [cx, man] = s.conexoes(now, idx), xs = Array.from({ length: NX }, () => ({})); cx.forEach((c, i) => { const k = c.a + c.b, q = r('r:' + k); if (q.r) c.s = 1; xs[i % NX][k] = { ...q, a: man[k] }; });
rmSync(out + 'x', { recursive: true, force: true }); mkdirSync(out + 'x', { recursive: true }); xs.forEach((o, i) => writeFileSync(`${out}x/${i}.json`, lean(o))); writeFileSync(out + 'conexoes.json', JSON.stringify(cx));
const al = s.aliancas(geo.blocs, now); for (const k in al) Object.assign(al[k], r('b:' + k)); writeFileSync(out + 'blocos.json', lean(al));
const JG = root + 'data/ia/jogos.json', mat = material(s, existsSync(JG) ? JSON.parse(readFileSync(JG)) : null); mkdirSync(root + 'data/ia', { recursive: true }); writeFileSync(JG, JSON.stringify(mat)); writeFileSync(out + 'jogos.json', JSON.stringify(mat));
if (existsSync(root + 'data/ia/ceu.json')) cpSync(root + 'data/ia/ceu.json', out + 'ceu.json');
if (existsSync(root + 'data/ia/voz')) cpSync(root + 'data/ia/voz', out + 'voz', { recursive: true });
let tot = 0; const N = 24, packs = Array.from({ length: N }, () => []);
ids.forEach((id, i) => { const j = lean({ ...s.country(id, now, idx), ...r('p:' + id) }); tot += j.length; packs[i % N].push(`"${id}":${j}`); });
packs.forEach((p, i) => writeFileSync(`${out}c/${i}.json`, `{${p.join(',\n')}}`));
console.log(new Date(now * 1000).toISOString(), ids.length, 'países', (tot / 1e6).toFixed(1), 'MB;', cx.length, 'conexões;', Object.keys(IA).length, 'resumos');
if (SITE) writeFileSync(out + 'version.json', JSON.stringify({ gen: Math.round(now) })); else rmSync(out + 'version.json', { force: true });
