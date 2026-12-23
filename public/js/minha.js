// Minha página: novidades do que a pessoa segue, todos os países para seguir, notícias salvas e o passaporte com carimbos.
import { D, country } from './data.js';
import { I, t } from './i18n.js';
import { ED } from './topics.js';
import { M } from './meu.js';
import { W, wireFor } from './live.js';
import { procura } from './arquivo.js';
import { varre } from './trad.js';
import { acoes, app, cabecalho, ctx, curta, el, lista, mostra, noticia } from './folha.js';
import { $, $$, C, esc, flag, fold, leio, num, title } from './util.js';
const REG = ['Américas', 'Europa', 'África', 'Ásia', 'Oceania'], ord = (a, b) => a.n.localeCompare(b.n, I.loc); let aba = 'novas', q = '', busca = '';
const ABAS = [['novas', 'mi.novas'], ['paises', 'mi.paises'], ['salvas', 'mi.salvas'], ['pass', 'meu.passaporte']];
export function pagina(x) {
  aba = ABAS.some(a => a[0] === x) ? x : M.seguindo.length || M.temas.length ? 'novas' : 'paises'; const me = { tipo: 'meu' };
  mostra(cabecalho(t('n.meu'), t('meu.d')) + `<div class="abas" role="tablist">${ABAS.map(([k, y]) => `<button role="tab" data-act="miaba" data-t="${k}" aria-selected="${aba === k}">${t(y)}${k === 'salvas' && M.salvas.length ? ` <span class="small">${M.salvas.length}</span>` : k === 'paises' && M.seguindo.length ? ` <span class="small">${M.seguindo.length}</span>` : ''}</button>`).join('')}</div><div class="pag" id="corpo"></div>`, me); desenha();
}
function desenha() { const b = $('#corpo', el); if (!b) return; ({ novas, paises, salvas, pass })[aba](b); varre(b); }
async function novas(b) {
  const me = ctx, seg = M.seguindo.filter(i => D.byId[i]); if (!seg.length && !M.temas.length) { b.innerHTML = `<p class="txt">${t('mi.vazio')}</p><button class="bt cheio" data-act="miaba" data-t="paises" style="margin-top:14px">${t('mi.escolher')}</button>`; return; }
  b.innerHTML = `${seg.length ? `<section><h3>${t('meu.segue')}</h3><div id="mis">${seg.map(id => `<article class="mip" data-id="${id}"><button class="nomep" data-act="pais" data-id="${id}">${flag(id)}<b>${esc(C(id).n)}</b></button><ul class="linhas"></ul></article>`).join('')}</div></section>` : ''}${M.temas.length ? `<section><h3>${t('mi.temas')}</h3>${M.temas.map((x, i) => `<article class="mip" data-tema="${i}"><button class="nomep" data-act="vai" data-id="pesquisa" data-x="${esc(x)}"><b>${esc(x)}</b></button> <button class="lk small" data-act="mitira" data-x="${esc(x)}">${t('mi.tirar')}</button><ul class="linhas"></ul></article>`).join('')}</section>` : ''}`;
  for (const id of seg.slice(0, 24)) country(id).then(p => { if (ctx !== me || aba !== 'novas') return; const u = $(`.mip[data-id="${id}"] ul`, el); if (!u) return; const v = new Set(), l = [...wireFor(id), ...p.items].filter(a => !v.has(a.i) && v.add(a.i)).sort((a, b) => (leio(b) > 0) - (leio(a) > 0) || b.d - a.d).slice(0, 4).sort((a, b) => b.d - a.d); u.innerHTML = l.map(curta).join('') || `<li class="small">${t('meu.nada')}</li>`; varre(u); }).catch(() => {});
  for (const [i, x] of M.temas.entries()) { const { l } = await procura(x, { dias: 7 }); if (ctx !== me || aba !== 'novas') return; const u = $(`.mip[data-tema="${i}"] ul`, el); if (u) { u.innerHTML = l.sort((a, b) => leio(b) - leio(a) || b.d - a.d).slice(0, 4).map(curta).join('') || `<li class="small">${t('meu.nada')}</li>`; varre(u); } }
}
const cartao = c => { const s = D.world.stats[c.id], on = M.seguindo.includes(c.id); return `<li><button class="nomep" data-act="pais" data-id="${c.id}">${flag(c.id)}<span>${esc(c.n)}<small>${s ? t('hoje', { n: num(s.n) }) : ''}</small></span></button><button class="estrela" data-act="mise" data-id="${c.id}" aria-pressed="${on}" aria-label="${esc(t(on ? 'mi.deixar' : 'mi.seguir', { x: c.n }))}"></button></li>`; };
function paises(b) {
  b.innerHTML = `<label class="oculto" for="mq">${t('mi.busca', { n: D.geo.list.length })}</label><input class="cp" id="mq" type="search" placeholder="${t('mi.busca', { n: D.geo.list.length })}" value="${esc(q)}" autocomplete="off"><div id="mil"></div>`;
  const put = () => { const f = fold(q); $('#mil').innerHTML = [...(f ? [] : [['', D.geo.list.filter(c => M.seguindo.includes(c.id))]]), ...REG.map(r => [r, D.geo.list.filter(c => c.reg === r)]), ['*', D.geo.list.filter(c => !REG.includes(c.reg))]].map(([r, l]) => [r, l.filter(c => !f || [c.n, c.pt, c.en, c.es, c.cap].some(x => x && fold(x).includes(f))).sort(ord)]).filter(x => x[1].length).map(([r, l]) => `<section><h4>${r === '' ? t('meu.segue') : r === '*' ? t('mi.outros') : t('reg.' + r)} <span class="small">${l.length}</span></h4><ul class="todos">${l.map(cartao).join('')}</ul></section>`).join('') || `<p>${t('mi.nenhum')}</p>`; }; put(); $('#mq').oninput = e => { q = e.target.value; put(); };
}
function salvas(b) { if (!M.salvas.length) { b.innerHTML = `<p class="txt">${t('meu.salvas.v')}</p>`; return; } b.innerHTML = `<label class="oculto" for="ms">${t('mi.buscasalva')}</label><input class="cp" id="ms" type="search" placeholder="${t('mi.buscasalva')}" value="${esc(busca)}"><div class="ac"><button data-act="micopia">${t('mi.copiar')}</button></div><div id="msl"></div>`; const put = () => { const f = fold(busca), l = M.salvas.filter(a => !f || fold(title(a) + ' ' + a.s + ' ' + C(a.c[0]).n).includes(f)); $('#msl').innerHTML = l.length ? lista(l) : `<p>${t('mi.nenhum')}</p>`; varre($('#msl')); }; put(); $('#ms').oninput = e => { busca = e.target.value; put(); }; }
const semente = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const carimbo = ([id, d]) => { const h = semente(id), c = C(id), q = new Date(d * 1000).toLocaleDateString(I.loc, { day: '2-digit', month: '2-digit', year: 'numeric' }); return `<button class="carimbo m${h % 4} ${ED[h % 6]}" style="--a:${h % 15 - 7}deg" data-act="pais" data-id="${id}"><span>${esc(t('reg.' + c.reg))}</span><b>${esc(c.n)}</b><i>${q}</i></button>`; };
function pass(b) {
  const v = M.visitados, ids = Object.entries(v).filter(([i]) => D.byId[i]).sort((a, b) => b[1] - a[1]), n = ids.length, tot = D.geo.list.length;
  b.innerHTML = `<section><p class="txt">${t('meu.pass.d', { n: `<b>${n}</b>`, t: tot })}</p><div class="escala" style="margin:12px 0"><i style="width:${n / tot * 100}%"></i></div><div class="regioes">${REG.map(r => { const l = D.geo.list.filter(c => c.reg === r), m = l.filter(c => v[c.id]).length; return `<div><b>${m}/${l.length}</b><span>${t('reg.' + r)}</span></div>`; }).join('')}</div></section>${n ? `<section class="paginapass"><h4>${t('mi.carimbos')}</h4><div class="carimbos">${ids.slice(0, 60).map(carimbo).join('')}</div></section>` : `<p>${t('mi.semcarimbo')}</p>`}<section>${REG.map(r => { const l = D.geo.list.filter(c => c.reg === r); return `<h4>${t('reg.' + r)}</h4><div class="passa">${l.sort((a, b) => !!v[b.id] - !!v[a.id] || ord(a, b)).map(c => `<button data-act="pais" data-id="${c.id}" class="${v[c.id] ? 'sim' : ''}" title="${esc(c.n)}" aria-label="${esc(c.n)}">${flag(c.id)}</button>`).join('')}</div>`; }).join('')}</section>`;
}
Object.assign(acoes, {
  miaba: b => { aba = b.dataset.t; $$('[role=tab]', el).forEach(x => x.setAttribute('aria-selected', x.dataset.t === aba)); desenha(); app.rota('meu/' + aba); }, mitira: b => { M.segueTema(b.dataset.x); desenha(); },
  mise: b => { const on = M.segue(b.dataset.id); $$(`[data-act=mise][data-id="${b.dataset.id}"]`, el).forEach(x => { x.setAttribute('aria-pressed', on); x.setAttribute('aria-label', t(on ? 'mi.deixar' : 'mi.seguir', { x: C(b.dataset.id).n })); }); app.mudou(); app.aviso(t(on ? 'mi.segueagora' : 'mi.naosegue', { x: C(b.dataset.id).n })); },
  micopia: () => app.copia(M.salvas.map(a => `${title(a)}\n${a.u}`).join('\n\n')),
});
