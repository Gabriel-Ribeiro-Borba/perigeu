// Tocador: barra que lê as principais notícias em sequência, com pausa entre elas, velocidade e atalho para a cobertura.
import { D } from './data.js'; import { I, t } from './i18n.js'; import { M } from './meu.js'; import { app, reg, textoIA } from './folha.js'; import { V, le, para } from './voz.js'; import { varre } from './trad.js';
import { $, C, esc, flag, leio, title, tt } from './util.js';
let l = [], pos = 0, bar = null; const roteiro = x => [{ t: `${C(x.c[0]).n}.`, l: I.loc }, x.r?.[I.l] ? { t: x.r[I.l], l: I.loc } : { t: title(x), l: I.loc }];
/** As histórias que dá para ouvir no idioma da pessoa. */
export const ouviveis = () => D.world.stories.filter(x => x.r?.[I.l] || leio(x) >= 1.5 || (I.l !== 'pt' && leio(x))).slice(0, 12);
async function roda(i, abre) { pos = i; const itens = [...(abre ? [{ id: 'abre', txt: t('vz.abre') }] : []), ...l.slice(i).map(x => ({ id: x.i, txt: roteiro(x) })), { id: 'fecha', txt: t('vz.fecha') }], d = abre ? 1 : 0; const fim = await le(itens, { abre, aoMudar: n => { const k = i + n - d; if (l[k]) { pos = k; mostra(); app.voa?.(l[k]); } } }); if (fim) fecha(); }
function mostra() { const x = l[pos]; if (!bar || !x) return; reg.set(x.i, x); $('.tq', bar).innerHTML = `<span class="small">${t('vz.noar', { i: pos + 1, n: l.length })}</span><button data-t="abre">${flag(x.c[0])}<span ${tt(x)}>${esc(title(x))}</span></button>`; varre(bar); }
export function fecha() { para(); bar?.remove(); bar = null; document.body.classList.remove('tocando'); }
export function abre(lista) {
  if (bar) return fecha(); l = lista || ouviveis(); if (!l.length) return app.aviso(t('vz.nada')); bar = document.createElement('section'); bar.id = 'tocador'; bar.setAttribute('aria-label', t('vz.titulo')); bar.innerHTML = `<div class="onda" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="tq" aria-live="polite"></div><div class="tb"><button data-t="ant">${t('tv.anterior')}</button><button data-t="prox">${t('tv.proxima')}</button><button data-t="rit" aria-label="${t('aj.ritmo')}">${String(M.cfg('ritmo') || 1).replace('.', ',')}×</button><button data-t="fim">${t('capa.parar')}</button></div>`; document.body.append(bar); document.body.classList.add('tocando');
  bar.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; ({ ant: () => roda(Math.max(0, pos - 1)), prox: () => pos + 1 < l.length ? roda(pos + 1) : fecha(), fim: fecha, abre: () => app.historia(l[pos]), rit: () => { const r = [.9, 1, 1.15, 1.3], n = r[(r.indexOf(M.cfg('ritmo') || 1) + 1) % r.length]; M.set('ritmo', n); b.textContent = String(n).replace('.', ',') + '×'; roda(pos); } })[b.dataset.t](); }; mostra(); roda(0, true);
}
export const tocando = () => !!bar;
