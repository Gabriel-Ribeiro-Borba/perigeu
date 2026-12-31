// A folha de leitura: painel de papel onde todas as páginas aparecem, e os componentes de notícia que elas usam.
import * as Mao from './mao.js'; import { D, TR, now } from './data.js';
import { I, propria, t } from './i18n.js';
import { M } from './meu.js';
import { W } from './live.js';
import { T, varre } from './trad.js';
import { ask } from './ai.js';
import { termsIn } from './glossary.js';
import { $, $$, C, ago, esc, flag, foto, fonte, img, kDe, lang, legivel, link, cru, gt, num, quando, safe, tag, title, tt, versao, when } from './util.js';
export const el = $('#folha'), reg = new Map(), acoes = {}; export let ctx = null; export let app = null; const aiX = new Map(); let volta = null;
export const liga = a => { app = a; };
/** Quem quer pôr algo em toda folha que abre (o Shot usa para o botão de voltar). */
export const aoMostrar = [], aoFechar = [];
export const cabecalho = (nome, sub = '', placa = '', k = '') => `<button class="fecha" data-act="fecha">${t('fechar')}</button><div class="cab ${k}"><p class="placa">${placa}</p><h2 tabindex="-1">${esc(nome)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div><div class="risco"><div class="dupla"></div></div>`;
export function mostra(html, c, larga) { if (!ctx) volta = document.activeElement; ctx = c; el.hidden = false; el.className = larga ? 'larga' : ''; el.innerHTML = html; el.scrollTop = 0; if (!I.google) el.setAttribute('aria-label', $('h2', el)?.textContent || ''); document.body.classList.add('aberta'); for (const f of aoMostrar) f(c); varre(el); mostraAba(); $('h2', el)?.focus({ preventScroll: true }); }
/** Traz a aba escolhida para a parte visível da fileira. */
export const mostraAba = () => { const a = $('.abas [aria-selected=true]', el), f = a?.parentElement; if (f) f.scrollLeft += a.getBoundingClientRect().left - f.getBoundingClientRect().left - (f.clientWidth - a.offsetWidth) / 2; };
export function fecha() { for (const f of aoFechar) f(); ctx = null; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('aberta'); volta?.isConnected && volta.focus?.({ preventScroll: true }); volta = null; }

// ---------- componentes ----------
/** Aviso de página que não carregou, com o botão para tentar outra vez. */
export const falhou = (id, x = '') => `<p class="txt">${t('erro.pagina')}</p><p class="ac"><button class="bt" data-act="vai" data-id="${id}" data-x="${esc(x)}">${t('tentar')}</button></p>`;
export const paises = ids => `<div class="paises">${ids.filter(i => D.byId[i]).map(i => `<button data-act="pais" data-id="${i}">${flag(i)}${esc(C(i).n)}</button>`).join('')}</div>`;
export const est = x => Array.isArray(x.a) && 'd1' in x;
/** Botões de uma notícia: entender, cobertura, salvar, compartilhar. */
export const botoes = (x, curto) => `<div class="ac"><button data-act="porque" data-i="${esc(x.i)}" aria-expanded="false">${t('entender')}</button>${est(x) && x.a.length > 2 ? `<button data-act="historia" data-i="${esc(x.i)}">${t('manchete.leia')}</button>` : ''}${curto ? '</div>' : `<button data-act="salva" data-i="${esc(x.i)}" aria-pressed="${M.salvou(x.i)}">${t(M.salvou(x.i) ? 'salva' : 'salvar')}</button><button data-act="passa" data-i="${esc(x.i)}">${t('compartilhar')}</button></div>`}`;
/** Notícia de fora: a manchete como saiu e o caminho para ler a reportagem inteira traduzida. */
const original = x => { const v = versao(x), l = v.ol || v.l; return v.ou || (l && l !== I.l && !x.ed) ? `<p class="orig">${I.google ? '' : v.auto ? `<a href="${safe(cru(x))}" target="_blank" rel="noopener">${t('ler.orig')}</a>` : `<a href="${esc(gt(cru(x)))}" target="_blank" rel="noopener">${t('ler.trad')}</a>`}</p>` : ''; };
export const meta = x => { const v = versao(x), n = x.n || 1, d = est(x) ? x.d1 : x.d; return `<p class="meta">${d ? `<time title="${esc(when(d))}" data-ago="${d}">${ago(d)}</time>` : ''}${x.ed ? '' : `<button class="fonte" data-act="jornal" data-x="${esc(fonte(x) || '')}">${esc(fonte(x) || '')}</button>`}${n > 1 ? `<span>${t('portais', { n: num(n) })}${x.nl > 1 ? `, ${t('idiomas', { n: x.nl })}` : ''}</span>` : ''}${v.auto ? `<span>${t('trad.auto', { l: esc(lang(v.ol)) })}</span>` : v.l && v.l !== I.l ? `<span>${t('em.idioma', { l: esc(lang(v.l)) })}</span>` : ''}</p>`; };
/** Uma notícia. chapeu: 'pais' (listas do mundo) ou 'tag' (página de um país). */
export function noticia(x, { tam = '', fotoG, chapeu = 'pais', semBotoes, curto, aberta } = {}) {
  reg.set(x.i, x); const ch = chapeu === 'pais' ? C(x.c[0]).n : tag(x.g[0]);
  return `<article class="${tam} ${x.k}" data-art="${esc(x.i)}">${fotoG ? img(x, 'grande') : img(x, 'mini')}<p class="chapeu">${esc(ch)}</p>${x.ed ? `<button class="h" data-act="historia" data-i="${x.i}">${esc(x.t)}</button><p class="resumo">${esc(x.txt)}</p>` : `<a class="h" ${tt(x)} href="${safe(link(x))}" target="_blank" rel="noopener">${esc(title(x))}</a>`}${original(x)}${meta(x)}${semBotoes ? '' : botoes(x, curto)}${aberta ? porque(x) : ''}</article>`;
}
/** Texto do robô no idioma de quem lê; sem ele, em inglês (que o navegador pode traduzir). */
export const textoIA = r => !r ? null : r[I.l] ? { t: r[I.l], l: I.l } : r.en && TR.has(`ia${r.at}${r.en.length}`) ? { t: TR.get(`ia${r.at}${r.en.length}`), l: I.l } : r.en && (I.google || M.cfg('orig')) ? { t: r.en, l: 'en' } : null;
export const resumoIA = (r, tit = '') => { const x = textoIA(r); return x ? `<div class="ia">${tit ? `<h4>${tit}</h4>` : ''}<p class="txt" data-tt="ia${r.at}${x.t.length}" data-tl="${x.l}"${x.l !== I.l && !I.google ? ` lang="${x.l}"` : ''}>${esc(x.t)}</p><p class="small">${t('ia.nota', { t: `<span data-ago="${r.at}">${ago(r.at)}</span>` })}</p></div>` : ''; };
/** Texto que aparece sobre cada cor das barras de editoria: nome e porcentagem. */
export const dicaK = (k, v, soma) => { const p = v / (soma || 1) * 100; return `<b>${esc(t('k.' + k))}</b><br>${p < 1 ? '&lt; 1' : Math.round(p)}%`; };
export const lista = (l, o) => `<div class="lista">${l.map(x => noticia(x, o)).join('')}</div>`;
export const curta = a => { reg.set(a.i, a); return `<li class="${a.k}" data-i="${esc(a.i)}"><time data-hora="${a.d || a.d1}">${quando(a.d || a.d1)}</time><div><p class="chapeu">${esc(C(a.c[0]).n)}</p><a class="h" ${tt(a)} href="${safe(link(a))}" target="_blank" rel="noopener">${esc(title(a))}</a><p class="small">${esc(fonte(a) || '')}</p></div></li>`; };
export function porque(x) {
  const g = x.g[0], terms = !propria('g.fmi') ? [] : termsIn([x.t, title(x), ...(x.a || []).map(a => a.t || '')].join(' ')), src = est(x) ? x.a : x.x || [], ai = aiX.get(x.i);
  return `<div class="expl">${ai ? aiTexto(ai) : propria(`tag.${g}.q`) ? `<p><b>${t('porque.oque', { x: esc(tag(g)) })}</b> ${esc(t(`tag.${g}.o`))}</p><p><b>${t('porque.importa')}</b> ${esc(t(`tag.${g}.q`))}</p>` : ''}
  ${terms.map(k => `<p><b>${esc(t('g.' + k.id))}.</b> ${esc(t(`g.${k.id}.d`))}</p>`).join('')}
  ${x.c.length > 1 ? `<div><p class="small">${t('porque.paises')}</p>${paises(x.c)}</div>` : ''}
  ${src.length ? `<div><p class="small" style="margin-bottom:6px">${t(est(x) ? 'porque.fontes' : 'porque.outros')}</p><ul>${src.map(a => `<li><a href="${safe(a.u)}" target="_blank" rel="noopener">${esc(a.s)}</a>${a.l && a.l !== I.l ? ` <span class="small">${t('em.idioma', { l: esc(lang(a.l)) })}, <a href="${esc(gt(a.u))}" target="_blank" rel="noopener">${t('traduzido')}</a></span>` : ''}${a.t ? `<br><span class="small" ${tt({ ...a, i: a.i })}>${legivel({ l: I.l, ...a }) ? esc(title(a)) : ''}</span>` : ''}</li>`).join('')}</ul></div>` : !est(x) && x.l !== I.l && x.u ? `<p class="small"><a href="${esc(gt(x.u))}" target="_blank" rel="noopener">${t('traduzido')}</a></p>` : ''}
  ${D.ai && !ai ? `<div><button class="bt" data-act="explica" data-i="${esc(x.i)}">${t('ia.explicar')}</button></div>` : ''}</div>`;
}
const aiTexto = a => [['ia.fato', a.o_que], ['ia.contexto', a.contexto], ['ia.importa', a.por_que], ['ia.olho', a.olho]].filter(x => x[1]).map(([h, s]) => `<p><b>${t(h)}.</b> ${esc(s)}</p>`).join('');
const cartao = a => { reg.set(a.i, a); return `<li data-i="${esc(a.i)}" class="${a.k}"><a class="h" style="font-weight:400" href="${safe(link(a))}" target="_blank" rel="noopener">${foto(a) ? img(a) : `<span class="semfoto">${flag(a.c[0])}</span>`}<span class="h" ${tt(a)}>${esc(title(a))}</span></a><p class="meta"><time data-hora="${a.d}">${quando(a.d)}</time><span>${esc(a.s)}</span></p></li>`; };
export const fita = (l, tit = t('sec.fio')) => `<section id="novas" ${l.length ? '' : 'hidden'}><h3>${tit}</h3><ul class="fita">${l.slice(0, 14).map(cartao).join('')}</ul></section>`;
/** Notícia nova com a folha aberta: entra no lugar certo sem mexer no resto da leitura. */
export function chegou(a) {
  if (!ctx) return; if (legivel(a)) ctx.novo?.(a); const f = $('#novas .fita', el), h = $('#capaagora', el);
  if (f && ctx.vivo?.(a)) { $('#novas', el).hidden = false; f.insertAdjacentHTML('afterbegin', cartao(a)); f.firstElementChild.classList.add('novo'); if (f.children.length > 20) f.lastElementChild.remove(); varre(f); }
  if (h && legivel(a)) { h.insertAdjacentHTML('afterbegin', curta(a)); h.firstElementChild.classList.add('novo'); if (h.children.length > 8) h.lastElementChild.remove(); varre(h); }
}

// ---------- ações comuns ----------
/** Copia (ou manda, no celular) um link que abre o país com esta notícia no alto. */
export const passa = x => x && app.compartilha(title(x), '#' + (x.c[0] || '').toLowerCase() + (x.ed || !x.c[0] ? '' : '/' + encodeURIComponent(x.i)));
Object.assign(acoes, {
  fecha: () => { const de = Mao.veioDe(); /* detalhe aberto de dentro de outra página volta para ela; o resto volta ao globo */ (ctx?.tipo === 'historia' || ctx?.tipo === 'jornal' && de !== 'jornal' || ctx?.tipo === 'pais' && de !== 'pais') && de && de !== 'home' && de !== 'menu' ? history.back() : app.home(); }, pais: b => app.pais(b.dataset.id), historia: b => app.historia(reg.get(b.dataset.i)), vai: b => app.vai(b.dataset.id, b.dataset.x),
  porque: b => { const a = b.closest('article'), w = $('.expl', a), on = !w; w ? w.remove() : (a.insertAdjacentHTML('beforeend', porque(reg.get(b.dataset.i))), varre(a)); b.setAttribute('aria-expanded', on); },
  salva: b => { const s = M.salva(reg.get(b.dataset.i)); $$(`[data-act=salva][data-i="${CSS.escape(b.dataset.i)}"]`, el).forEach(x => { x.setAttribute('aria-pressed', s); x.textContent = t(s ? 'salva' : 'salvar'); }); },
  passa: b => passa(reg.get(b.dataset.i)),
  explica: async b => { const x = reg.get(b.dataset.i), a = b.closest('article'); b.disabled = true; b.textContent = t('ia.busca'); try { aiX.set(x.i, await ask('explicar', { i: x.i, t: x.t, s: fonte(x), c: x.c, g: x.g, o: (x.a || []).slice(1, 5).map(y => y.t) })); if (a.isConnected) $('.expl', a).outerHTML = porque(x); } catch (e) { b.disabled = false; b.textContent = t('tentar'); b.insertAdjacentHTML('afterend', `<p class="small">${esc(e.message)}</p>`); } },
});
el.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) acoes[b.dataset.act]?.(b); });
el.addEventListener('error', e => { if (e.target.tagName !== 'IMG') return; const f = e.target.closest('.fita'); f ? e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'semfoto' })) : (e.target.closest('.foto') || e.target).remove(); }, true);
el.addEventListener('scroll', () => { if (innerWidth < 1000 && innerHeight > 500 && el.scrollTop > 30) el.classList.add('alta'); }, { passive: true });
const dica = $('#chart-tip'); let somedica; const mostraDica = e => { clearTimeout(somedica); const x = e.target.closest('[data-tip]'); if (!x) { dica.hidden = true; return; } dica.innerHTML = x.dataset.tip; dica.hidden = false; dica.style.left = Math.min(innerWidth - dica.offsetWidth - 8, Math.max(8, e.clientX - dica.offsetWidth / 2)) + 'px'; dica.style.top = e.clientY - dica.offsetHeight - (e.pointerType === 'touch' ? 30 : 14) + 'px'; if (e.pointerType === 'touch') somedica = setTimeout(() => { dica.hidden = true; }, 2200); }; el.addEventListener('pointermove', mostraDica); el.addEventListener('pointerdown', mostraDica); el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') dica.hidden = true; });
