// Fio ao vivo na tela inicial, balões sobre o globo e o contador de notícias.
import { W } from './live.js';
import { T, liga, varre } from './trad.js';
import { $, C, HEX, ago, esc, flag, icon, num, tag, tt } from './util.js';
const box = $('#fio'), ol = $('#fiol'), ticker = $('#ticker'); let ctx, layer = null, parado = false, shown = 0, reprise = 0, tira = null, ultimo = 0;
const ok = a => !layer || a.k === layer;
const row = (a, first) => `<li data-i="${esc(a.i)}" class="${a.k}${first ? ' cap' : ''}"><button>${a.m ? `<img src="${esc(a.m)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span class="m">${flag(a.c[0])}<b>${esc(C(a.c[0]).n)}</b><time data-ago="${a.d}">${ago(a.d)}</time></span><strong ${tt(a)}>${esc(a.t)}</strong><span class="s">${esc(a.s)}<i>${esc(tag(a.g[0]))}</i></span></button></li>`;
export function init(c) {
  ctx = c; ol.addEventListener('click', e => { const li = e.target.closest('li'); if (li) ctx.abre(W.byId.get(li.dataset.i)); }); ol.addEventListener('error', e => e.target.tagName === 'IMG' && e.target.remove(), true);
  ol.addEventListener('pointerover', e => { const a = W.byId.get(e.target.closest('li')?.dataset.i); if (a) ctx.brilha(a.c[0]); }); ol.addEventListener('pointerleave', () => ctx.brilha(null));
  $('#fiop').onclick = () => { parado = !parado; $('#fiop').innerHTML = icon(parado ? 'play' : 'pause'); $('#fiop').setAttribute('aria-label', parado ? 'Continuar o fio' : 'Pausar o fio'); if (!parado) desenha(); };
  const t = $('#fiot'); if (T.pode) { t.hidden = false; const p = () => t.setAttribute('aria-pressed', T.on); t.onclick = async () => { const v = !T.on; if (v) t.textContent = 'Preparando'; const ok = await liga(v); t.textContent = 'Traduzir'; if (!ok) { t.hidden = true; ctx.aviso('Este navegador não traduz sozinho. No Chrome ou no Edge do computador, funciona.'); } if (!T.on) desenha(); p(); }; p(); }
  ticker.onclick = () => { const a = W.byId.get(ticker.dataset.i); if (a) ctx.abre(a); }; setInterval(() => { if (!document.hidden && Date.now() - ultimo > 6500) proxima(); }, 1000);
}
export function filtra(k) { layer = k; desenha(); }
export function desenha() { const l = W.list.filter(ok).slice(0, 40); shown = l.length; box.hidden = !W.list.length; ol.innerHTML = l.map((a, i) => row(a, !i && a.m)).join('') || '<li class="vazio">Nenhuma notícia desta editoria nas últimas horas. As próximas aparecem aqui sozinhas.</li>'; conta(); varre(ol); }
export function conta() { const t = Date.now() / 1000, n = W.list.filter(a => t - a.d < 3600).length; $('#fion').textContent = n ? `${num(n)} na última hora` : ''; box.classList.toggle('on', W.on); }
/** Uma notícia acabou de sair. */
export function chegou(a) {
  conta(); if (ok(a)) { ctx.pulsa(a, 1.25); balao(a); if (!parado && ol.scrollTop < 40) { const c = $('.cap', ol); if (c && a.m) c.classList.remove('cap'); $('.vazio', ol)?.remove(); ol.insertAdjacentHTML('afterbegin', row(a, a.m)); const li = ol.firstElementChild; li.classList.add('novo'); while (ol.children.length > 40) ol.lastElementChild.remove(); varre(li); } }
}
/** Enquanto nada novo chega, o globo relembra as mais recentes, sempre com a hora verdadeira. */
function proxima() { if (!ctx.emCasa()) return; let l = W.list.filter(ok).slice(0, 40); if (!T.on) { const p = l.filter(a => a.l === 'pt'); if (p.length > 5) l = p; } l = l.slice(0, 24); if (!l.length) return; const a = l[reprise++ % l.length]; ctx.pulsa(a, .8); balao(a); }
function balao(a) {
  ultimo = Date.now(); ticker.hidden = false; ticker.dataset.i = a.i; ticker.className = a.k; ticker.innerHTML = `${flag(a.c[0])}<span ${tt(a)}>${esc(a.t)}</span><time data-ago="${a.d}">${ago(a.d)}</time>`; varre(ticker.parentElement);
  tira?.(); tira = null; if (!ctx.emCasa()) return; const el = document.createElement('button'); el.className = 'balao ' + a.k; el.innerHTML = `<span class="m">${flag(a.c[0])}<b>${esc(C(a.c[0]).n)}</b><time data-ago="${a.d}">${ago(a.d)}</time></span><strong ${tt(a)}>${esc(a.t.length > 96 ? a.t.slice(0, 94) + '…' : a.t)}</strong>`; el.onclick = () => ctx.abre(a); document.body.append(el); varre(el.parentElement === document.body ? el : document); const off = ctx.prende(el, C(a.c[0]).ll); tira = off; setTimeout(() => { if (tira === off) { off(); tira = null; } }, 6200);
}
export const limpa = () => { tira?.(); tira = null; };
