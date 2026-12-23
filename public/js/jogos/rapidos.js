// Jogos rápidos da edição: Silhueta (que país tem este formato?) e Manchete com lacuna (que palavra falta?).
import { C, D, material, resultado, som, sorte, t, tela } from './nucleo.js'; import { $, $$, esc, flag, fold } from '../util.js'; import { silhueta as desenho } from '../mapa.js';
const N = 6;
function rodadas(ctx, nome, l, refaz) {
  const g = []; let i = 0; const passo = () => {
    const q = l[i]; tela(ctx, nome, `<ol class="bolas" aria-hidden="true">${l.map((_, k) => `<li class="${g[k] === undefined ? (k === i ? 'aqui' : '') : g[k] ? 'sim' : 'nao'}"></li>`).join('')}</ol><h2 class="qp" tabindex="-1">${esc(q.p)}</h2>${q.x}<div class="opc duas">${q.o.map((x, k) => `<button data-k="${k}">${x.h}</button>`).join('')}</div><p id="jd" role="status"></p><div class="ctl"></div>`, `<span>${t('jogo.de', { i: i + 1, n: l.length })}</span>`); const el = $('#palco'); $('h2', el).focus({ preventScroll: true });
    $$('.opc button', el).forEach(b => b.onclick = () => { const certo = q.o[+b.dataset.k].ok; g[i] = certo; som(certo ? 'certo' : 'errado'); $$('.opc button', el).forEach(z => { z.disabled = true; if (q.o[+z.dataset.k].ok) z.classList.add('sim'); }); if (!certo) b.classList.add('nao'); $('#jd').textContent = certo ? t('quiz.boa') : t('quiz.certa', { x: q.certa }); if (q.pais) ctx.olha(q.pais); $('.ctl', el).innerHTML = `<button class="bt cheio" id="jn">${t(i + 1 < l.length ? 'jogo.proximo' : 'jogo.resultado')}</button>`; $('#jn').onclick = () => ++i < l.length ? passo() : resultado(ctx, nome, g.filter(Boolean).length / l.length * 100, { txt: t('qz.fim', { n: g.filter(Boolean).length, t: l.length }), grade: g.map(x => x ? '🟩' : '🟥').join(''), refaz }); $('#jn').focus({ preventScroll: true }); });
  }; passo();
}
export async function silhueta(ctx) {
  const j = await material(), r = sorte('silhueta'), gr = D.geo.list.filter(c => c.area > 25000 && c.pop?.[1] > 1e6 && c.id !== 'AQ'), l = [];
  for (const c of r.mix(gr.filter(c => (j.st[c.id] || 0) > 20))) { if (l.length === N) break; const d = await desenho(c.id, 260, 170); if (!d) continue; const o = r.mix([c, ...r.mix(gr.filter(z => z.id !== c.id && z.reg === c.reg)).slice(0, 3)]); if (o.length < 4) continue; l.push({ p: t('si.pergunta'), x: `<svg class="forma" viewBox="0 0 260 170" role="img" aria-label="${esc(t('si.alt', { x: c.reg }))}">${d}</svg>`, o: o.map(z => ({ h: esc(z.n), ok: z.id === c.id })), certa: C(c.id).n, pais: c.id }); }
  l.length ? rodadas(ctx, 'silhueta', l, () => silhueta(ctx)) : ctx.vai('jogos');
}
/** Palavra que vale esconder: minúscula, longa e que apareça uma vez só na manchete. */
const candidatas = s => (s.match(/(?<=^|[\s“"'(])[\p{Ll}]{6,}(?=$|[\s,.;:!?”"')])/gu) || []).filter(w => s.split(w).length === 2);
export const temLacuna = l => !['ja', 'zh', 'ar', 'hi'].includes(l);
export async function lacuna(ctx) {
  const j = await material(), r = sorte('lacuna'), v = new Set(), h = r.mix(j.meus).filter(a => a.t.length > 40 && a.t.length < 130 && candidatas(a.t).length && !v.has(fold(a.t).slice(0, 30)) && v.add(fold(a.t).slice(0, 30))), lingua = a => h.filter(b => b.l === a.l), l = [];
  for (const a of h) { if (l.length === N) break; const w = r.um(candidatas(a.t)), falsas = [...new Set(r.mix(lingua(a).filter(b => b !== a).flatMap(b => candidatas(b.t))).filter(x => !a.t.includes(x) && x.slice(0, 4) !== w.slice(0, 4) && x.slice(-1) === w.slice(-1) && Math.abs(x.length - w.length) < 4))].slice(0, 3); if (falsas.length < 3) continue; l.push({ p: t('la.pergunta'), x: `<p class="txt lac">${flag(a.c)} ${esc(a.t).replace(esc(w), '<b aria-label="…">______</b>')}</p>`, o: r.mix([w, ...falsas]).map(x => ({ h: esc(x), ok: x === w })), certa: w, pais: a.c }); }
  l.length > 2 ? rodadas(ctx, 'lacuna', l, () => lacuna(ctx)) : ctx.vai('jogos');
}
