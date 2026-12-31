// Coluna ao vivo da tela inicial e a legenda que aponta no globo a última notícia.
import { M } from './meu.js';
import { W } from './live.js';
import { I, t } from './i18n.js';
import { T, liga, varre } from './trad.js';
import { $, C, ago, esc, foto, leio, num, quando, refaz, safe, title, tt } from './util.js';
const box = $('#fio'), ol = $('#fiol'); let ctx, camada = null, parado = false, volta = 0, tira = null, ultimo = 0;
const ok = a => !camada || a.k === camada;
const linha = (a, grande) => `<li data-i="${esc(a.i)}" class="${a.k}"><button>${grande && foto(a) ? `<img src="${safe(foto(a))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<time data-hora="${a.d}" title="${ago(a.d)}">${quando(a.d)}</time><span><span class="chapeu">${esc(C(a.c[0]).n)}</span><strong ${tt(a)}>${esc(title(a))}</strong><small>${esc(a.s)}</small></span></button></li>`;
export function init(c) {
  ctx = c; ol.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) ctx.abre(W.byId.get(li.dataset.i)); }); ol.addEventListener('error', e => e.target.tagName === 'IMG' && e.target.remove(), true);
  ol.addEventListener('pointerover', e => { const a = W.byId.get(e.target.closest('[data-i]')?.dataset.i); if (a) ctx.brilha(a.c[0]); }); ol.addEventListener('pointerleave', () => ctx.brilha(null));
  $('#fiop').onclick = e => { parado = !parado; e.currentTarget.textContent = t(parado ? 'vivo.continuar' : 'vivo.pausar'); if (!parado) desenha(); };
  setInterval(() => { if (!document.hidden && Date.now() - ultimo > 8000) proxima(); }, 1000);
}
export function filtra(k) { camada = k; desenha(); }
export function desenha() { const l = W.list.filter(ok).slice(0, 50); box.hidden = !W.list.length; let foi = -9; refaz(ol, l, a => { const i = l.indexOf(a), g = foto(a) && i - foi > 6; if (g) foi = i; return linha(a, g); }); if (!l.length) ol.innerHTML = `<li class="vazio">${t('vivo.vazio')}</li>`; conta(); varre(ol); }
export function conta() { const z = Date.now() / 1000, n = W.list.filter(a => z - a.d < 3600).length; const s = n ? t('vivo.hora', { n: num(n) }) : '', e = $('#fion'); if (e._t !== s) e.textContent = e._t = s; }
/** Uma notícia acabou de sair. */
export function chegou(a) { conta(); if (!ok(a)) return; if (ctx.emCasa()) { ctx.pulsa(a, 1.25); nota(a); } if (!parado && ol.scrollTop < 40) { $('.vazio', ol)?.remove(); ol.insertAdjacentHTML('afterbegin', linha(a, !ol.firstElementChild?.querySelector('img'))); const li = ol.firstElementChild; li.classList.add('novo'); while (ol.children.length > 50) ol.lastElementChild.remove(); varre(li); } }
/** Enquanto nada novo chega, o globo relembra as mais recentes, sempre com a hora verdadeira. */
function proxima() { if (!ctx.emCasa()) return; let l = W.list.filter(ok).slice(0, 60); l = l.slice(0, 24); if (!l.length) return; const a = l[volta++ % l.length]; ctx.pulsa(a, .8); nota(a); }
function nota(a) { ultimo = Date.now(); tira?.(); tira = null; const s = title(a), e = document.createElement('button'); e.className = 'nota ' + a.k; e.innerHTML = `<span class="chapeu">${esc(C(a.c[0]).n)}<time>${quando(a.d)}</time></span><strong ${tt(a)}>${esc(s.length > 100 ? s.slice(0, 98) + '…' : s)}</strong><small>${esc(a.s)}</small>`; e.onclick = () => ctx.abre(a); document.body.append(e); varre(); const off = ctx.prende(e, C(a.c[0]).ll); tira = off; setTimeout(() => { if (tira === off) { off(); tira = null; } }, 7400); }
export const limpa = () => { tira?.(); tira = null; };
