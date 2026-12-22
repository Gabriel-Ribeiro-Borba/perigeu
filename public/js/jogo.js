// Os dois jogos do dia: "Onde fica?" (achar no globo) e o quiz de sete perguntas.
import { D } from './data.js'; import { I, propria, t, tem } from './i18n.js'; import { M } from './meu.js'; import { W } from './live.js'; import { varre } from './trad.js'; import { GLOSSARY } from './glossary.js';
import { $, $$, C, esc, flag, fold, leio, num, the, title, tt } from './util.js';
const el = $('#palco'), N = 6; let ctx, l, i, pts, erros, espera, vivo = '';
export const init = c => { ctx = c; };
const mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]), nac = a => leio(a) === 2;
const manchetes = id => [...W.list, ...D.world.stories, ...D.world.live, ...Object.values(D.world.tags || {}).flatMap(x => x.a)].filter(a => a.c[0] === id), manchete = id => { const m = manchetes(id); return m.find(nac) || m.find(leio) || m[0]; };
const R = Math.PI / 180, km = (a, b) => 6371 * Math.acos(Math.min(1, Math.sin(a[1] * R) * Math.sin(b[1] * R) + Math.cos(a[1] * R) * Math.cos(b[1] * R) * Math.cos((a[0] - b[0]) * R)));
const rumo = (a, b) => { const y = Math.sin((b[0] - a[0]) * R) * Math.cos(b[1] * R), x = Math.cos(a[1] * R) * Math.sin(b[1] * R) - Math.sin(a[1] * R) * Math.cos(b[1] * R) * Math.cos((b[0] - a[0]) * R); return t('rumo').split('|')[Math.round(((Math.atan2(y, x) / R + 360) % 360) / 45) % 8]; };
const tela = (nome, corpo) => { el.className = 'jogo'; el.innerHTML = `<div class="cima"><b>${t('jogos.' + nome)}</b><span>${t('jogo.de', { i: i + 1, n: l.length })}</span><span>${t('jogo.pontos', { n: pts })}</span><button id="jx">${t('tv.sair')}</button></div>${corpo}`; $('#jx').onclick = () => ctx.vai('jogos'); varre(el); };

export function onde() {
  const st = D.world.stats, bons = D.geo.list.filter(c => c.area > 24000 && c.id !== 'AQ' && st[c.id]?.n >= 6 && manchete(c.id)), porte = c => Math.log(c.area) + Math.log(st[c.id].n) * 1.3, o = bons.sort((a, b) => porte(b) - porte(a)), n = Math.ceil(o.length / 3); l = [...mix(o.slice(0, n)).slice(0, 2), ...mix(o.slice(n, 2 * n)).slice(0, 3), ...mix(o.slice(2 * n)).slice(0, 1)]; if (l.length < N) l = mix(bons).slice(0, N);
  vivo = 'onde'; i = 0; pts = 0; el.hidden = false; ctx.nomes(false); rodada();
}
function rodada() { erros = 0; espera = false; const c = l[i]; tela('onde', `<h2>${flag(c.id)}${esc(t('jogo.ache', { x: c.n }))}</h2><p id="jd">${t('jogo.como')}</p><div class="ctl"><button class="bt" id="jh">${t('jogo.dica')}</button></div>`); $('#jh').onclick = () => { $('#jd').textContent = t('jogo.dica.t', { r: tem('reg.' + c.reg) ? t('reg.' + c.reg) : '', c: c.cap.split(' (')[0] }); $('#jh').remove(); erros = Math.max(erros, 1); }; ctx.pinta({}); ctx.solta(); }
export function clicou(id, ll) {
  if (vivo !== 'onde' || espera || !ll) return; const c = l[i]; if (id === c.id) { const g = [100, 60, 30][Math.min(2, erros)]; pts += g; return fim(t('jogo.isso', { n: g }), true); }
  erros++; ctx.pinta(id ? { [id]: ['#dc5268', .7] } : {}); const ai = id ? t('jogo.ai', { x: the(C(id)) }) : t('jogo.mar'); if (erros >= 3) return fim(t('jogo.era')); $('#jd').textContent = `${ai} ${t('jogo.dist', { d: num(Math.round(km(ll, c.ll) / 50) * 50), r: rumo(ll, c.ll) })} ${erros === 2 ? t('jogo.ultima') : ''}`;
}
function fim(msg, certo) { espera = true; const c = l[i], a = manchete(c.id); M.visita(c.id); ctx.mostra(c.id, certo); tela('onde', `<h2>${flag(c.id)}${esc(msg)}</h2>${a ? `<p>${t('jogo.porque')} <b ${tt(a)}>${esc(title(a))}</b></p>` : ''}<div class="ctl"><button class="bt cheio" id="jn">${t(i + 1 < l.length ? 'jogo.proximo' : 'jogo.resultado')}</button><button class="bt" id="ja">${esc(t('tv.abrir', { x: the(c) }))}</button></div>`); $('#ja').onclick = () => ctx.pais(c.id); $('#jn').onclick = () => { if (++i < l.length) rodada(); else final('onde', l.length * 100); }; $('#jn').focus({ preventScroll: true }); }
function final(j, tot) { espera = true; i = l.length - 1; const ant = M.rec(j), novo = pts > ant; if (novo) M.setRec(j, pts); tela(j, `<h2>${t('jogo.final', { n: pts, t: tot })}</h2><p>${novo ? t('jogo.recorde') : t('jogo.rec', { n: ant })}</p><div class="ctl"><button class="bt cheio" id="jr">${t('jogo.denovo')}</button><button class="bt" id="js">${t('compartilhar')}</button></div>`); $('#jr').onclick = j === 'onde' ? onde : quiz; $('#js').onclick = () => ctx.compartilha(t('jogo.share', { n: pts, t: tot, j: t('jogos.' + j) }), '#' + j); }

// ---------- quiz ----------
/** Tira da manchete o nome do país e da capital, para não entregar a resposta. */
const semNome = (s, c) => { const f = fold(s); return ![c.n, c.pt, c.en, c.es, c.cap, ...(c.dem || '').split(',')].filter(Boolean).some(x => f.includes(fold(x).slice(0, Math.max(4, fold(x).length - 2)))); };
function perguntas() {
  const st = D.world.stats, gr = D.geo.list.filter(c => c.pop?.[1] > 3e6 && c.gdp && c.id !== 'AQ'), nov = gr.filter(c => st[c.id]?.n > 20), outros = (c, n, de = gr) => mix(de.filter(x => x.id !== c.id && x.reg === c.reg)).concat(mix(de.filter(x => x.id !== c.id))).filter((x, k, a) => a.indexOf(x) === k).slice(0, n), pais = c => ({ h: flag(c.id) + esc(c.n), id: c.id }), q = [];
  const ms = mix(nov).map(c => [c, manchetes(c.id).sort((x, y) => leio(y) - leio(x)).find(a => leio(a) && a.c.length < 2 && semNome(title(a), c) && title(a).length > 45)]).filter(x => x[1]).slice(0, 2);
  for (const [c, a] of ms) q.push({ p: t('quiz.manchete'), x: `<p class="txt" style="font-size:1.125rem" ${tt(a)}>${esc(title(a))}</p>`, o: [c, ...outros(c, 3, nov)].map(pais), c: c.id });
  const g = mix(GLOSSARY.filter(z => !fold(t(`g.${z.id}.d`)).includes(fold(t('g.' + z.id)).slice(0, 6)))).slice(0, 4); if (g.length === 4 && propria('g.fmi')) q.push({ p: t('quiz.termo'), x: `<p class="txt" style="font-size:1.0625rem">${esc(t(`g.${g[0].id}.d`))}</p>`, o: g.map(z => ({ h: esc(t('g.' + z.id)), id: z.id })), c: g[0].id });
  { const b = mix(D.geo.blocs.filter(z => z.c.length > 5))[0], f = mix(gr.filter(c => !b.c.includes(c.id) && b.c.some(z => C(z).reg === c.reg)))[0]; if (f) q.push({ p: t('quiz.fora', { x: t('b.' + b.id) }), o: [...mix(b.c.filter(z => D.byId[z])).slice(0, 3).map(C), f].map(pais), c: f.id }); }
  const maior = (p, f) => { const a = mix(gr).slice(0, 12).sort((x, y) => f(y) - f(x)), s = a.filter((x, k) => !(k % 3)).slice(0, 4); q.push({ p: t(p), o: s.map(pais), c: s[0].id }); }; Math.random() < .5 ? maior('quiz.pib', c => c.gdp[1]) : maior('quiz.pop', c => c.pop[1]);
  { const c = mix(gr)[0]; q.push({ p: t('quiz.bandeira'), x: `<p class="bandeirona">${flag(c.id)}</p>`, o: [c, ...outros(c, 3)].map(z => ({ h: esc(z.n), id: z.id })), c: c.id }); } { const c = mix(gr.filter(z => z.cap && !fold(z.cap).includes(fold(z.n).slice(0, 5))))[0]; q.push({ p: t('quiz.capital', { x: c.cap.split(' (')[0] }), o: [c, ...outros(c, 3)].map(pais), c: c.id }); }
  while (q.length < 7) { const c = mix(gr)[0]; q.push({ p: t('quiz.bandeira'), x: `<p class="bandeirona">${flag(c.id)}</p>`, o: [c, ...outros(c, 3)].map(z => ({ h: esc(z.n), id: z.id })), c: c.id }); } return q.slice(0, 7);
}
export function quiz() { vivo = 'quiz'; l = perguntas(); i = 0; pts = 0; el.hidden = false; pergunta(); }
function pergunta() {
  const q = l[i], o = mix(q.o); tela('quiz', `<h2 style="font-size:1.375rem">${esc(q.p)}</h2>${q.x || ''}<div class="opc">${o.map(x => `<button data-r="${esc(x.id)}">${x.h}</button>`).join('')}</div><p id="jd" style="margin-top:12px"></p><div class="ctl"></div>`);
  $$('.opc button', el).forEach(b => b.onclick = () => { const certo = b.dataset.r === q.c; if (certo) pts += 100; $$('.opc button', el).forEach(z => { z.disabled = true; if (z.dataset.r === q.c) z.classList.add('sim'); }); if (!certo) b.classList.add('nao'); $('#jd').textContent = certo ? t('quiz.boa') : t('quiz.certa', { x: $(`.opc [data-r="${CSS.escape(q.c)}"]`, el).textContent }); if (D.byId[q.c]) ctx.olha(q.c); $('.ctl', el).innerHTML = `<button class="bt cheio" id="jn">${t(i + 1 < l.length ? 'jogo.proximo' : 'jogo.resultado')}</button>`; $('#jn').onclick = () => { if (++i < l.length) pergunta(); else final('quiz', l.length * 100); }; $('#jn').focus({ preventScroll: true }); }); el.focus({ preventScroll: true });
}
export function desliga() { if (!vivo) return; if (vivo === 'onde') ctx.nomes(true); vivo = ''; el.hidden = true; }
