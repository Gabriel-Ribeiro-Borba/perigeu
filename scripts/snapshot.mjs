// Congela o estado atual em public/data para o site funcionar sem servidor.
// --sem-rede: usa só o acervo local.  --site: versão do GitHub Pages (com fotos e aviso de atualização).
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { Store } from '../server/store.mjs';
import { refresh } from '../server/ingest.mjs';
import { pullCountry, pullFeeds } from '../server/rss.mjs';
import { cleanTitle } from '../server/classify.mjs';
import { isTop, rank } from '../server/store.mjs';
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
writeFileSync(out + 'world.json', lean(s.world(now))); writeFileSync(out + 'tempo.json', lean(s.timeline(now))); writeFileSync(out + 'busca.json', lean(s.search(now))); let tot = 0;
const N = 24, packs = Array.from({ length: N }, () => []);
ids.forEach((id, i) => { const j = lean(s.country(id, now, idx)); tot += j.length; packs[i % N].push(`"${id}":${j}`); });
packs.forEach((p, i) => writeFileSync(`${out}c/${i}.json`, `{${p.join(',\n')}}`));
console.log(new Date(now * 1000).toISOString(), ids.length, 'países', (tot / 1e6).toFixed(1), 'MB');
if (SITE) writeFileSync(out + 'version.json', JSON.stringify({ gen: Math.round(now) })); else rmSync(out + 'version.json', { force: true });
