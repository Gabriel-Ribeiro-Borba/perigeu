// Baixa os indicadores do Banco Mundial (CC BY 4.0) usados na página Dados e grava public/data/indicadores.json: o valor mais recente de cada país, com o ano.
// Uso: node scripts/indicadores.mjs. Rode de vez em quando; o Banco Mundial atualiza algumas vezes por ano.
// Só entra série com licença CC BY 4.0. Gasto militar ficou de fora: é do SIPRI, que não libera uso comercial.
import { readFileSync, writeFileSync } from 'node:fs';
import { IND } from '../public/js/indicadores.js';
const P = new URL('../public/data/', import.meta.url), ids = new Set(JSON.parse(readFileSync(new URL('countries.json', P))).list.map(c => c.id)), v = {}, arred = x => +x.toPrecision(Math.abs(x) >= 1e6 ? 6 : 4), ano = new Date().getFullYear();
const pega = async (u, n = 3) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(50000) }); if (!r.ok) throw Error(r.status); return await r.json(); } catch (e) { if (n < 1) throw e; return pega(u, n - 1); } };
await Promise.all(Object.entries(IND).map(async ([k, [, cod]]) => { const m = JSON.stringify(await pega(`https://api.worldbank.org/v2/sources/2/series/${cod}/metadata?format=json`)); if (!/CC BY-4\.0/.test(m)) throw Error(`${cod}: licença diferente de CC BY 4.0`);
  const j = await pega(`https://api.worldbank.org/v2/country/all/indicator/${cod}?format=json&mrnev=1&per_page=400`); v[k] = Object.fromEntries(j[1].filter(x => ids.has(x.country.id) && x.value !== null && ano - x.date <= 12).map(x => [x.country.id, [arred(x.value), +x.date]])); }));
writeFileSync(new URL('indicadores.json', P), JSON.stringify({ em: new Date().toISOString().slice(0, 10), v: Object.fromEntries(Object.keys(IND).map(k => [k, v[k]])) }));
console.log(Object.entries(v).map(([k, x]) => `${k} ${Object.keys(x).length}`).join(', '));
