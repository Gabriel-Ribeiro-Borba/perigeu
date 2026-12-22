// Uma rodada de atualização, usada pelo robô do GitHub (.github/workflows/publicar.yml).
// Completa os arquivos do GDELT que faltam, lê os feeds e renova uma parte dos países no Google Notícias.
import { readFileSync, writeFileSync } from 'node:fs';
import { Store } from '../server/store.mjs';
import { backfill } from '../server/ingest.mjs';
import { feedHealth, pullCountry, pullFeeds } from '../server/rss.mjs';
import { COUNTRIES } from '../server/geo.mjs';

const s = new Store(new URL('../data/store.json.gz', import.meta.url).pathname), t0 = Date.now(), antes = s.items.size;
const tenta = async (nome, f) => { try { console.log(nome + ':', await f()); } catch (e) { console.log(`::warning::${nome} falhou: ${e.message}`); } };
await tenta('Arquivos do GDELT', () => backfill(s, { full: 12, hourly: 72, perDay: 4, concurrency: 4 }));
await tenta('Notícias novas dos feeds', async () => (await pullFeeds(s)).length);
// Google Notícias: os 45 países há mais tempo sem consulta, com os mais noticiados voltando antes
const st = s.stats(), peso = id => (Date.now() - (s.google[id] || 0)) * (1 + Math.log10(1 + (st[id]?.n || 0)));
const fila = Object.keys(COUNTRIES).sort((a, b) => peso(b) - peso(a)).slice(0, 45); let novas = 0;
await tenta('Manchetes do Google Notícias', async () => { await Promise.all(Array.from({ length: 3 }, async () => { while (fila.length) { const id = fila.shift(), k = await pullCountry(s, id); if (feedHealth.google?.ok) s.google[id] = Date.now(); novas += k; } })); return novas + (feedHealth.google?.ok ? '' : ` (${feedHealth.google?.err})`); });
// Câmbio do dia, de um mês e de um ano atrás
await tenta('Câmbio', async () => {
  const dia = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), pega = async v => { const r = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${v}/v1/currencies/usd.json`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Error('câmbio ' + r.status); return r.json(); };
  const [a, m, y] = await Promise.all([pega('latest'), pega(dia(30).replaceAll('-0', '-').replaceAll('-', '.')), pega(dia(365).replaceAll('-0', '-').replaceAll('-', '.'))]);
  const f = new URL('../public/data/countries.json', import.meta.url), g = JSON.parse(readFileSync(f)); g.fxd = [a.date, m.date, y.date];
  for (const c of g.list) { const k = c.cur?.[0].toLowerCase(); if (k && a.usd[k]) c.fx = [a, m, y].map(x => x.usd[k] ? +x.usd[k].toPrecision(6) : null); }
  writeFileSync(f, JSON.stringify(g)); return a.date;
});
if (!s.items.size) { console.error('Nenhuma notícia no acervo; nada para publicar.'); process.exit(1); }
if (s.items.size !== antes || novas) s.updated = Date.now();
s.prune(); s.save();
console.log(`${antes} → ${s.items.size} notícias em ${Math.round((Date.now() - t0) / 1000)} s; GDELT até ${s.lastSlot.a}`, 'fontes:', Object.entries(feedHealth).map(([u, h]) => `${u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 34)} ${h.ok ? 'ok' : h.err}`).join(' | '));
