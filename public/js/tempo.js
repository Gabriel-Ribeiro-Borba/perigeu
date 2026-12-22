// Máquina do tempo: os últimos 30 dias no globo. A cor mostra quem foi mais notícia que o próprio normal.
import { D, extra } from './data.js'; import { I, t } from './i18n.js'; import { varre } from './trad.js';
import { $, C, HEX, esc, flag, num, safe, title, tt } from './util.js';
const el = $('#palco'); let ctx, dias, k, iv, toca, pins = [], vivo = false;
export const init = c => { ctx = c; };
const data = (d, o) => new Date(d * 864e5).toLocaleDateString(I.loc, { timeZone: 'UTC', ...o });
export async function liga() {
  vivo = true; el.hidden = false; el.className = 'tempo'; const cima = `<div class="cima"><span>${t('n.tempo')}</span><button id="tpx">${t('fechar')}</button></div>`; el.innerHTML = `${cima}<p>${t('tempo.voltando')}</p>`; $('#tpx').onclick = () => ctx.casa(); try { dias = (await extra('tempo')).days; } catch { $('p', el).textContent = t('tempo.erro'); return; } if (!vivo) return; k = 0; toca = !ctx.calmo;
  el.innerHTML = `${cima}<h2></h2><p class="small">${t('tempo.d')}</p><div class="regua"><button class="bt" id="tpl">${t(toca ? 'tempo.pausar' : 'tempo.tocar')}</button><input type="range" min="0" max="${dias.length - 1}" value="0" aria-label="${t('n.tempo')}"><span class="sem"></span></div><ol></ol>`;
  $('#tpx').onclick = () => ctx.casa(); $('input', el).oninput = e => { para(); vai(+e.target.value); }; $('#tpl').onclick = () => { if (toca) return para(); if (k >= dias.length - 1) k = -1; toca = true; $('#tpl').textContent = t('tempo.pausar'); }; $('ol', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) { para(); ctx.olha(b.dataset.c); } };
  vai(0); clearInterval(iv); iv = setInterval(() => { if (!toca || document.hidden) return; if (k >= dias.length - 1) return para(); vai(k + 1); }, 2300);
}
const para = () => { toca = false; $('#tpl').textContent = t('tempo.tocar'); };
function vai(n) {
  k = n; const d = dias[k], map = {}; for (const i in d.c) if (D.byId[i]) map[i] = [HEX[d.c[i][1]], Math.min(.86, .16 + (d.c[i][0] - 1.15) * .22)]; ctx.pinta(map); $('input', el).value = k; $('h2', el).textContent = data(d.d, { day: 'numeric', month: 'long' }); $('.sem', el).textContent = data(d.d, { weekday: 'long' });
  const top = d.top.filter(x => D.byId[x.c]); pins.forEach(f => f()); pins = top.map(x => { const e = document.createElement('span'); e.className = 'selo ' + x.k; e.textContent = `${C(x.c).n} ${num(x.r, 1)}×`; document.body.append(e); return ctx.prende(e, C(x.c).ll); });
  $('ol', el).innerHTML = top.map(x => `<li class="${x.k}"><button data-c="${x.c}">${flag(x.c)}<b>${esc(C(x.c).n)}</b><small>${t('alta.vezes', { x: num(x.r, 1) })}</small></button><a href="${safe(x.u)}" target="_blank" rel="noopener" ${tt(x)}>${esc(title(x))}</a></li>`).join('') || `<li class="small">${t('tempo.nada')}</li>`; varre(el);
}
export function desliga() { if (!vivo) return; vivo = false; clearInterval(iv); pins.forEach(f => f()); pins = []; el.hidden = true; }
