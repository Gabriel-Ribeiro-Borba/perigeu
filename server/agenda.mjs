// O que está marcado para os próximos meses: eleições nacionais, grandes competições, prêmios, cúpulas e eclipses.
// Fonte: Wikidata (CC0, livre para uso comercial). Só entra o que tem data; "próxima eleição", sem dia certo, fica de fora.
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; news-atlas/1.0)', accept: 'application/json' }, IDI = ['pt', 'en', 'es', 'fr', 'de', 'it', 'ru', 'ar', 'hi', 'zh', 'ja'];
const pega = async (u, ms = 45000) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(`${r.status} ${new URL(u).host}`); return r.json(); };
const Q = (de, ate, prec) => `SELECT ?e ?d ?fama (SAMPLE(?i) AS ?pais) WHERE { {SELECT DISTINCT ?e ?d ?fama WHERE { VALUES ?pp {psv:P585 psv:P580}
 ?v wikibase:timeValue ?d . hint:Prior hint:rangeSafe true . FILTER(?d >= "${de}T00:00:00Z"^^xsd:dateTime && ?d < "${ate}T00:00:00Z"^^xsd:dateTime) ?v wikibase:timePrecision ${prec} .
 ?s ?pp ?v . ?s a wikibase:BestRank . ?e (p:P585|p:P580) ?s . ?e wikibase:sitelinks ?fama . FILTER(?fama > 1) }} OPTIONAL{?e wdt:P17/wdt:P297 ?i} } GROUP BY ?e ?d ?fama`;
const LOCAL = /\b(state|council|mayor|municipal|local|regional|provincial|district|borough|county|city|governor|gubernatorial|assembly of|landtag|by-election|leadership|primary|primaries|special|unified|qualif|draft|bids?|squads?|group [a-z]\b|at the)\b/i;
/** Diz o que é o compromisso pelo nome em inglês; null quando não interessa à agenda. */
export function tipo(en, fama, pais) {
  if (!en || /^next\b/i.test(en)) return null;
  if (/\belections?\b|\breferendum\b/i.test(en)) return !pais || LOCAL.test(en) ? null : /referendum/i.test(en) ? 'referendo' : /presidential/i.test(en) ? 'presidente' : /parliament|legislative|congress|knesset|senate|house of/i.test(en) ? 'parlamento' : /general|federal/i.test(en) ? 'geral' : null;
  if (/solar eclipse/i.test(en)) return 'eclsol'; if (/lunar eclipse/i.test(en)) return 'ecllua';
  if (LOCAL.test(en)) return null;
  if (/\b(summit|G20|G7|COP ?\d\d|climate change conference|apostolic journey|world's fair|expo 20)/i.test(en)) return fama > 2 ? 'cupula' : null;
  if (/academy awards|golden globe|grammy|nobel|eurovision|cannes film|berlin international film|venice (international )?film|goya awards|emmy|bafta/i.test(en)) return fama > 3 ? 'premio' : null;
  if (/world cup|world championship|olympic|paralympic|pan american games|asian games|african games|tour de france$|giro d'italia$|vuelta|super bowl|champions league final|copa am|asian cup$|cup of nations$|euro 20\d\d$|formula one|australian open|wimbledon|roland|french open|us open/i.test(en)) return fama > 7 && !/junior|u-?\d\d|under-\d\d|formula one world championship \w|season/i.test(en) ? 'esporte' : null;
  return null;
}
/** Junta as respostas: um evento por linha, com o nome em cada idioma em que ele existe. */
export function monta(linhas, nomes) {
  const o = new Map(); for (const { e, d, fama, pais, mes } of linhas) { const L = nomes[e]; if (!L) continue; const tp = tipo(L.en, fama, pais); if (!tp || (mes && tp !== 'presidente' && tp !== 'parlamento' && tp !== 'geral')) continue; const a = o.get(e); if (a) { if (d < a.d) { a.d2 = a.d; a.d = d; } else if (d > a.d) a.d2 = a.d2 && a.d2 < d ? a.d2 : d; continue; } o.set(e, { q: e, tp, d, ...(mes && { mes: 1 }), ...(pais && { c: pais }), n: Object.fromEntries(IDI.map(l => [l, l === 'pt' ? L['pt-br'] || L.pt : L[l]]).filter(x => x[1])) }); }
  const VOTO = ['geral', 'presidente', 'parlamento'], l = [...o.values()]; for (const x of l) if (VOTO.includes(x.tp) && new Date(Date.parse(x.d) + 864e5).getUTCDate() === 1) x.mes = 1; // último dia do mês costuma ser o prazo, não a data marcada
  return l.filter(x => !(['presidente', 'parlamento'].includes(x.tp) && l.some(y => y.tp === 'geral' && y.c === x.c && y.d === x.d))).sort((a, b) => a.d < b.d ? -1 : 1);
}
export async function pullAgenda(z = Date.now()) {
  const dia = t => new Date(t).toISOString().slice(0, 10), de = dia(z), ate = dia(z + 400 * 864e5), sparql = p => pega('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(Q(p === 10 ? de.slice(0, 8) + '01' : de, ate, p)), 58000);
  const [a, b] = await Promise.all([sparql(11), sparql(10).catch(() => null)]), li = (j, mes) => (j?.results.bindings || []).map(r => ({ e: r.e.value.split('/').pop(), d: r.d.value.slice(0, 10), fama: +r.fama.value, pais: r.pais?.value, mes })), l = [...li(a), ...li(b, 1)];
  const ids = [...new Set(l.map(x => x.e))], nomes = {}; if (!ids.length) throw Error('agenda vazia');
  for (let i = 0; i < ids.length; i += 220) { const j = await pega('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(`SELECT ?e ?n WHERE { VALUES ?e {${ids.slice(i, i + 220).map(x => 'wd:' + x).join(' ')}} ?e rdfs:label ?n . FILTER(LANG(?n) IN (${[...IDI, 'pt-br'].map(x => `"${x}"`).join()})) }`)); for (const r of j.results.bindings) (nomes[r.e.value.split('/').pop()] ||= {})[r.n['xml:lang']] = r.n.value; }
  const r = monta(l, nomes); if (!r.length) throw Error('agenda vazia'); return r;
}
