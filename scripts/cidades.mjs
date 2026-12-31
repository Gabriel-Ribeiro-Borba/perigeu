// Gera public/i18n/cidades.txt, a lista de cidades da busca do Tempo (GeoNames, CC BY 4.0). Uso: node scripts/cidades.mjs <pasta com cities5000.txt e admin1CodesASCII.txt, de download.geonames.org/export/dump>
// Entram cidades com 15 mil habitantes ou mais (5 mil nos países de língua portuguesa) e capitais. Cada linha: nome, país, estado, latitude, longitude, fuso, população em milhares e outros nomes das grandes.
import { readFileSync, writeFileSync } from 'node:fs';
const p = process.argv[2] + '/', PT = new Set('BR PT AO MZ CV GW ST TL'.split(' ')), adm = Object.fromEntries(readFileSync(p + 'admin1CodesASCII.txt', 'utf8').split('\n').map(l => l.split('\t'))), fz = new Map(), es = new Map(), n = (m, k) => { if (!m.has(k)) m.set(k, m.size); return m.get(k); };
const simples = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), l = [];
for (const r of readFileSync(p + 'cities5000.txt', 'utf8').split('\n')) {
  const c = r.split('\t'); if (c.length < 18) continue; const pop = +c[14], cod = c[7], pais = c[8]; if (cod === 'PPLX' || (cod !== 'PPLC' && pop < (PT.has(pais) ? 5000 : 15000))) continue;
  const outros = pop >= 400000 || cod === 'PPLC' ? [...new Map(c[3].split(',').filter(x => x && x.length > 2 && x.length < 26 && !/^[A-Z]{3}$/.test(x) && simples(x) !== simples(c[1])).map(x => [x.toLowerCase(), x])).values()].slice(0, 50).join('|') : '';
  l.push([pop, [c[1], pais, n(es, adm[`${pais}.${c[10]}`] || ''), (+c[4]).toFixed(2), (+c[5]).toFixed(2), n(fz, c[17]), Math.round(pop / 1000), outros].join('\t').trimEnd()]);
}
l.sort((a, b) => b[0] - a[0]); writeFileSync(new URL('../public/i18n/cidades.txt', import.meta.url), [[...fz.keys()].join('|'), [...es.keys()].join('|'), ...l.map(x => x[1])].join('\n')); console.log(l.length, 'cidades');
