// Radar: guerras (o que o noticiário fala de combate e de paz, país por país) e doenças (alertas oficiais da OMS).
import { barras } from './arquivo.js'; import { D, extra } from './data.js'; import { I, t } from './i18n.js'; import { acoes, app, cabecalho, ctx, el, lista, mostra, paises } from './folha.js'; import { varre } from './trad.js';
import { $, $$, C, HEX, ago, esc, flag, gt, legivel, num, safe, tag, title } from './util.js';
const ABAS = ['guerras', 'doencas']; let aba = 'guerras', S = null, aberta = '';
const DIA = 86400, dt = d => new Date(d * 1000).toLocaleDateString(I.loc, { day: 'numeric', month: 'short', year: 'numeric' });
export async function pagina(x) {
  if (ABAS.includes(x)) aba = x; const me = { tipo: 'radar' };
  mostra(cabecalho(t('n.radar'), t('rd.d')) + `<div class="abas" role="tablist">${ABAS.map(k => `<button role="tab" data-act="rdaba" data-t="${k}" aria-selected="${aba === k}">${t('rd.' + k)}</button>`).join('')}</div><div class="pag corpo" id="corpo"><p class="txt">${t('buscando')}</p></div>`, me);
  try { S ||= (await extra('ceu')).surtos || []; } catch { S = []; } if (ctx === me) desenha();
}
const desenha = () => { const b = $('#corpo', el); if (!b) return; ({ guerras, doencas })[aba](b); varre(b); };
function guerras(b) {
  const T = D.world.tags || {}, g = T.guerra || { n: 0, c: {}, a: [] }, p = T.paz || { n: 0, c: {}, a: [] }, m = T.militar?.c || {}, r = D.world.ritmo?.guerra;
  const l = [...new Set([...Object.keys(g.c), ...Object.keys(p.c)])].filter(i => D.byId[i]).map(i => ({ i, g: (g.c[i] || 0), m: m[i] || 0, p: p.c[i] || 0 })).sort((a, z) => (z.g + z.p) - (a.g + a.p)).slice(0, 12), mx = Math.max(1, ...l.map(x => x.g + x.p));
  const pares = D.world.rel.filter(x => x.t.slice(0, 2).includes('guerra')).slice(0, 8); app.calor(Object.fromEntries(Object.entries(g.c)), 'g');
  b.innerHTML = `<div class="painel"><div><b>${num(g.n)}</b><span>${t('rd.p.guerra')}</span></div><div><b>${num(p.n)}</b><span>${t('rd.p.paz')}</span></div><div><b>${num(l.filter(x => x.p > x.g).length)}</b><span>${t('rd.p.vira')}</span></div></div>
  <section><h3>${t('rd.balanca')}</h3><p class="small">${t('rd.balanca.d')}</p><p class="legr"><span><i class="pinta" style="background:var(--g)"></i>${esc(tag('guerra'))}</span><span><i class="pinta" style="background:var(--c1)"></i>${esc(tag('paz'))}</span></p><ul class="balanca">${l.map(x => `<li><button data-act="pais" data-id="${x.i}"><strong>${flag(x.i)} ${esc(C(x.i).n)}</strong><span class="bal" style="width:${Math.max(8, Math.sqrt((x.g + x.p) / mx) * 100)}%"><i style="flex:${x.g};background:var(--g)"></i><i style="flex:${x.p};background:var(--c1)"></i></span><small>${num(x.g + x.p)}</small></button></li>`).join('')}</ul></section>
  ${pares.length ? `<section><h3>${t('rd.pares')}</h3><p class="small">${t('rd.pares.d')}</p><div class="paises pares">${pares.map(x => `<button data-act="vai" data-id="comparar" data-x="${x.a}-${x.b}">${flag(x.a)}${flag(x.b)}${esc(C(x.a).n)}, ${esc(C(x.b).n)}</button>`).join('')}</div></section>` : ''}
  ${r ? `<section><h3>${t('temas.ritmo')}</h3>${barras(r.map(y => Math.round(y * 96)), I.loc, t('temas.ritmo'))}</section>` : ''}
  <section><h3>${esc(tag('guerra'))}</h3>${lista(g.a.slice(0, 8))}</section><section><h3>${esc(tag('paz'))}</h3>${lista(p.a.slice(0, 6))}</section><p class="small" style="margin-top:22px">${t('rd.nota')}</p>`;
}
/** Junta os alertas da mesma doença: em que países, desde quando e há quanto tempo foi o último. */
function doencas(b) {
  const z = Date.now() / 1000, por = new Map(); for (const x of S) { const k = x.z || 'x' + x.i, o = por.get(k) || { k, l: [], c: new Set() }; o.l.push(x); x.c.forEach(c => o.c.add(c)); por.set(k, o); }
  const nome = o => o.k[0] === 'x' ? title(o.l[0]) : t('dz.' + o.k), l = [...por.values()].filter(o => z - o.l[0].d < 240 * DIA && (o.k[0] !== 'x' || legivel(o.l[0]))), mes = S.filter(x => z - x.d < 30 * DIA), a = (D.world.tags?.saude?.a || []).slice(0, 10), calor = {}; for (const x of S) if (z - x.d < 180 * DIA) for (const c of x.c) calor[c] = (calor[c] || 0) + 1; app.calor(calor, 'g');
  b.innerHTML = `${S.length ? `<div class="painel"><div><b>${num(mes.length)}</b><span>${t('rd.p.alertas')}</span></div><div><b>${num(new Set(mes.flatMap(x => x.c)).size)}</b><span>${t('rd.p.paises')}</span></div><div><b>${num(l.length)}</b><span>${t('rd.p.doencas')}</span></div></div>
  <section><h3>${t('rd.surtos')}</h3><p class="small">${t('rd.surtos.d')}</p><ul class="surtos">${l.map(o => `<li class="${z - o.l[0].d < 30 * DIA ? 'quente' : ''}"><button data-act="rdab" data-k="${esc(o.k)}" aria-expanded="${aberta === o.k}"><strong>${esc(nome(o))}</strong><span class="mais" aria-hidden="true"></span><span class="small">${t('rd.ultimo', { t: ago(o.l[0].d) })}. ${o.l.length > 1 ? t('rd.desde', { n: o.l.length, d: dt(o.l.at(-1).d) }) : ''}</span></button>${o.c.size ? paises([...o.c]) : `<p class="small">${t('rd.varios')}</p>`}<div class="alertas" ${aberta === o.k ? '' : 'hidden'}><ol class="linhat">${o.l.slice(0, 14).map(x => `<li><time>${dt(x.d)}</time><span>${x.c.map(c => `${flag(c)} ${esc(C(c).n)}`).join(', ') || t('rd.varios')}</span><a class="lk" href="${safe(I.l === 'en' ? x.u : gt(x.u))}" target="_blank" rel="noopener">${t('rd.ler')}</a></li>`).join('')}</ol></div></li>`).join('')}</ul></section>` : `<p class="txt">${t('nat.erro')}</p>`}
  <section><h3>${esc(tag('saude'))}</h3>${lista(a)}</section><p class="small" style="margin-top:22px">${t('rd.fonte')}</p>`;
}
Object.assign(acoes, {
  rdaba: b => { aba = b.dataset.t; $$('[role=tab]', el).forEach(x => x.setAttribute('aria-selected', x.dataset.t === aba)); desenha(); app.rota('radar/' + aba); },
  rdab: b => { const li = b.closest('li'), d = $('.alertas', li); d.hidden = !d.hidden; b.setAttribute('aria-expanded', !d.hidden); aberta = d.hidden ? '' : b.dataset.k; },
});
