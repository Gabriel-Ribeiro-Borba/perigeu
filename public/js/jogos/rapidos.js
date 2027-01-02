// Jogos rápidos da edição: Silhueta (que país tem este formato?) e Manchete com lacuna (que palavra falta?).
import { lacunas, faltou } from './edicao.js'; import { avanca, gira, C, D, material, resultado, som, sorte, t, tela } from './nucleo.js'; import { $, $$, esc, flag } from '../util.js'; import { silhueta as desenho } from '../mapa.js';
const N = 6;
function rodadas(ctx, nome, l, refaz) {
  const g = []; let i = 0; const passo = () => {
    const q = l[i]; tela(ctx, nome, `<ol class="bolas" aria-hidden="true">${l.map((_, k) => `<li class="${g[k] === undefined ? (k === i ? 'aqui' : '') : g[k] ? 'sim' : 'nao'}"></li>`).join('')}</ol><h2 class="qp" tabindex="-1">${esc(q.p)}</h2>${q.x}<div class="opc duas">${q.o.map((x, k) => `<button data-k="${k}">${x.h}</button>`).join('')}</div><p id="jd" role="status"></p><div class="ctl"></div>`, `<span>${t('jogo.de', { i: i + 1, n: l.length })}</span>`); const el = $('#palco'); $('h2', el).focus({ preventScroll: true });
    $$('.opc button', el).forEach(b => b.onclick = () => { const certo = q.o[+b.dataset.k].ok; g[i] = certo; som(certo ? 'certo' : 'errado'); $$('.opc button', el).forEach(z => { z.disabled = true; if (q.o[+z.dataset.k].ok) z.classList.add('sim'); }); if (!certo) b.classList.add('nao'); $('#jd').textContent = certo ? t('quiz.boa') : t('quiz.certa', { x: q.certa }); if (q.pais) ctx.olha(q.pais); $('.ctl', el).innerHTML = `<button class="bt cheio" id="jn">${t(i + 1 < l.length ? 'jogo.proximo' : 'jogo.resultado')}</button>`; avanca(() => ++i < l.length ? passo() : resultado(ctx, nome, g.filter(Boolean).length / l.length * 100, { txt: t('qz.fim', { n: g.filter(Boolean).length, t: l.length }), grade: g.map(x => x ? '🟩' : '🟥').join(''), refaz }), certo); });
  }; passo();
}
export async function silhueta(ctx) {
  const j = await material(), r = sorte('silhueta'), gr = D.geo.list.filter(c => c.area > 25000 && c.pop?.[1] > 1e6 && c.id !== 'AQ'), l = [];
  for (const c of gira('silhueta', gr, 12)) { if (l.length === N) break; const d = await desenho(c.id, 260, 170); if (!d) continue; const o = r.mix([c, ...r.mix(gr.filter(z => z.id !== c.id && z.reg === c.reg)).slice(0, 3)]); if (o.length < 4) continue; l.push({ p: t('si.pergunta'), x: `<svg class="forma" viewBox="0 0 260 170" role="img" aria-label="${esc(t('si.alt', { x: c.reg }))}">${d}</svg>`, o: o.map(z => ({ h: esc(z.n), ok: z.id === c.id })), certa: C(c.id).n, pais: c.id }); }
  l.length ? rodadas(ctx, 'silhueta', l, () => silhueta(ctx)) : faltou(ctx, 'silhueta');
}
export async function lacuna(ctx) {
  const l = lacunas(await material(), N).map(({ a, w, o }) => ({ p: t('la.pergunta'), x: `<p class="txt lac">${flag(a.c)} ${esc(a.t).replace(esc(w), '<b aria-label="…">______</b>')}</p>`, o: o.map(x => ({ h: esc(x), ok: x === w })), certa: w, pais: a.c }));
  l.length > 2 ? rodadas(ctx, 'lacuna', l, () => lacuna(ctx)) : faltou(ctx, 'lacuna');
}
