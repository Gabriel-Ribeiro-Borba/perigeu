// Dados do mundo: 28 indicadores do Banco Mundial e três medidas do noticiário, no globo, no mapa e em ranking; cruzamento de dois deles; tabela para baixar.
import { D, extra } from './data.js'; import { I, t } from './i18n.js'; import { IND } from './indicadores.js'; import { graf, liga, esquece } from './graf.js'; import { mundo } from './mapa.js'; import { tabela } from './tabela.js'; import { spearman } from './core/planilha.js';
import { acoes, aoFechar, app, cabecalho, ctx, el, mostra } from './folha.js'; import { $, $$, C, HEX, esc, flag, num } from './util.js';
const REG = ['Américas', 'Europa', 'África', 'Ásia', 'Oceania'], VIVO = { nn: ['agora', '', 'x', 0], nr: ['agora', '', '×', 1], no: ['agora', '', '', 1] }, TODOS = { ...VIVO, ...IND }, GR = ['agora', 'povo', 'eco', 'soc', 'amb'], LOG = new Set(['pop', 'dens', 'pib', 'pc', 'ppp', 'nn', 'homic', 'co2', 'medicos', 'infantil']);
let V = null, em = ''; const F = { k: 'vida', x: 'pc', y: 'vida', aba: 'rank', reg: '', sobe: false, max: 20, pais: '' };
export const carrega = async () => { if (!V) { const j = await extra('indicadores'); V = j.v; em = j.em; } return V; };
const ano = () => new Date().getFullYear();
/** Os valores de um indicador, por país: [valor, ano]. Os do noticiário saem da edição do momento. */
const mapa = k => VIVO[k] ? Object.fromEntries(Object.entries(D.world.stats).filter(([i, s]) => D.byId[i] && s.n >= (k === 'nn' ? 1 : 20)).map(([i, s]) => [i, [k === 'nn' ? s.n : k === 'nr' ? s.r : s.o, 0]]).filter(x => typeof x[1][0] === 'number')) : V?.[k] || {};
const compacto = v => v.toLocaleString(I.loc, { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 1 });
export const val = (k, v) => { const [, , u, d] = TODOS[k], n = num(v, d).replace('-', '−'); return u === '$' ? 'US$ ' + (Math.abs(v) >= 1e6 ? compacto(v) : n) : u === '%' ? n + '%' : u === 'x' ? n : u === '×' ? n + '×' : k === 'pop' && v >= 1e6 ? compacto(v) : u ? `${n} ${t('in.u.' + u)}` : n; };
/** Posição de um país, do maior para o menor. */
export const posto = (k, id) => { const m = mapa(k), v = m[id]?.[0]; if (v == null) return null; const l = Object.values(m); return [1 + l.filter(x => x[0] > v).length, l.length]; };
const nome = k => t('in.' + k), escolhe = (id, k, rot) => `<label class="esc"><span>${rot}</span><select id="${id}" class="cp">${GR.map(g => `<optgroup label="${t('in.g.' + g)}">${Object.keys(TODOS).filter(x => TODOS[x][0] === g).map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${nome(x)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
const ordena = k => Object.entries(mapa(k)).filter(([i]) => D.byId[i] && (!F.reg || C(i).reg === F.reg)).sort((a, b) => F.sobe ? a[1][0] - b[1][0] : b[1][0] - a[1][0]);
export function pagina(x) {
  const [a, b, c] = (x || '').split('|'); if (a === 'cruzar') { F.aba = 'cruzar'; if (TODOS[b]) F.x = b; if (TODOS[c]) F.y = c; } else { F.aba = 'rank'; if (TODOS[a]) { F.k = a; F.pais = ''; } if (D.byId[b]) F.pais = b; } F.max = 20; const me = { tipo: 'dados' };
  mostra(cabecalho(t('n.dados'), t('da.d')) + `<div class="abas" role="tablist">${['rank', 'cruzar'].map(k => `<button role="tab" data-act="daaba" data-t="${k}" aria-selected="${F.aba === k}">${t('da.' + k)}</button>`).join('')}</div><div class="pag" id="corpo"><p class="txt">${t('buscando')}</p></div>`, me);
  return carrega().then(() => { if (ctx === me) desenha(); }, () => { if (ctx === me) $('#corpo', el).innerHTML = `<p class="txt">${t('erro.pais')}</p>`; });
}
function desenha() { esquece(); const b = $('#corpo', el); F.aba === 'rank' ? rank(b) : cruzar(b); }
const endereco = () => app.rota('dados/' + encodeURIComponent(F.aba === 'rank' ? F.k + (F.pais ? '|' + F.pais : '') : `cruzar|${F.x}|${F.y}`));
function rank(b) {
  b.innerHTML = `${escolhe('dak', F.k, t('da.escolha'))}<p class="txt" id="dae"></p><div id="dap"></div><div id="dam"></div><div class="filtro rolavel" role="group" aria-label="${t('pq.continentes')}">${['', ...REG].map(r => `<button data-act="dareg" data-r="${r}" aria-pressed="${F.reg === r}">${r ? t('reg.' + r) : t('pq.mundo')}</button>`).join('')}</div><div id="dar"></div>`;
  $('#dak', b).onchange = e => { F.k = e.target.value; F.max = 20; tudo(); }; tudo();
}
function tudo() {
  const k = F.k, l = Object.entries(mapa(k)).filter(([i]) => D.byId[i]).sort((p, q) => p[1][0] - q[1][0]), md = l[l.length >> 1]; endereco(); $('#dae', el).innerHTML = `${t('in.' + k + '.d')}${md ? ` ${t('da.meio', { x: `<b>${val(k, md[1][0])}</b>` })}` : ''}`;
  const pos = Object.fromEntries(l.map(([i], n) => [i, l.length > 1 ? n / (l.length - 1) : 1])); app.pintar(Object.fromEntries(l.map(([i]) => [i, [HEX.p, .08 + .84 * pos[i]]])));
  mundo(i => i in pos ? { cor: `color-mix(in srgb,var(--p) ${Math.round(12 + 88 * pos[i])}%,var(--papel))`, dica: `<b>${esc(C(i).n)}</b><br>${val(k, mapa(k)[i][0])}` } : null, 'dapais', esc(nome(k))).then(s => { const m = $('#dam', el); if (m && F.k === k) m.innerHTML = s; }).catch(() => {});
  lista(); pais();
}
function lista() {
  const k = F.k, l = ordena(k), mx = Math.max(...l.map(x => Math.abs(x[1][0])), 1e-9), rg = LOG.has(k) ? v => Math.sqrt(Math.abs(v) / mx) : v => Math.abs(v) / mx;
  $('#dar', el).innerHTML = `<div class="ac" style="margin:6px 0 8px"><button data-act="daord">${t(F.sobe ? 'da.maiores' : 'da.menores')}</button><button data-act="dacsv">${t('da.baixa')}</button><button data-act="dacsvt">${t('da.baixatudo')}</button></div><ol class="dalista">${l.slice(0, F.max).map(([i, [v, a]], n) => `<li><button data-act="dapais" data-id="${i}" aria-pressed="${F.pais === i}"><b>${n + 1}</b>${flag(i)}<strong>${esc(C(i).n)}</strong><span class="tr"><i class="fp" style="width:${Math.max(1, rg(v) * 100)}%"></i></span><span class="dv">${val(k, v)}${a && a < ano() - 2 ? `<small>${a}</small>` : ''}</span></button></li>`).join('')}</ol>${l.length > F.max ? `<button class="bt" data-act="damais">${t('da.vertodos', { n: num(l.length) })}</button>` : ''}<p class="small" style="margin-top:16px">${VIVO[k] ? t('da.fontev') : t('da.fonte', { c: IND[k][1], d: new Date(em).toLocaleDateString(I.loc, { timeZone: 'UTC' }) })}</p>`;
}
const hist = new Map();
async function pais() {
  const b = $('#dap', el), i = F.pais, k = F.k, y = i && mapa(k)[i]; if (!b) return; if (!i) { b.innerHTML = ''; return; } const p = posto(k, i);
  b.innerHTML = `<section class="dapa"><button class="lk" data-act="dafecha">${t('fechar')}</button><h3>${flag(i)} ${esc(C(i).n)}</h3>${y ? `<p class="cifra"><b>${val(k, y[0])}</b> <span class="small">${y[1] ? y[1] + ', ' : ''}${t('da.posto', { n: num(p[0]), t: num(p[1]) })}</span></p>` : `<p class="txt">${t('da.sem')}</p>`}<div id="dag"></div><div class="ac"><button data-act="pais" data-id="${i}">${t('da.abrir', { x: esc(C(i).n) })}</button></div></section>`;
  if (!IND[k] || !y) return; const ch = i + k; if (!hist.has(ch)) hist.set(ch, fetch(`https://api.worldbank.org/v2/country/${i}/indicator/${IND[k][1]}?format=json&per_page=100`, { signal: AbortSignal.timeout(15000) }).then(r => r.json()).then(j => (j[1] || []).filter(q => q.value !== null).map(q => [Date.UTC(+q.date, 6, 1) / 864e5, q.value]).reverse()).catch(() => { hist.delete(ch); return []; }));
  const s = await hist.get(ch), g = $('#dag', el); if (!g || F.pais !== i || F.k !== k || s.length < 4) return; const u = IND[k][2]; g.innerHTML = graf(s, { antes: u === '$' ? 'US$ ' : '', depois: u === '%' ? '%' : '', neutro: 1, pp: u === '%' ? t('da.pp') : '', tudo: t('da.tudo'), per: 3652, nome: esc(`${nome(k)}, ${C(i).n}`), anual: 1 }); liga(g);
}
// ---------- cruzar dois indicadores ----------
/** Correlação de postos (Spearman): de −1 a 1, sem depender de escala. */
function cruzar(b) {
  b.innerHTML = `<p class="txt">${t('da.cruzar.d')}</p><div class="onde2">${escolhe('dax', F.x, t('da.eixox'))}${escolhe('day', F.y, t('da.eixoy'))}</div><p class="txt" id="dac"></p><div id="das"></div><div class="ac"><button data-act="dacsvx">${t('da.baixa')}</button></div><p class="small">${t('in.fonte')}</p>`;
  for (const [id, k] of [['dax', 'x'], ['day', 'y']]) $('#' + id, b).onchange = e => { F[k] = e.target.value; F.max = 20; pontos(); }; pontos();
}
const pares = () => { const X = mapa(F.x), Y = mapa(F.y); return Object.keys(X).filter(i => Y[i] && D.byId[i] && (!LOG.has(F.x) || X[i][0] > 0) && (!LOG.has(F.y) || Y[i][0] > 0)).map(i => [X[i][0], Y[i][0], i]); };
function pontos() {
  const l = pares(), s = $('#das', el); if (!s) return; endereco(); if (l.length < 5 || F.x === F.y) { $('#dac', el).textContent = t('da.poucos'); s.innerHTML = ''; return; } const r = spearman(l), f = Math.abs(r); $('#dac', el).innerHTML = `${t(f < .25 ? 'da.r0' : r > 0 ? 'da.rmais' : 'da.rmenos', { x: `<b>${nome(F.x)}</b>`, y: `<b>${nome(F.y)}</b>` })} <span class="small">${t('da.rn', { r: num(r, 2).replace('-', '−'), n: l.length })}</span>`;
  const W = Math.max(300, Math.round(s.clientWidth)), H = Math.round(Math.min(W * .82, 520)), E = [52, 14, 14, 42], eixo = (k, i, a, z) => { const g = LOG.has(k) ? Math.log10 : v => v, v = l.map(p => g(p[i])), m = Math.min(...v), M = Math.max(...v), d = (M - m || 1) * .04, p = x => a + (g(x) - m + d) / (M - m + 2 * d || 1) * (z - a), tk = []; if (LOG.has(k)) { for (let e = Math.ceil(m); e <= M; e++) tk.push(10 ** e); if (tk.length < 2) tk.push(10 ** m, 10 ** M); } else { const st = (M - m) / 4 || 1, e = 10 ** Math.floor(Math.log10(st)), q = [1, 2, 5, 10].find(c => c * e >= st) * e; for (let x = Math.ceil(m / q) * q; x <= M; x += q) tk.push(+x.toFixed(6)); } return [p, tk]; }, [px, tx] = eixo(F.x, 0, E[0], W - E[1]), [py, ty] = eixo(F.y, 1, H - E[3], E[2]), cu = v => Math.abs(v) >= 1e4 ? compacto(v) : num(v, 1);
  const pop = V.pop || {}, seg = l.slice().sort((a, b) => (pop[b[2]]?.[0] || 0) - (pop[a[2]]?.[0] || 0)), cx = [], rot = []; for (const p of [...seg.filter(q => q[2] === 'BR'), ...seg.slice(0, 40)]) { const n = C(p[2]).n; if (n.length > 16) continue; const x = px(p[0]), y = py(p[1]), w = n.length * 6.6, a = x + w + 10 > W ? x - w - 8 : x + 8, q = [a, y - 8, a + w, y + 8]; if (cx.some(c => q[0] < c[2] && q[2] > c[0] && q[1] < c[3] && q[3] > c[1])) continue; cx.push(q); rot.push(`<text x="${a.toFixed(0)}" y="${(y + 4).toFixed(0)}">${esc(n)}</text>`); if (rot.length > (W < 480 ? 9 : 16)) break; }
  s.innerHTML = `<p class="small">↑ ${nome(F.y)}</p><svg class="disp" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="${esc(nome(F.x) + ' × ' + nome(F.y))}">${ty.map(v => `<path d="M${E[0]} ${py(v).toFixed(1)}H${W - E[1]}"/><text class="ex" x="${E[0] - 6}" y="${(py(v) + 4).toFixed(1)}" text-anchor="end">${cu(v)}</text>`).join('')}${tx.map(v => `<path d="M${px(v).toFixed(1)} ${E[2]}V${H - E[3]}"/><text class="ex" x="${px(v).toFixed(1)}" y="${H - E[3] + 18}" text-anchor="middle">${cu(v)}</text>`).join('')}${l.map(([x, y, i]) => `<circle cx="${px(x).toFixed(1)}" cy="${py(y).toFixed(1)}" r="${M_seg(i) ? 6.5 : 4.5}" class="${M_seg(i) ? 'sg' : ''}" data-act="pais" data-id="${i}" data-tip="<b>${esc(C(i).n)}</b><br>${esc(nome(F.x))}: ${val(F.x, x)}<br>${esc(nome(F.y))}: ${val(F.y, y)}"/>`).join('')}${rot.join('')}</svg><p class="small" style="text-align:end">${nome(F.x)} →</p>`;
  app.pintar(Object.fromEntries(l.map(p => [p[2], [HEX.p, .5]])));
}
const M_seg = i => i === 'BR' && I.l === 'pt';
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ctx?.tipo === 'dados' && F.aba === 'cruzar' && V) pontos(); }, 200); });
/** A tabela completa de um país, usada na página dele. */
export async function doPais(id, b) { await carrega(); if (!b?.isConnected) return; b.innerHTML = `<h3>${t('da.numeros')}</h3>${GR.slice(1).map(g => { const l = Object.keys(IND).filter(k => IND[k][0] === g && V[k]?.[id]); return l.length ? `<h4>${t('in.g.' + g)}</h4><ul class="daind">${l.map(k => { const [v, a] = V[k][id], p = posto(k, id); return `<li><button data-act="vai" data-id="dados" data-x="${k}|${id}"><strong>${nome(k)}</strong><span class="dv">${val(k, v)}</span><small>${a}, ${t('da.posto', { n: num(p[0]), t: num(p[1]) })}</small></button></li>`; }).join('')}</ul>` : ''; }).join('')}<p class="small" style="margin-top:12px">${t('in.fonte')}</p>`; b.hidden = false; }
/** Linhas a mais para a página que compara dois países. */
export async function linhas(a, b) { await carrega(); return Object.keys(IND).filter(k => !['pop', 'pib', 'pc', 'infl'].includes(k) && V[k]?.[a] && V[k]?.[b]).map(k => `<tr><th scope="row"><button data-act="vai" data-id="dados" data-x="${k}">${nome(k)}</button></th><td>${val(k, V[k][a][0])}</td><td>${val(k, V[k][b][0])}</td></tr>`).join(''); }
aoFechar.push(esquece);
Object.assign(acoes, {
  daaba: b => { F.aba = b.dataset.t; $$('.abas [role=tab]', el).forEach(x => x.setAttribute('aria-selected', x === b)); desenha(); }, dareg: b => { F.reg = b.dataset.r; F.max = 20; $$('[data-act=dareg]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); lista(); }, daord: () => { F.sobe = !F.sobe; lista(); }, damais: () => { F.max = 999; lista(); },
  dapais: b => { F.pais = b.dataset.id; endereco(); $$('[data-act=dapais][aria-pressed]', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.id === F.pais)); pais(); $('#dap', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); }, dafecha: () => { F.pais = ''; endereco(); $$('[data-act=dapais][aria-pressed=true]', el).forEach(x => x.setAttribute('aria-pressed', false)); pais(); },
  dacsv: () => tabela(F.k, [[t('ta.posto'), t('ta.pais'), nome(F.k), t('ta.ano')], ...ordena(F.k).map(([i, [v, a]], n) => [n + 1, C(i).n, v, a || ano()])]), dacsvx: () => tabela(`${F.x}-${F.y}`, [[t('ta.pais'), nome(F.x), nome(F.y)], ...pares().map(([x, y, i]) => [C(i).n, x, y])]),
  dacsvt: () => { const ks = Object.keys(TODOS), m = Object.fromEntries(ks.map(k => [k, mapa(k)])); tabela('dados-do-mundo', [[t('ta.pais'), 'ISO', ...ks.map(nome)], ...D.geo.list.filter(c => ks.some(k => m[k][c.id])).map(c => [c.n, c.id, ...ks.map(k => m[k][c.id]?.[0])])]); },
});
