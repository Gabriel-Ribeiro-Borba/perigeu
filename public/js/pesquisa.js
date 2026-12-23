// Página Pesquisa: qualquer palavra ou frase nas notícias dos últimos 60 dias.
import { barras, conta, entende, procura } from './arquivo.js';
import { D } from './data.js';
import { I, t } from './i18n.js';
import { ED, TAGS } from './topics.js';
import { M } from './meu.js';
import { W } from './live.js';
import { T, varre } from './trad.js';
import { acoes, app, cabecalho, ctx, el, mostra, noticia, paises } from './folha.js';
import { $, $$, C, esc, leio, num, tag, topic } from './util.js';
let alts = []; const F = { q: '', lugar: '', tema: '', dias: 60, k: '', so: false, ord: 'd', max: 25 }; let R = [], vez = 0;
export const sugestoes = () => { const o = []; for (const n of (D.world.nomes || []).slice(0, 6)) o.push(n[0]); for (const [g] of Object.entries(D.world.ritmo || {}).map(([g, v]) => [g, (v.at(-1) + v.at(-2)) / 2 / ((v.slice(0, 10).reduce((a, b) => a + b, 0) / 10) || 1)]).sort((a, b) => b[1] - a[1]).slice(0, 5)) o.push(tag(g)); return o; };
const passa = () => { const c = Date.now() / 1000 - F.dias * 86400; let l = R.filter(a => a.d > c && (!F.k || a.k === F.k) && (!F.so || a.l === I.l)); return F.ord === 'd' ? l.sort((a, b) => b.d - a.d) : l.sort((a, b) => (leio(b) * 3 + Math.log2(1 + b.n) * 2 + b.d / 432000) - (leio(a) * 3 + Math.log2(1 + a.n) * 2 + a.d / 432000)); };
const googleN = q => `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=${I.loc}`;
function resultado(lidos, tot) {
  const l = passa(), c = conta(l, F.dias === 1 ? 7 : F.dias), box = $('#pr', el); if (!box) return; const fim = lidos >= tot;
  $('#pn', el).innerHTML = fim ? t('pq.n', { n: `<b>${num(l.length)}</b>`, d: F.dias }) : t('pq.lendo', { n: num(l.length), i: lidos, t: tot }); if (alts.length) $('#pn', el).innerHTML += `<br>${t('pq.alts', { x: esc(alts.slice(0, 7).join(', ')) })}`;
  box.innerHTML = l.length ? `<div class="pqg">${barras(c.por, I.loc, t('pq.grafico'))}</div><div class="pqr"><div><h4>${t('pq.paises')}</h4>${paises(c.c.slice(0, 7).map(x => x[0]))}</div><div><h4>${t('pq.assuntos')}</h4><p class="paises">${c.g.slice(0, 5).map(([g, n]) => `<button data-act="vai" data-id="temas" data-x="${g}">${esc(tag(g))} <span class="small">${num(n)}</span></button>`).join('')}</p></div></div><div class="lista" style="margin-top:22px">${l.slice(0, F.max).map(a => noticia(a, {})).join('')}</div>${l.length > F.max ? `<button class="bt" data-act="pqm">${t('mais', { n: Math.min(25, l.length - F.max) })}</button>` : ''}` : fim ? `<p class="txt">${t('pq.nada')}</p>` : ''; varre(box);
}
/** Filtro de lugar (país, continente) e assunto; sem palavra, vale só o filtro. */
const REG = ['Américas', 'Europa', 'África', 'Ásia', 'Oceania'], dentroDe = c => !F.lugar || (F.lugar.length === 2 ? c === F.lugar : D.byId[c]?.reg === F.lugar);
function pedido() { const p = entende(F.q); if (F.lugar || F.tema) { p.filtro = r => { if (F.tema && r[5] !== F.tema && !(TEMA && TEMA.re.test(r[0]))) return false; if (!F.lugar) return true; for (let i = 0; i < Math.min(6, r[3].length); i += 2) if (dentroDe(r[3].slice(i, i + 2))) return true; return false; }; if (p.vazio) { p.todos = true; p.vazio = false; } } return p; }
let TEMA = null;
async function busca() {
  const me = ++vez; F.max = 25; R = []; alts = []; TEMA = F.tema ? (await import('./core/themes.js')).TAGS[F.tema] : null; if (me !== vez) return; const p = pedido(), box = $('#pr', el); $('#pacoes', el).hidden = p.vazio; if (p.vazio) { $('#pn', el).textContent = ''; box.innerHTML = vazio(); return; }
  const s = $('#pseg', el), on = M.temas.includes(F.q.trim()); s.hidden = !F.q.trim(); s.setAttribute('aria-pressed', on); s.textContent = t(on ? 'pq.seguindo' : 'pq.seguir'); $('#pg', el).href = googleN(F.q); box.innerHTML = ''; app.rota('pesquisa/' + encodeURIComponent(F.q.trim() + (F.lugar || F.tema ? `|${F.lugar}|${F.tema}` : ''))); M.fez('pesquisa'); let ult = 0;
  try { await procura(p, { dias: Math.max(7, F.dias), passo: (l, i, n) => { if (me !== vez || !$('#pr', el)) return false; R = l.slice(); alts = p.alts || []; if (Date.now() - ult > 350 || i >= n) { ult = Date.now(); resultado(i, n); } } }); if (me === vez && $('#pr', el)) globo(); } catch { if (me === vez) $('#pn', el).textContent = t('erro.pais'); }
}
const globo = () => { const c = {}; for (const a of passa()) a.c.slice(0, 2).forEach(x => D.byId[x] && (c[x] = (c[x] || 0) + 1)); app.calor(c, 'p'); };
const vazio = () => `<section><h4>${t('pq.alta')}</h4><div class="paises">${sugestoes().map(s => `<button data-act="pqs" data-x="${esc(s)}">${esc(s)}</button>`).join('')}</div></section>${M.temas.length ? `<section><h4>${t('pq.seus')}</h4><div class="paises">${M.temas.map(s => `<button data-act="pqs" data-x="${esc(s)}">${esc(s)}</button>`).join('')}</div></section>` : ''}<p class="small" style="margin-top:20px">${t('pq.dica')}</p>`;
export function pagina(x) {
  [F.q, F.lugar = '', F.tema = ''] = (x || '').split('|'); if (F.lugar && !D.byId[F.lugar] && !REG.includes(F.lugar)) F.lugar = ''; if (!TAGS[F.tema]) F.tema = ''; const chk = (k, v, r) => `<button data-act="pqf" data-k="${k}" data-v="${v}" aria-pressed="${String(F[k]) === String(v)}">${r}</button>`;
  mostra(cabecalho(t('n.pesquisa'), t('pq.d')) + `<div class="pag corpo"><form class="buscao" id="pf" role="search"><label class="oculto" for="pq">${t('n.pesquisa')}</label><input id="pq" type="search" value="${esc(F.q)}" placeholder="${t('pq.ex')}" autocomplete="off" enterkeyhint="search"><button class="bt cheio">${t('pq.buscar')}</button></form>
  <div class="onde2"><label><span>${t('pq.lugar')}</span><select id="plu" class="cp"><option value="">${t('pq.mundo')}</option><optgroup label="${t('pq.continentes')}">${REG.map(r => `<option value="${r}" ${F.lugar === r ? 'selected' : ''}>${t('reg.' + r)}</option>`).join('')}</optgroup><optgroup label="${t('mi.paises')}">${[...D.geo.list].sort((a, b) => a.n.localeCompare(b.n, I.loc)).map(c => `<option value="${c.id}" ${F.lugar === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</optgroup></select></label><label><span>${t('pq.tema')}</span><select id="pte" class="cp"><option value="">${t('pq.qualquer')}</option>${ED.map(k => `<optgroup label="${topic(k)}">${Object.keys(TAGS).filter(g => TAGS[g] === k).map(g => [tag(g), g]).sort((a, b) => a[0].localeCompare(b[0], I.loc)).map(([n, g]) => `<option value="${g}" ${F.tema === g ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
  <div class="filtro rolavel" role="group" aria-label="${t('pq.periodo')}">${[1, 7, 30, 60].map(d => chk('dias', d, t('pq.dias.' + d))).join('')}</div><div class="filtro rolavel" role="group" aria-label="${t('n.temas')}">${chk('k', '', t('k.todas'))}${ED.map(k => `<button class="${k}" data-act="pqf" data-k="k" data-v="${k}" aria-pressed="${F.k === k}">${topic(k)}</button>`).join('')}</div>
  <div class="ac" id="pacoes" hidden><button data-act="pqf" data-k="ord" data-v="x">${t(F.ord === 'd' ? 'ordem.rel' : 'ordem.new')}</button><button data-act="pqf" data-k="so" data-v="x">${t(F.so ? 'todos.idiomas' : 'so.idioma')}</button><button id="pseg" data-act="pqseg" aria-pressed="false"></button><button data-act="pqent">${t('pq.entenda')}</button><a id="pg" target="_blank" rel="noopener">${t('pq.google')}</a></div><p id="pn" class="small" role="status" style="margin:12px 0"></p><div id="pr"></div></div>`, { tipo: 'pesquisa' });
  $('#plu', el).onchange = e => { F.lugar = e.target.value; F.q = $('#pq', el).value; busca(); }; $('#pte', el).onchange = e => { F.tema = e.target.value; F.q = $('#pq', el).value; busca(); };
  $('#pf', el).onsubmit = e => { e.preventDefault(); F.q = $('#pq', el).value; busca(); $('#pq', el).blur(); }; busca(); if (!x && innerWidth > 820) $('#pq', el).focus();
}
Object.assign(acoes, {
  pqm: () => { F.max += 25; resultado(1, 1); }, pqs: b => { F.q = b.dataset.x; $('#pq', el).value = F.q; busca(); }, pqent: () => app.vai('entenda', F.q),
  pqf: b => { const { k, v } = b.dataset; if (k === 'ord') { F.ord = F.ord === 'd' ? 'r' : 'd'; b.textContent = t(F.ord === 'd' ? 'ordem.rel' : 'ordem.new'); } else if (k === 'so') { F.so = !F.so; b.textContent = t(F.so ? 'todos.idiomas' : 'so.idioma'); } else { F[k] = k === 'dias' ? +v : v; $$(`[data-act=pqf][data-k=${k}]`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); } F.max = 25; if (R.length) { resultado(1, 1); globo(); } else busca(); },
  pqseg: b => { const on = M.segueTema(F.q.trim()); b.setAttribute('aria-pressed', on); b.textContent = t(on ? 'pq.seguindo' : 'pq.seguir'); },
});
