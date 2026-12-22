// Máquina do tempo: os últimos 30 dias no globo. A cor mostra quem foi mais notícia que o próprio normal.
import { D, extra } from './data.js'; import { varre } from './trad.js';
import { $, C, HEX, esc, flag, icon, num, safe, title, tt } from './util.js';
const el = $('#palco'); let ctx, dias, k, iv, toca, pins = [], vivo = false;
export const init = c => { ctx = c; };
const data = (d, o) => new Date(d * 864e5).toLocaleDateString('pt-BR', { timeZone: 'UTC', ...o });
export async function liga() {
  vivo = true; el.hidden = false; el.className = 'tempo'; el.innerHTML = '<p>Voltando 30 dias no tempo.</p>'; try { dias = (await extra('tempo')).days; } catch { el.innerHTML = '<p>O histórico não carregou. Feche e tente de novo.</p>'; return; } if (!vivo) return; k = 0; toca = !ctx.calmo;
  el.innerHTML = `<div class="h"><h2></h2><button class="r x" aria-label="Fechar a máquina do tempo">${icon('x')}</button></div><p class="small">Países acesos foram mais notícia nesse dia do que costumam ser.</p><div class="regua"><button class="r" id="tpl" aria-label="Tocar ou pausar">${icon(toca ? 'pause' : 'play')}</button><input type="range" min="0" max="${dias.length - 1}" value="0" aria-label="Escolher o dia"><span class="sem"></span></div><ol></ol>`;
  $('.x', el).onclick = () => ctx.casa(); $('input', el).oninput = e => { para(); vai(+e.target.value); }; $('#tpl').onclick = () => { if (toca) return para(); if (k >= dias.length - 1) k = -1; toca = true; $('#tpl').innerHTML = icon('pause'); }; $('ol', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) { para(); ctx.olha(b.dataset.c); } };
  vai(0); clearInterval(iv); iv = setInterval(() => { if (!toca || document.hidden) return; if (k >= dias.length - 1) return para(); vai(k + 1); }, 2300);
}
const para = () => { toca = false; $('#tpl').innerHTML = icon('play'); };
function vai(n) {
  k = n; const d = dias[k], map = {}; for (const i in d.c) if (D.byId[i]) map[i] = [HEX[d.c[i][1]], Math.min(.86, .16 + (d.c[i][0] - 1.15) * .22)]; ctx.pinta(map); $('input', el).value = k; const hoje = k === dias.length - 1; $('h2', el).textContent = hoje ? 'Hoje' : data(d.d, { day: 'numeric', month: 'long' }); $('.sem', el).textContent = data(d.d, { weekday: 'long' });
  const top = d.top.filter(t => D.byId[t.c]); pins.forEach(f => f()); pins = top.map(t => { const e = document.createElement('span'); e.className = 'selo ' + t.k; e.textContent = `${C(t.c).n} ${num(t.r, 1)}×`; document.body.append(e); return ctx.prende(e, C(t.c).ll); });
  $('ol', el).innerHTML = top.map(t => `<li class="${t.k}"><button data-c="${t.c}">${flag(t.c)}<b>${esc(C(t.c).n)}</b><small>${num(t.r, 1)}× o normal</small></button><a href="${safe(t.u)}" target="_blank" rel="noopener" ${tt(t)}>${esc(title(t))}</a></li>`).join('') || '<li class="small">Dia sem nenhum país muito fora do normal.</li>'; varre(el);
}
export function desliga() { if (!vivo) return; vivo = false; clearInterval(iv); pins.forEach(f => f()); pins = []; el.hidden = true; }
