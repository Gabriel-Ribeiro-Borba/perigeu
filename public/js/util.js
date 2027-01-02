import { D, TR, filtro } from './data.js';
import { I, t } from './i18n.js';
import { ED, TAGS } from './topics.js';
import { M } from './meu.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
export const safe = u => /^https?:\/\//i.test(u) ? esc(u) : '#';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const C = id => D.byId[id] || { id, n: id, art: '' };
// só o português usa artigo antes do nome do país
export const the = c => (I.l === 'pt' && c.art ? c.art + ' ' : '') + c.n;
export const of = c => I.l !== 'pt' ? c.n : ({ o: 'do ', a: 'da ', os: 'dos ', as: 'das ' }[c.art] || 'de ') + c.n;
export const inn = c => ({ o: 'no ', a: 'na ', os: 'nos ', as: 'nas ' }[c.art] || 'em ') + c.n;
export const icon = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const flag = (id, alt) => { const f = D.flags, k = f?.pos[id]; if (k === undefined) return ''; return `<span class="flag" ${alt ? `role="img" aria-label="${esc(C(id).n)}"` : 'aria-hidden="true"'} style="background-size:${f.cols * 100}% ${f.rows * 100}%;background-position:${(k % f.cols) / (f.cols - 1) * 100}% ${Math.floor(k / f.cols) / (f.rows - 1) * 100}%"></span>`; };
export const num = (x, d = 0) => x.toLocaleString(I.loc, { maximumFractionDigits: d });
export const big = x => x.toLocaleString(I.loc, { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: x < 1e7 ? 1 : 0 });
export const usd = m => 'US$ ' + (m * 1e6).toLocaleString(I.loc, { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: m >= 1e6 ? 2 : m < 1e4 ? 1 : 0 });
let rtf; export function ago(d) { rtf ||= new Intl.RelativeTimeFormat(I.loc, { numeric: 'always', style: 'short' }); const s = Math.max(0, Date.now() / 1000 - d); if (s < 45) return t('agora'); const f = s < 3600 ? [Math.max(1, Math.round(s / 60)), 'minute'] : s < 86400 ? [Math.round(s / 3600), 'hour'] : s < 604800 ? [Math.floor(s / 86400), 'day'] : null; return f ? rtf.format(-f[0], f[1]) : dia(d); }
export const hora = d => new Date(d * 1000).toLocaleTimeString(I.loc, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(/^(\d\d):(\d\d)$/, I.l === 'pt' ? '$1h$2' : '$1:$2');
export const dia = d => new Date(d * 1000).toLocaleDateString(I.loc, { day: 'numeric', month: 'short' });
/** Hora do relógio para hoje; dia e mês para o que é mais antigo. */
export const quando = d => new Date(d * 1000).toDateString() === new Date().toDateString() ? hora(d) : Date.now() / 1000 - d < 72000 ? hora(d) : dia(d);
export const when = d => new Date(d * 1000).toLocaleString(I.loc, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const tag = g => t('tag.' + g);
export const kDe = g => TAGS[g] || 'p';
export const topic = k => t('k.' + k), topicMin = k => I.l === 'de' ? topic(k) : topic(k).toLowerCase();
let dl; export const lang = l => { dl ||= new Intl.DisplayNames([I.loc], { type: 'language' }); try { return dl.of(l); } catch { return l; } };
export const lead = st => st ? ED.reduce((a, b) => ((st[b] || 0) > (st[a] || 0) ? b : a), 'g') : 'p';
export const HEX = M.cfg('cores') ? { g: '#e8702a', p: '#3f8fd0', e: '#efb73e', c: '#1fb48a', s: '#b9b9b4', v: '#d58fb5' } : { g: '#dc5268', p: '#5f97dd', e: '#cfa032', c: '#32b393', s: '#8c9c2c', v: '#8f7be0' };
let lf; export const join = a => { lf ||= new Intl.ListFormat(I.loc, { type: 'conjunction' }); return lf.format(a); };
export const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Versão da notícia para quem lê: no próprio idioma, senão em inglês, senão como saiu. */
export const versao = x => { if (x.l === I.l) return x; if (I.l === 'pt' && x.pt) return { ...x, t: x.pt, l: 'pt', ou: x.t, ol: x.l }; const a = x.a || []; const proprio = a.find(a => a.l === I.l); if (proprio) return proprio; if (!M.cfg('orig') && !I.google) for (const y of [x, ...a.slice(0, 2)]) { const r = TR.get(y.i); if (r) return { ...y, u: y.u || a.find(z => z.i === y.i)?.u || a[0]?.u, s: y.s || a.find(z => z.i === y.i)?.s || a[0]?.s, t: r, l: I.l, ou: y.t, ol: y.l, auto: 1 }; } return (I.l !== 'pt' && x.l !== 'en' && a.find(a => a.l === 'en')) || x; };
/** Quanto a pessoa consegue ler: 2 no idioma dela, 1 em inglês, 1,5 se foi traduzida pelo robô, 0 nos demais. */
export const leio = x => { const v = versao(x), l = v.l; return v.auto ? 1.5 : l === I.l ? 2 : l === 'en' ? 1 : 0; };
/** Regra da casa: só aparece notícia no idioma escolhido, original ou traduzida. A tradução do robô chega na edição seguinte.
 *  Exceções: quem pediu as manchetes originais, a tradução do Google e a rara falha ao baixar as traduções. */
export const legivel = x => !D.auto || I.google || M.cfg('orig') || leio(x) > 1 || (TR.size < 40 && !['pt', 'en', 'es'].includes(I.l));
filtro.fn = legivel;
export const title = x => versao(x).t;
export const cru = x => { const v = versao(x); return v.u || x.u || x.a?.[0]?.u; };
export const gt = u => `https://translate.google.com/translate?sl=auto&tl=${I.l === 'zh' ? 'zh-CN' : I.l}&u=${encodeURIComponent(u)}`;
/** Endereço da reportagem. Manchete traduzida abre a página já traduzida; a original fica num link ao lado. */
export const link = x => { const u = cru(x); return versao(x).auto && u ? gt(u) : u; };
export const fonte = x => { const v = versao(x); return v.s || x.s || x.a?.[0]?.s; };
/** Marca uma manchete para a tradução automática do navegador. */
export const tt = x => { const v = versao(x); return `${I.dir === 'rtl' ? 'dir="auto" ' : ''}data-tt="${esc(v.i || x.i)}" data-tl="${esc(v.l || I.l)}"${v.l && v.l !== I.l && !I.google ? ` lang="${esc(v.l)}"` : ''}`; };
/** Fotos do arquivo de 60 dias já baixadas (pacotes f/, ver imagem.js): id da notícia → [foto, dono]. */
export const FT = new Map();
export const foto = x => { if (M.cfg('dados') || !D.auto) return null; if (!x.m && FT.has(x.i)) [x.m, x.ms] = FT.get(x.i); return x.m || (x.a || []).find(a => a.m)?.m; };
const daFoto = x => { const a = x.m && x.s ? x : (x.a || []).find(a => a.m) || x, s = a.ms || a.s; return { s, u: a.ms ? (a.x || []).find(y => y.s === s)?.u : a.u }; };
/** Crédito da foto: o veículo que a publicou, com o link da reportagem. */
export const credito = x => { const f = daFoto(x); return !f.s ? '' : `<p class="cred">${t('foto.de', { s: f.u ? `<a href="${safe(f.u)}" target="_blank" rel="noopener">${esc(f.s)}</a>` : esc(f.s) })}</p>`; };
/** Foto da notícia, sempre carregada do site do veículo. A grande leva o crédito embaixo; a pequena, ao passar o mouse. */
export const retrato = (x, grande) => `<img class="${grande ? 'grande' : ''}" src="${safe(x.m || foto(x))}" alt="" title="${esc(t('foto.de', { s: daFoto(x).s || '' }))}" loading="lazy" decoding="async" referrerpolicy="no-referrer">${grande ? credito(x) : ''}`;
/** A imagem de uma notícia, em qualquer lista: a foto ou, sem ela, o mapa do lugar (imagem.js). Toda lista nova de notícias usa isto.
 *  cls: 'grande' (com crédito à vista), 'mini', 'cart' ou 'pic' (o menor, embaixo da hora). */
export const figura = (x, cls = '') => { const m = foto(x), g = cls === 'grande', c = [].concat(x.c || x.a?.[0]?.c || []).filter(i => D.byId[i]).slice(0, 4); return `<noti-foto class="${g ? 'foto' : cls} ${x.k || ''}" data-c="${c}" data-i="${esc(x.i)}"${x.arq && !m && !M.cfg('dados') ? ` data-d="${Math.floor(x.d / 14400)}" data-s="${esc(x.s)}" data-u="${esc(x.u)}"` : ''}>${m ? retrato(x, g) : ''}</noti-foto>`; };
/** Coluna da hora com a imagem embaixo, para as listas de linhas. */
export const horaFoto = (hora, x) => `<div class="hf">${hora}${figura(x, 'pic')}</div>`;
/** Atualiza uma lista (itens com data-i) mexendo só no que mudou: não pisca, não perde foto nem tradução. */
export function refaz(ol, itens, html) {
  const tem = new Map([...ol.children].map(e => [e.dataset.i, e])), fica = new Set(itens.map(a => String(a.i))); for (const [i, e] of tem) if (!i || !fica.has(i)) e.remove();
  let ant = null; for (const a of itens) { let e = tem.get(String(a.i)); const lugar = ant ? ant.nextElementSibling : ol.firstElementChild; if (!e) { const m = document.createElement('template'); m.innerHTML = html(a); e = m.content.firstElementChild; ol.insertBefore(e, lugar); } else if (e !== lugar) ol.insertBefore(e, lugar); ant = e; }
}
