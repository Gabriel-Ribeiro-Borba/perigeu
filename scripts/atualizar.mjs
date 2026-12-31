// Uma rodada de atualização, usada pelo robô do GitHub (.github/workflows/publicar.yml).
// Completa os arquivos do GDELT que faltam, lê os feeds e renova uma parte dos países no Google Notícias.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pullHoje } from '../server/hoje.mjs';
import { pullAcervo } from '../server/checa.mjs';
import { pullCeu } from '../server/ceu.mjs';
import { Store } from '../server/store.mjs';
import { backfill } from '../server/ingest.mjs';
import { feedHealth, saude, pullChecagem, pullCountry, pullFeeds, pullBuscas, pullTemas } from '../server/rss.mjs';
import { COUNTRIES, countriesIn } from '../server/geo.mjs';
import { toItem } from '../public/js/core/wire.js';

const lugar = f => new URL('../data/' + f, import.meta.url).pathname, t0 = Date.now(); let s = new Store(lugar('store.json.gz'));
// 31/12/2026, uma vez só: o acervo volta a ser o de antes do corte de fontes (com fotos, Google Notícias e feeds); a rodada completa o que falta e, no fim, soma o que entrou depois
const recente = existsSync(lugar('antes/store.json.gz')) && !s.google._antes ? s : null; if (recente) { const v = new Store(lugar('antes/store.json.gz')); if (v.items.size > 20000) { v.file = s.file; s = v; } s.google._antes = Date.now(); console.log(`acervo de antes: ${v.items.size}; o recente: ${recente.items.size}`); }
const antes = s.items.size;
// países que já foram confundidos com o vizinho de nome parecido (corrigido em geo.js): relê as manchetes guardadas
for (const a of s.items.values()) if (a.c.some(c => ['CG', 'SD', 'GN', 'CD'].includes(c))) { const c = countriesIn(a.t, a.l); if (c.length) a.c = c; }
const tenta = async (nome, f) => { try { console.log(nome + ':', await f()); } catch (e) { console.log(`::warning::${nome} falhou: ${e.message}`); } };
await tenta('Arquivos do GDELT', () => backfill(s, { full: 12, hourly: 72, perDay: 4, concurrency: 4, max: 110 }));
await tenta('Notícias novas dos feeds', async () => (await pullFeeds(s)).length);
await tenta('Seções do Google Notícias', () => pullTemas(s, 12));
await tenta('Assuntos do Google Notícias', () => pullBuscas(s, 6));
// uma vez só: põe os 17 assuntos criados em 23/12/2026 nas notícias que já estavam guardadas
if (!s.google['~57']) { const { classify } = await import('../server/classify.mjs'), novos = new Set('acoes cripto commodities mineracao imoveis negocios agro carros motor basquete lutas tv pop fofoca moda internet animais'.split(' ')); let n = 0; for (const a of s.items.values()) { const c = classify(a.t, a.u), g = c?.k === a.k ? c.tags.filter(x => novos.has(x)) : []; if (g.length) { a.g = [...new Set([...g, ...a.g])].slice(0, 4); n++; } } s.google['~57'] = Date.now(); console.log('assuntos novos em', n, 'notícias antigas'); }
// Google Notícias: os 45 países há mais tempo sem consulta, com os mais noticiados voltando antes
const st = s.stats(), peso = id => (Date.now() - (s.google[id] || 0)) * (1 + Math.log10(1 + (st[id]?.n || 0)));
const fila = Object.keys(COUNTRIES).sort((a, b) => peso(b) - peso(a)).slice(0, 28); let novas = 0;
await tenta('Manchetes do Google Notícias', async () => { await Promise.all(Array.from({ length: 3 }, async () => { while (fila.length) { const id = fila.shift(), k = await pullCountry(s, id); if (feedHealth.google?.ok) s.google[id] = Date.now(); novas += k; } })); return novas + (feedHealth.google?.ok ? '' : ` (${feedHealth.google?.err})`); });
// Fio ao vivo: tudo o que os jornais do Bluesky publicaram desde a última rodada
await tenta('Notícias do fio ao vivo', async () => {
  const src = JSON.parse(readFileSync(new URL('../public/data/fontes.json', import.meta.url))), desde = Math.max(s.google._fio || 0, Date.now() - 20 * 36e5) - 6e4;
  for (const h of ['jetstream2.us-west', 'jetstream2.us-east', 'jetstream1.us-west', 'jetstream1.us-east']) { const r = await ouve(h, src, desde).catch(e => ({ erro: e.message })); if (r.msgs) return `${r.n} (${h})`; console.log(`::warning::${h} mudo ${r.erro || ''}`); }
  throw Error('nenhum servidor respondeu');
});
function ouve(h, src, desde) { return new Promise((ok, no) => {
  let n = 0, msgs = 0, ult = desde, fim; const ws = new WebSocket(`wss://${h}.bsky.network/subscribe?requireHello=true&cursor=${Math.round(desde) * 1000}`), t0 = Date.now(); let visto = Date.now(); const acaba = () => { clearInterval(fim); if (msgs) s.google._fio = ult; ws.close(); ok({ n, msgs }); };
  ws.onopen = () => ws.send(JSON.stringify({ type: 'options_update', payload: { wantedCollections: ['app.bsky.feed.post'], wantedDids: Object.keys(src), maxMessageSizeBytes: 15000 } })); ws.onerror = e => { clearInterval(fim); no(Error(e.message || 'conexão recusada')); };
  ws.onmessage = e => { const m = JSON.parse(e.data); msgs++; visto = Date.now(); ult = m.time_us / 1000; if (m.commit?.operation === 'create') { const a = toItem(m.commit.record, m.did, m.commit.rkey, src[m.did], countriesIn); if (a && s.add({ ...a, e: [], w: a.w + 4 })) n++; } if (Date.now() - ult < 8000) acaba(); };
  fim = setInterval(() => { if (Date.now() - t0 > 75000 || Date.now() - visto > (msgs ? 25000 : 12000)) acaba(); }, 1000);
}); }
// Câmbio do dia, de um mês e de um ano atrás
await tenta('Câmbio', async () => {
  const pega = async v => { const r = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${v}/v1/currencies/usd.json`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Error('câmbio ' + r.status); return r.json(); };
  const cod = (base, d) => new Date(Date.parse(base) - d * 864e5).toISOString().slice(0, 10).replaceAll('-0', '-').replaceAll('-', '.'), a = await pega('latest'), [m, y] = await Promise.all([pega(cod(a.date, 30)), pega(cod(a.date, 365))]);
  // o dia anterior de verdade: em fim de semana e feriado a cotação se repete, então volta até achar uma diferente
  let o = { usd: {} }; for (let d = 1; d < 6; d++) { const x = await pega(cod(a.date, d)).catch(() => null); if (!x) continue; o = x; if (['eur', 'brl', 'jpy'].some(k => Math.abs(x.usd[k] / a.usd[k] - 1) > 1e-5)) break; }
  const f = new URL('../public/data/countries.json', import.meta.url), g = JSON.parse(readFileSync(f)); g.fxd = [a.date, m.date, y.date];
  for (const c of g.list) { const k = c.cur?.[0].toLowerCase(); if (k && a.usd[k]) c.fx = [a, m, y, o].map(x => x.usd[k] ? +x.usd[k].toPrecision(6) : null); }
  writeFileSync(f, JSON.stringify(g)); return a.date;
});
// Planeta: alertas de desastres, tsunamis, vulcões, gás carbônico, asteroides e lançamentos
await tenta('Mercados', async () => { const { pullMercado } = await import('../server/mercado.mjs'), f = new URL('../data/ia/mercado.json', import.meta.url); mkdirSync(new URL('../data/ia/', import.meta.url), { recursive: true }); let g = existsSync(f) ? JSON.parse(readFileSync(f)) : {}; if (g.v === 2) g = existsSync(lugar('antes/mercado.json')) ? JSON.parse(readFileSync(lugar('antes/mercado.json'))) : {}; const o = await pullMercado(g); writeFileSync(f, JSON.stringify(o)); return `${Object.keys(o.s).length} séries ${o.erros.join(' ')}`; });
await tenta('Planeta', async () => { const f = new URL('../data/ia/ceu.json', import.meta.url); mkdirSync(new URL('../data/ia/', import.meta.url), { recursive: true }); const o = await pullCeu(existsSync(f) ? JSON.parse(readFileSync(f)) : {}); writeFileSync(f, JSON.stringify(o)); return `${o.alertas?.length} alertas${o.erros.length ? '; falhas: ' + o.erros.join(', ') : ''}`; });
const ia = f => new URL('../data/ia/' + f, import.meta.url).pathname, leIA = f => existsSync(ia(f)) ? JSON.parse(readFileSync(ia(f))) : undefined;
await tenta('Trends do dia', async () => { const o = await pullHoje(leIA('hoje.json')); writeFileSync(ia('hoje.json'), JSON.stringify(o)); return `${Object.keys(o.m).length} países com música, ${Object.keys(o.w).length} idiomas${o.erros.length ? '; sem: ' + o.erros.join(', ') : ''}`; });
await tenta('Acervo de checagens', async () => { const base = JSON.parse(readFileSync(new URL('../content/checagens.json', import.meta.url))), { l, novas } = await pullAcervo([...(leIA('checa.json') || []), ...(recente && existsSync(lugar('antes/checa.json')) ? JSON.parse(readFileSync(lugar('antes/checa.json'))) : []), ...base]); writeFileSync(ia('checa.json'), JSON.stringify(l)); return `${l.length} guardadas, ${novas} novas`; });
// Checagem de fatos: vai direto para o site, não entra no acervo
await tenta('Checagens', async () => { const l = await pullChecagem(); writeFileSync(new URL('../public/data/checagem.json', import.meta.url), JSON.stringify(l)); return l.length; });
if (!s.items.size) { console.error('Nenhuma notícia no acervo; nada para publicar.'); process.exit(1); }
if (recente && recente !== s) for (const a of recente.items.values()) s.add(a);
if (recente) { const { dono } = await import('../public/js/core/fora.js'), src = JSON.parse(readFileSync(new URL('../public/data/fontes.json', import.meta.url))); for (const a of s.items.values()) if (a.m && !a.ms) { const d = dono(a, src); if (d !== a.s) a.ms = d; } }
s.updated = Date.now();
s.prune(); s.save();
const { fontes } = saude(s);
writeFileSync(new URL('../public/data/saude.json', import.meta.url), JSON.stringify(saude(s)));
console.log(`${antes} → ${s.items.size} notícias em ${Math.round((Date.now() - t0) / 1000)} s; GDELT até ${s.lastSlot.a}; fontes ok: ${fontes.filter(x => x.ok).length} de ${fontes.length}`);
console.log('fora do ar:', fontes.filter(x => !x.ok).map(x => x.f + ' ' + x.e).join(' | '));
