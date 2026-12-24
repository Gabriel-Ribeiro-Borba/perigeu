// Mercados: índices, juros e câmbio (bolsas, Fed e OCDE, pelo FRED), matérias-primas (FMI e governo dos EUA, pelo FRED), índice de ações por país (OCDE, pelo FRED), tamanho das bolsas (Banco Mundial) e juros do Brasil (Banco Central).
// Cada série falha sozinha e mantém o último valor. As mensais são relidas a cada 12 h; as diárias, a cada 3 h.
export const MATERIAS = {
  energia: { brent: 'DCOILBRENTEU', wti: 'DCOILWTICO', gas: 'DHHNGSP', gaseu: 'PNGASEUUSDM', carvao: 'PCOALAUUSDM', uranio: 'PURANUSDM' },
  metais: { cobre: 'PCOPPUSDM', ferro: 'PIORECRUSDM', aluminio: 'PALUMUSDM', niquel: 'PNICKUSDM', zinco: 'PZINCUSDM', chumbo: 'PLEADUSDM', estanho: 'PTINUSDM' },
  campo: { soja: 'PSOYBUSDM', milho: 'PMAIZMTUSDM', trigo: 'PWHEAMTUSDM', arroz: 'PRICENPQUSDM', cafe: 'PCOFFOTMUSDM', acucar: 'PSUGAISAUSDM', cacau: 'PCOCOUSDM', laranja: 'PORANGUSDM', azeite: 'POLVOILUSDM', carne: 'PBEEFUSDM', frango: 'PPOULTUSDM', salmao: 'PSALMUSDM', algodao: 'PCOTTINDUSDM', borracha: 'PRUBBUSDM' },
};
/** Termômetros do dia: índices, medo (VIX), juros dos EUA e força do dólar. */
export const TERMO = ['SP500', 'NASDAQCOM', 'DJIA', 'NIKKEI225', 'VIXCLS', 'DGS10', 'DGS2', 'DTWEXBGS'];
/** Câmbio do banco central dos EUA. O sinal de menos marca as cotadas ao contrário (dólares por unidade); guardamos sempre unidades por dólar. */
export const CAMBIO = { BRL: 'DEXBZUS', EUR: '-DEXUSEU', GBP: '-DEXUSUK', JPY: 'DEXJPUS', CNY: 'DEXCHUS', INR: 'DEXINUS', MXN: 'DEXMXUS', CAD: 'DEXCAUS', CHF: 'DEXSZUS', AUD: '-DEXUSAL', KRW: 'DEXKOUS', ZAR: 'DEXSFUS' };
const DIARIAS = new Set(['DCOILBRENTEU', 'DCOILWTICO', 'DHHNGSP', ...TERMO, ...Object.values(CAMBIO).map(x => x.replace('-', ''))]), LONGAS = new Set([...TERMO, ...Object.values(CAMBIO).map(x => x.replace('-', ''))]), PAISES = 'US BR JP DE GB FR IT ES CA MX KR IN CN ZA AU NZ CH SE NO DK FI NL BE AT IE PT GR PL CZ HU TR IL ID CL CO RU IS LU SK SI EE LV'.split(' ');
const texto = async (u, ms = 20000) => { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Perigeu/1.0)' }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.text(); };
/** Lê "data,valor" do FRED e devolve [[dia desde 1970, valor], ...]. */
export const lePontos = t => t.trim().split('\n').slice(1).map(l => l.split(',')).filter(([d, v]) => d && v && v !== '.' && isFinite(+v)).map(([d, v]) => [Date.parse(d) / 864e5, +(+v).toPrecision(6)]);
/** Um ponto por dia nos últimos 190 dias e um por semana antes disso: o gráfico fica igual e o arquivo, quatro vezes menor. */
export const afina = v => { const u = v.at(-1)?.[0], o = []; let sem = null; for (const p of v) { if (u - p[0] <= 190) { o.push(p); continue; } const w = Math.floor((p[0] + 3) / 7); if (w === sem) o[o.length - 1] = p; else o.push(p); sem = w; } return o; };
export async function pullMercado(antes = {}) {
  const now = Math.round(Date.now() / 1000), o = { s: {}, em: {}, ...antes, gen: now, erros: [] }, anos = n => new Date(Date.now() - n * 365.25 * 864e5).toISOString().slice(0, 10);
  const fila = [...Object.values(MATERIAS).flatMap(g => Object.values(g)).map(id => [id, id, DIARIAS.has(id) ? 3 : 12]), ...PAISES.map(p => ['A' + p, `SPASTT01${p}M661N`, 12]), ...PAISES.flatMap(p => [['J' + p, `IRSTCI01${p}M156N`, 12], ['K' + p, `IRLTLT01${p}M156N`, 12]]), ...TERMO.map(k => [k, k, 3]), ...Object.entries(CAMBIO).map(([m, id]) => ['F' + m, id, 12]), ['MCOILBRENTEU', 'MCOILBRENTEU', 24], ['MCOILWTICO', 'MCOILWTICO', 24], ['MHHNGSP', 'MHHNGSP', 24]].filter(([k, , h]) => now - (o.em[k] || 0) > h * 3600 || (!DIARIAS.has(k) && !/^[JKF]/.test(k) && (o.s[k]?.length || 0) < 70 && now - (o.em[k] || 0) > 3600));
  await Promise.all(Array.from({ length: 5 }, async () => { while (fila.length) { const [k, cod] = fila.shift(), id = cod.replace('-', ''); try { let v = lePontos(await texto(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${anos(LONGAS.has(id) ? 5.1 : /^[JK]/.test(k) ? 5.2 : DIARIAS.has(id) ? 1.05 : 10.2)}`)); if (cod[0] === '-') v = v.map(([d, x]) => [d, +(1 / x).toPrecision(6)]); if (LONGAS.has(id)) v = afina(v); if (v.length > 5) { o.s[k] = v; o.em[k] = now; } } catch (e) { o.erros.push(`${id} ${e.message}`); o.em[k] = e.message === '404' ? now : o.em[k] || 0; /* 404: a série não existe para esse país */ } } }));
  if (now - (o.em.cap || 0) > 5 * 86400) try { const j = JSON.parse(await texto('https://api.worldbank.org/v2/country/all/indicator/CM.MKT.LCAP.CD?format=json&per_page=400&mrnev=1', 40000)); o.cap = Object.fromEntries(j[1].filter(x => x.value && x.countryiso3code && +x.date > 2017).map(x => [x.country.id, [Math.round(x.value / 1e6), +x.date]])); o.em.cap = now; } catch (e) { o.erros.push('banco mundial ' + e.message); }
  if (now - (o.em.br || 0) > 6 * 3600) try { const [selic, ipca] = await Promise.all([432, 13522].map(async n => JSON.parse(await texto(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${n}/dados?formato=json&dataInicial=${new Date(Date.now() - 400 * 864e5).toLocaleDateString('pt-BR')}&dataFinal=${new Date().toLocaleDateString('pt-BR')}`)).at(-1))); o.br = { selic: +selic.valor, ipca: +ipca.valor, mes: ipca.data }; o.em.br = now; } catch (e) { o.erros.push('banco central ' + e.message); }
  // velho demais para mostrar como atual
  for (const k in o.s) if (now / 86400 - o.s[k].at(-1)[0] > (k[0] === 'A' ? 200 : 120)) delete o.s[k];
  return o;
}
