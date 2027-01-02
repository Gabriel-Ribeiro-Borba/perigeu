// Boletim por e-mail: as três maiores tensões geopolíticas do dia, em uma página (#boletim), e o campo para assinar.
import { extra } from './data.js';
import { I, t } from './i18n.js';
import { app, cabecalho, ctx, el, mostra, reg, textoIA } from './folha.js';
import { destaques } from './capa.js';
import { varre } from './trad.js';
import { $, C, esc, figura, flag, fonte, legivel, link, safe, tag, title, tt, versao } from './util.js';
/** Endereço da newsletter do dono, sem barra no fim (exemplo: 'https://perigeu.substack.com'). Vazio: o campo de e-mail não aparece em lugar nenhum. */
export const LISTA = 'https://perigeu.substack.com';
/** A edição sai em português; em outro idioma, não oferecemos. */
export const temLista = () => !!LISTA && I.l === 'pt';
/** O Perigeu não recebe nem guarda o e-mail: o formulário abre a página de assinatura do Substack com o endereço preenchido, e a pessoa confirma lá. */
export const campo = () => !temLista() ? '' : `<form class="carta" action="${esc(LISTA)}/subscribe" method="get" target="_blank" rel="noopener"><label><strong>${t('bo.convite')}</strong><input type="email" name="email" required autocomplete="email" inputmode="email" placeholder="${t('bo.email')}"></label><button class="bt cheio">${t('bo.assinar')}</button><p class="small">${t('bo.aviso')} <button type="button" class="lk" data-vai="boletim">${t('bo.hoje')}</button> <button type="button" class="lk" data-vai="privacidade">${t('n.privacidade')}</button></p></form>`;

const shots = async () => { try { return Object.fromEntries((await extra('shot')).map(s => [s.id, s])); } catch { return {}; } };
/** As três histórias de geopolítica mais fortes, sem repetir o mesmo conflito. Os Estados Unidos aparecem em quase tudo, então só eles não contam como repetição. Entre as 15 mais fortes, vêm antes as que já têm resumo. */
export async function tres() { const S = await shots(), o = [], us = new Set(), tem = x => !!(S[x.i] || textoIA(x.r)); for (const x of destaques().filter(x => !x.ed && x.k === 'g' && legivel(x)).slice(0, 15).sort((a, b) => tem(b) - tem(a))) { const c = x.c.slice(0, 2).filter(i => i !== 'US'); if (c.some(i => us.has(i))) continue; c.forEach(i => us.add(i)); o.push(x); if (o.length === 3) break; } return o; }
/** O que aconteceu e o que muda, dos textos do Shot; sem eles, o resumo da notícia. Sem nenhum, fica vazio: a explicação geral do assunto não conta o fato. */
export async function textos(l) { const S = await shots(); return l.map(x => { const s = S[x.i], en = k => s?.en?.[k] && versao(s.en[k]), p = k => s?.[I.l]?.[k] || (en(k)?.l === I.l ? en(k).t : ''); return { x, o: p('o') || textoIA(x.r)?.t || '', i: p('i'), ia: !!(p('o') || textoIA(x.r)) }; }); }

export async function pagina(q) {
  const me = { tipo: 'boletim' }; mostra(cabecalho(t('n.boletim'), t('bo.d'), `<span>${new Date().toLocaleDateString(I.loc, { weekday: 'long', day: 'numeric', month: 'long' })}</span>`, 'g') + `<div class="pag corpo" id="corpo"><p class="txt">${t('buscando')}</p></div>`, me); app.alta();
  const l = await textos(await tres()); if (ctx !== me) return; l.forEach(({ x }) => reg.set(x.i, x));
  $('#corpo', el).innerHTML = `${l.length ? l.map(({ x, o, i }, n) => `<section class="tensao g">${figura(x, 'mini')}<p class="chapeu">${n + 1}. ${flag(x.c[0])} ${esc(C(x.c[0]).n)} <span>${esc(tag(x.g[0]))}</span></p><h3 ${tt(x)}>${esc(title(x))}</h3>${o ? `<p class="txt">${esc(o)}</p>` : ''}${i ? `<p class="txt"><b>${t('sh.i')}</b> ${esc(i)}</p>` : ''}<div class="ac"><a href="${safe(link(x))}" target="_blank" rel="noopener">${t('lerem', { s: esc(fonte(x) || '') })}</a><button data-act="historia" data-i="${esc(x.i)}">${t('manchete.leia')}</button><button data-act="passa" data-i="${esc(x.i)}">${t('evento.passa')}</button></div></section>`).join('') + (l.some(y => y.ia) ? `<p class="small">${t('sh.ia')}</p>` : '') : `<p class="txt">${t('bo.vazio')}</p>`}${campo()}<div id="mesa"></div>`;
  varre(el); if (q === 'editor') (await import('./editor.js')).mesa($('#mesa', el), l);
}
