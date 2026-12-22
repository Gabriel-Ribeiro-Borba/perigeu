// Explicações com IA. No site próprio usa /api/ia (chave no servidor); aberto no Claude usa a conta de quem está vendo.
import { D } from './data.js';
import { C, tag } from './util.js';
let sample = null;
export async function initAI(done) {
  if (D.live) { D.ai = !!D.world.ai; return done(); }
  try { sample = await window.claude?.use?.('sample'); D.ai = !!sample; } catch { D.ai = false; } done();
}
const today = () => new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' });
const STYLE = 'Escreva em português do Brasil, para uma pessoa curiosa que não acompanha o tema. Frases curtas, sem jargão; se usar um termo técnico, explique na hora. Seja neutro: atribua acusações a quem as fez e diga quando algo não está confirmado. Não invente nada que não esteja nas fontes.';
export const PROMPTS = {
  agora: c => `Hoje é ${today()}. Pesquise na web as notícias mais recentes (de preferência das últimas 24 horas) sobre ${c.n} em geopolítica, política e economia. ${STYLE}
Responda só com JSON neste formato: {"panorama":"2 ou 3 frases com o quadro geral","noticias":[{"titulo":"manchete em português","quando":"ex.: hoje, 14h","topico":"g|p|e","o_que":"o que aconteceu, 2 frases","por_que":"por que importa, 1 ou 2 frases","conexao":"com que outro país ou assunto isso se liga, 1 frase","fonte":"nome do veículo","url":"https://..."}]}
Traga de 4 a 6 notícias, cada uma com a URL real da reportagem.`,
  explicar: x => `Hoje é ${today()}. Explique esta notícia: "${x.t}" (${x.s}). Países ligados: ${x.c.map(i => C(i).n).join(', ')}. Assuntos: ${x.g.map(tag).join(', ')}. Outras manchetes sobre o mesmo fato: ${(x.o || []).map(t => `"${t}"`).join('; ') || 'nenhuma'}. Pesquise na web para confirmar os fatos. ${STYLE}
Responda só com JSON: {"o_que":"o que aconteceu, 2 a 3 frases","contexto":"o que veio antes, 2 a 3 frases","por_que":"por que importa, 2 frases","olho":"o que observar nos próximos dias, 1 frase"}`,
  traduzir: l => `Traduza estas manchetes para português do Brasil, fiéis ao sentido e em estilo de manchete. Responda só com um array JSON de textos, na mesma ordem e com o mesmo número de itens (${l.length}).\n${JSON.stringify(l)}`,
};
export async function ask(mode, arg) {
  if (D.live) { const r = await fetch('api/ia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(mode === 'agora' ? { mode, id: arg.id } : mode === 'traduzir' ? { mode, ids: arg.map(x => x[0]) } : { mode, i: arg.i }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error || 'A explicação não ficou pronta. Tente de novo em um minuto.'); return j; }
  const web = mode !== 'traduzir' && (await sample.limits?.().catch(() => null))?.webSearch;
  try { return await sample.json(PROMPTS[mode](mode === 'traduzir' ? arg.map(x => x[1]) : arg), web ? { webSearch: true } : {}); }
  catch (e) { if (e?.code === 'not_granted') { D.ai = false; throw Error('Sem permissão para usar o Claude nesta página. Recarregue a página para permitir.'); } if (e?.code === 'rate_limited') throw Error('Muitos pedidos seguidos. Espere um minuto e tente de novo.'); throw Error('A resposta não chegou completa. Tente de novo.'); }
}
