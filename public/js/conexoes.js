// Conexões: todos os pares de países que apareceram juntos nas notícias da semana, com o motivo, o resumo e as manchetes de cada um.
import { D, extra, pacote } from './data.js';
import { I, propria, t } from './i18n.js';
import { acoes, app, cabecalho, ctx, curta, el, mostra, resumoIA } from './folha.js';
import { varre } from './trad.js';
import { M } from './meu.js';
import { $, C, ago, esc, flag, fold, join, kDe, lang, leio, num, tag, title, tt } from './util.js';
let L = null; const nx = 32, F = { q: '', o: 'n', max: 30, aberta: '' };
export async function carrega() { if (!L || L.gen !== D.world.gen) { const l = await extra('conexoes'); L = l.map((r, i) => ({ ...r, i })); L.gen = D.world.gen; } return L; }
export const entre = (l, a, b) => l.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
const ISO3 = { por: 'pt', eng: 'en', spa: 'es', fra: 'fr', ara: 'ar', deu: 'de', rus: 'ru', zho: 'zh', ita: 'it', nld: 'nl', swa: 'sw', tur: 'tr', fas: 'fa', kor: 'ko', ron: 'ro', srp: 'sr', msa: 'ms', tam: 'ta', urd: 'ur', hin: 'hi', ell: 'el', swe: 'sv', dan: 'da', aym: 'ay', que: 'qu', grn: 'gn' };
/** Por que os dois aparecem juntos: laços permanentes (fronteira, língua, alianças) e o que pesa nesta semana. */
export function porque(r) {
  const a = C(r.a), b = C(r.b), o = []; if (a.bd?.includes(r.b)) o.push(t('cx.vizinhos')); const lg = (a.lg || []).filter(x => (b.lg || []).includes(x) && ISO3[x])[0]; if (lg) o.push(t('cx.lingua', { l: `<b>${esc(lang(ISO3[lg]))}</b>` }));
  const al = (a.bl || []).filter(x => (b.bl || []).includes(x)).slice(0, 4); if (al.length) o.push(t('cx.aliancas', { x: join(al.map(x => `<b>${esc(t('b.' + x))}</b>`)) }));
  o.push(t('cx.assunto', { t: join(r.t.slice(0, 2).map(x => `<b>${esc(tag(x))}</b>`)) })); if (r.v !== null && r.n >= 1) { if (r.v >= 1.5) o.push(t('cx.mais', { x: `<b>${num(r.v, 1)}</b>` })); else if (r.v <= .6) o.push(t('cx.menos')); }
  o.push(t(r.h >= .25 ? 'cx.tenso' : r.h <= -.25 ? 'cx.coop' : 'cx.misto')); return o.join(' ');
}
const termo = r => `<span class="termo" role="img" aria-label="${t(r.h >= .25 ? 'cx.r.tenso' : r.h <= -.25 ? 'cx.r.coop' : 'cx.r.misto')}"><i style="inset-inline-start:${Math.round((r.h + 1) * 50)}%"></i></span>`;
export const linha = (r, mx) => `<li data-p="${r.a}${r.b}"><button class="par" data-act="cxabre" data-i="${r.i}" aria-expanded="${F.aberta === r.a + r.b}"><span class="ff">${flag(r.a)}${flag(r.b)}</span><strong>${esc(t('net.e', { a: C(r.a).n, b: C(r.b).n }))}</strong><span class="mais" aria-hidden="true"></span><span class="small sub">${esc(tag(r.t[0]))}${r.v >= 1.5 && r.n >= 1 ? `, <b class="alta">${t('cx.alta', { x: num(r.v, 1) })}</b>` : ''}</span><span class="tr"><i class="f${kDe(r.t[0])}" style="width:${Math.max(1.5, Math.sqrt(r.n / mx) * 100)}%"></i></span></button><div class="dentro"></div></li>`;
/** Sem resumo pronto, as duas manchetes mais fortes que o leitor entende contam o que está acontecendo. */
const agora = l => { const v = l.slice().sort((a, b) => leio(b) - leio(a)).slice(0, 2); return v.length ? `<h4>${t('cx.agora')}</h4>${v.map(a => `<p class="txt"><span ${tt(a)}>${esc(title(a))}</span> <span class="small">${esc(a.s)}, ${ago(a.d)}</span></p>`).join('')}` : ''; };
/** O miolo de uma conexão: motivo, resumo e manchetes. */
export async function miolo(r) {
  const p = await pacote('x', r.i % nx), x = p[r.a + r.b] || { a: [] };
  return `<div class="expl"><p><b>${t('cx.porque')}</b> ${porque(r)}</p><div class="termob"><span class="small">${t('cx.r.coop')}</span>${termo(r)}<span class="small">${t('cx.r.tenso')}</span></div>${x.r ? resumoIA(x.r, t('cx.agora')) : agora(x.a)}${propria(`tag.${r.t[0]}.q`) ? `<p><b>${t('porque.importa')}</b> ${esc(t(`tag.${r.t[0]}.q`))}</p>` : ''}<h4>${t('cx.noticias')}</h4><ul class="linhas">${x.a.map(curta).join('')}</ul><div class="ac"><button data-act="cxglobo" data-a="${r.a}" data-b="${r.b}">${t('cx.globo')}</button><button data-act="par" data-a="${r.a}" data-b="${r.b}">${t('comparar')}</button><button data-act="pais" data-id="${r.a}">${esc(C(r.a).n)}</button><button data-act="pais" data-id="${r.b}">${esc(C(r.b).n)}</button></div></div>`;
}
const filtra = () => { const f = fold(F.q); let l = L.filter(r => D.byId[r.a] && D.byId[r.b] && (!f || [r.a, r.b].some(i => [C(i).n, C(i).pt, C(i).en].some(x => x && fold(x).includes(f))))); if (F.o === 'v') l = l.filter(r => r.v !== null && r.n >= 1.5).sort((a, b) => b.v - a.v); else if (F.o === 't') l = l.filter(r => r.n >= 2).sort((a, b) => b.h * Math.log(2 + b.n) - a.h * Math.log(2 + a.n)); else if (F.o === 'c') l = l.filter(r => r.n >= 2).sort((a, b) => a.h * Math.log(2 + a.n) - b.h * Math.log(2 + b.n)); else if (F.o === 's') { const s = new Set(M.seguindo); l = l.filter(r => s.has(r.a) || s.has(r.b)); } return l; };
function desenha() { const l = filtra(), mx = Math.max(...l.slice(0, F.max).map(r => r.n), 1); $('#cxn', el).textContent = t('cx.n', { n: num(l.length) }); $('#cxl', el).innerHTML = l.slice(0, F.max).map(r => linha(r, mx)).join('') || `<li class="small">${t('cx.nada')}</li>`; $('#cxm', el).hidden = l.length <= F.max; }
export async function pagina(x) {
  F.max = 30; F.aberta = ''; F.q = x ? C(x.toUpperCase()).n || '' : ''; const me = { tipo: 'net' };
  mostra(cabecalho(t('n.net'), t('net.d')) + `<div class="pag corpo"><label class="oculto" for="cxq">${t('cx.busca')}</label><input class="cp" id="cxq" type="search" placeholder="${t('cx.busca')}" value="${esc(F.q)}" autocomplete="off"><div class="filtro rolavel" role="group" aria-label="${t('ordenar')}">${[['n', 'cx.o.n'], ['v', 'cx.o.v'], ['t', 'cx.o.t'], ['c', 'cx.o.c'], ...(M.seguindo.length ? [['s', 'cx.o.s']] : [])].map(([k, y]) => `<button data-act="cxo" data-k="${k}" aria-pressed="${F.o === k}">${t(y)}</button>`).join('')}</div><p class="small" id="cxn" role="status">${t('buscando')}</p><ul id="cxl"></ul><button class="bt" id="cxm" data-act="cxm" hidden>${t('mais', { n: 30 })}</button><p class="small" style="margin-top:22px">${t('cx.nota')}</p></div>`, me);
  try { await carrega(); } catch { if (ctx === me) $('#cxn', el).textContent = t('erro.pais'); return; } if (ctx !== me) return; desenha(); $('#cxq', el).oninput = e => { F.q = e.target.value; F.max = 30; desenha(); };
}
Object.assign(acoes, {
  cxo: b => { F.o = b.dataset.k; F.max = 30; el.querySelectorAll('[data-act=cxo]').forEach(x => x.setAttribute('aria-pressed', x === b)); desenha(); }, cxm: () => { F.max += 30; desenha(); },
  cxabre: async b => { const li = b.closest('li'), r = L[+b.dataset.i], d = $('.dentro', li), abre = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', abre); d.innerHTML = ''; if (!abre) return; d.innerHTML = `<p class="small">${t('buscando')}</p>`; app.arco(r.a, r.b, r.t[0]); M.fez('conexao'); try { d.innerHTML = await miolo(r); varre(d); } catch { d.innerHTML = `<p class="small">${t('erro.pais')}</p>`; } },
  cxglobo: b => app.arco(b.dataset.a, b.dataset.b, null, true),
});
