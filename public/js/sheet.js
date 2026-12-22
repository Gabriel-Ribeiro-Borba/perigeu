import { D, now, country } from './data.js';
import { ask } from './ai.js';
import { TAGS, TOPICS } from './topics.js';
import { GLOSSARY, termsIn } from './glossary.js';
import { M } from './meu.js';
import { W, wireFor } from './live.js';
import { varre } from './trad.js';
import { $, C, ago, big, esc, flag, fold, icon, inn, join, lang, lead, num, of, plural, safe, tag, the, topic, tt, usd, when } from './util.js';

const el = $('#sheet'); let ctx = null, app = null; const tr = new Map(), aiNow = new Map(), aiX = new Map(), reg = new Map();
export const init = a => { app = a; };
export const current = () => ctx;
const band = (title, sub, { k = '', row = '' } = {}) => `<div class="band ${k}"><div class="row">${row}</div><button class="close" data-act="close" aria-label="Fechar painel">${icon('x')}</button><h2 tabindex="-1">${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div>`;
function show(html, c) { ctx = c; el.hidden = false; el.innerHTML = html; el.scrollTop = 0; el.classList.remove('tall'); fit(); document.body.classList.add('open'); $('h2', el)?.focus({ preventScroll: true }); varre(el); }
export function close() { ctx = null; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('open'); }
/** O nome do país ocupa a largura toda: a letra estica ou condensa conforme o tamanho da palavra. */
function fit() { const h = $('.band h2', el); if (!h) return; h.classList.remove('wrap'); h.style.fontSize = ''; const base = parseFloat(getComputedStyle(h).fontSize), W = h.clientWidth; let lo = 62, hi = 125; const wide = s => { h.style.fontStretch = s + '%'; return h.scrollWidth > W + 1; };
  if (!wide(125)) return; const best = () => { lo = 62; hi = 125; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; wide(m) ? hi = m : lo = m; } h.style.fontStretch = lo + '%'; };
  for (let s = base; s >= base * .66; s -= 4) { h.style.fontSize = s + 'px'; if (!wide(98)) return best(); } h.style.fontSize = base * .66 + 'px'; if (!wide(62)) return best();
  for (let s = base * .66; s >= 38; s -= 3) { h.style.fontSize = s + 'px'; if (!wide(66)) return; } h.classList.add('wrap'); h.style.fontSize = '42px'; h.style.fontStretch = '74%'; }
addEventListener('resize', fit); document.fonts?.ready.then(fit);

// ---------- blocos comuns ----------
const kTag = x => `<span class="k ${x.k}">${esc(tag(x.g[0]))}</span>`;
const pt = x => tr.get(x.i) || x.pt, title = x => pt(x) || x.t;
const orig = x => pt(x) ? `<p class="orig">Original em ${esc(lang(x.l))}: ${esc(x.t)}</p>` : '';
const flags = ids => `<div class="flags">${ids.map(i => `<button data-act="go" data-id="${i}">${flag(i)}${esc(C(i).n)}</button>`).join('')}</div>`;
const mini = x => { const m = x.m || (x.a || []).find(a => a.m)?.m; return D.auto && m ? `<img class="thumb" src="${safe(m)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''; };
const btns = x => `<span class="ib"><button data-act="salva" data-i="${x.i}" aria-pressed="${M.salvou(x.i)}" aria-label="Salvar para ler depois">${icon('marca')}</button><button data-act="passa" data-i="${x.i}" aria-label="Compartilhar">${icon('share')}</button></span>`;
const pic = x => D.auto && x.m ? `<img class="pic" src="${safe(x.m)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';
const gt = u => `https://translate.google.com/translate?sl=auto&tl=pt&u=${encodeURIComponent(u)}`;
function why(x, story) {
  const T = TAGS[x.g[0]], terms = termsIn([x.t, title(x), ...(x.a || []).map(a => a.t)].join(' ')), src = (x.a || []).slice(story ? 0 : 1), ai = aiX.get(x.i);
  return `<div class="why">${ai ? aiOut(ai) : `<p><b>O que é ${esc(T.n)}.</b> ${esc(T.o)}</p><p><b>Por que importa.</b> ${esc(T.q)}</p>`}
  ${terms.map(t => `<p><b>${esc(t.t)}.</b> ${esc(t.d)}</p>`).join('')}
  ${x.c.length > 1 ? `<div><p class="small" style="margin-bottom:7px">Países ligados a esta notícia</p>${flags(x.c)}</div>` : ''}
  ${src.length ? `<div><p class="small" style="margin-bottom:7px">${story ? 'Leia nos portais' : 'O mesmo fato em outros portais'}</p><ul>${src.map(a => `<li><a href="${safe(a.u)}" target="_blank" rel="noopener">${esc(a.s)}</a>${a.l && a.l !== 'pt' ? ` <span class="small">em ${esc(lang(a.l))}, <a href="${esc(gt(a.u))}" target="_blank" rel="noopener">abrir traduzido</a></span>` : ''}${a.t ? `<br><span class="small">${esc(title(a))}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
  ${D.ai && !ai ? `<div><button class="btn" data-act="explain" data-i="${x.i}">${icon('spark')}Explicar com o Claude</button></div>` : ''}</div>`;
}
const aiOut = a => a.error ? `<p>${esc(a.error)}</p>` : [['O que aconteceu', a.o_que], ['Contexto', a.contexto], ['Por que importa', a.por_que], ['Fique de olho', a.olho]].filter(x => x[1]).map(([h, t]) => `<p><b>${h}.</b> ${esc(t)}</p>`).join('');
function news(x, { story, first, open, where } = {}) {
  reg.set(x.i, { x, story }); const n = story ? x.n : (x.n || 1);
  return `<article class="${first ? 'lead1' : ''}" data-art="${x.i}"><div class="meta">${kTag(x)}<time data-ago="${story ? x.d1 : x.d}" title="${esc(when(story ? x.d1 : x.d))}">${ago(story ? x.d1 : x.d)}</time>${n > 1 ? `<span>em ${n} portais${story && x.nl > 1 ? `, ${x.nl} idiomas` : ''}</span>` : ''}${!story ? `<span>${esc(x.s)}</span>` : ''}${x.l !== 'pt' && !pt(x) ? `<span>em ${esc(lang(x.l))}</span>` : ''}</div>
  ${first ? pic(story ? (x.a.find(a => a.m) || {}) : x) : mini(x)}<a class="hl" ${pt(x) ? '' : tt(x)} href="${safe(story ? x.a[0].u : x.u)}" target="_blank" rel="noopener">${esc(title(x))}</a>${orig(x)}
  ${where ? `<div style="margin:-2px 0 10px">${flags(x.c.slice(0, 4))}</div>` : ''}
  <div class="acts"><button class="lnk" data-act="why" data-i="${x.i}" aria-expanded="${!!open}">${icon('book')}Entender</button><a class="lnk" href="${safe(story ? x.a[0].u : x.u)}" target="_blank" rel="noopener">${icon('out')}Ler em ${esc(story ? x.a[0].s : x.s)}</a>${btns(x)}</div>${open ? why(x, story) : ''}</article>`;
}
const share = (st, on) => { const t = st.g + st.p + st.e || 1; return `<div class="share"><div class="bar" aria-hidden="true">${['g', 'p', 'e'].filter(k => st[k]).map(k => `<i class="bg-${k}" style="flex:${st[k]}"></i>`).join('')}</div><div class="opts" role="group" aria-label="Filtrar por editoria">${['g', 'p', 'e'].map(k => `<button class="chip ${k}" data-act="k" data-k="${k}" aria-pressed="${on === k}"><em></em>${topic(k)} ${Math.round(st[k] / t * 100)}%</button>`).join('')}</div></div>`; };

// ---------- fio ao vivo dentro do painel ----------
const card = a => { reg.set(a.i, { x: a }); return `<li data-i="${esc(a.i)}"><a href="${safe(a.u)}" target="_blank" rel="noopener">${a.m ? `<img src="${safe(a.m)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="semfoto bg-${a.k}">${flag(a.c[0])}</span>`}<strong ${tt(a)}>${esc(a.t)}</strong></a><p class="small"><time data-ago="${a.d}">${ago(a.d)}</time>, ${esc(a.s)}</p>${btns(a)}</li>`; };
const faixa = (l, t) => `<section id="novas" ${l.length ? '' : 'hidden'}><h3><b class="ponto"></b>${t}</h3><ul class="faixa">${l.slice(0, 14).map(card).join('')}</ul></section>`;
/** Notícia nova enquanto o painel está aberto: entra na faixa sem mexer no resto da leitura. */
export function chegou(a) { if (!ctx) return; const u = $('#novas .faixa', el); if (!u || !(ctx.type === 'world' ? !ctx.k || ctx.k === a.k : ctx.type === 'country' && a.c.slice(0, 3).includes(ctx.id))) return; $('#novas', el).hidden = false; u.insertAdjacentHTML('afterbegin', card(a)); u.firstElementChild.classList.add('novo'); if (u.children.length > 20) u.lastElementChild.remove(); varre(u); }

// ---------- país ----------
function panorama(c, d) {
  const s = d.stat, seen = d.items.filter(x => now() - x.d < 86400).length; if (!s || Math.max(s.n, seen) < 3) return `<p class="pan">Quase nada foi publicado sobre ${esc(the(c))} nas últimas 24 horas. Veja as notícias dos últimos dias abaixo.</p>`;
  const tot = s.g + s.p + s.e || 1, k = lead(s), rit = s.r === null ? '' : s.r >= 1.4 ? `, <b>${num(s.r, 1)} vezes o ritmo normal</b> do último mês` : s.r <= .7 ? ', menos que o normal do último mês' : ', no ritmo de costume';
  const tags = s.t.slice(0, 2).map(t => `<b>${tag(t)}</b>`), dif = s.o30 === null || s.n < 25 ? 0 : s.o - s.o30, r = d.rel[0];
  return `<p class="pan">Nas últimas 24 horas, cerca de <b>${num(Math.max(s.n, seen))}</b> notícias citaram ${esc(the(c))}${rit}. ${Math.round(s[k] / tot * 100) > 45 ? `O foco está em <b>${topic(k).toLowerCase()}</b>` : 'A pauta está dividida entre as três editorias'}, com destaque para ${join(tags)}. ${dif <= -.9 ? 'O tom das reportagens está mais negativo que a média do mês. ' : dif >= .9 ? 'O tom das reportagens está mais positivo que a média do mês. ' : ''}${r ? `Nas mesmas notícias, o nome que mais aparece é o <b>${esc(of(C(r.c)))}</b>, por causa de ${tag(r.t[0])}.` : ''}</p>`;
}
const RANGE = { h: ['Última hora', 3600], d: ['24 horas', 86400], w: ['7 dias', 604800], m: ['30 dias', 2678400] };
const score = (x, id) => (x.top ? 5 : 0) + Math.log2(1 + (x.n || 1)) * 2.4 + (x.l === 'pt' ? 6 : x.l === 'en' || x.l === 'es' ? 2 : -2) + (x.c[0] === id ? 4 : 0) - Math.max(0, now() - x.d) / 86400 * (ctx?.range === 'd' || ctx?.range === 'h' ? 7 : 1);
function filtered() { const { d, k, range, day, sort, id, pt } = ctx; let l = d.items.filter(x => (!k || x.k === k) && (!pt || x.l === 'pt')); l = day ? l.filter(x => Math.floor(x.d / 86400) === day) : l.filter(x => now() - x.d < RANGE[range][1] + (range === 'h' ? 0 : 1800)); if (sort === 'new') return l.sort((a, b) => b.d - a.d);
  const seen = {}; return l.map(x => [x, score(x, id)]).sort((a, b) => b[1] - a[1]).map(([x, v]) => [x, v - 2.2 * (seen[x.s] = (seen[x.s] || 0) + 1)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
function days(d) {
  const mx = Math.max(.1, ...d.daily.map(x => x[1] === null ? 0 : x[1] + x[2] + x[3])); const dt = k => new Date(k * 864e5).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
  return `<div class="days ${ctx.day ? 'sel' : ''}" role="group" aria-label="Volume de notícias por dia">${d.daily.map(x => { const t = x[1] === null ? 0 : x[1] + x[2] + x[3]; return `<button data-act="day" data-day="${x[0]}" aria-pressed="${ctx.day === x[0]}" aria-label="${dt(x[0])}" data-tip="${t ? `<b>${dt(x[0])}</b><br>${['g', 'p', 'e'].map((k, i) => `${topic(k)} ${Math.round(x[i + 1] / t * 100)}%`).join('<br>')}` : `<b>${dt(x[0])}</b><br>Sem coleta`}">${t ? ['g', 'p', 'e'].map((k, i) => `<i class="bg-${k}" style="height:${(x[i + 1] / mx * 100).toFixed(1)}%"></i>`).join('') : '<i class="none"></i>'}</button>`; }).join('')}</div><div class="ax"><span>${dt(d.daily[0][0])}</span><span>hoje</span></div>`;
}
function tabNow() {
  const { id, d, k } = ctx, c = C(id), st = d.stories.filter(s => !k || s.k === k), l = filtered(), n = ctx.max, foreign = l.slice(0, n).some(x => x.l !== 'pt' && !pt(x));
  const vivas = wireFor(id).filter(a => !k || a.k === k);
  return `${ctx.alvo ? `<section class="alvo">${news(ctx.alvo, { first: 1, open: 1 })}</section>` : ''}${faixa(vivas.filter(a => a.i !== ctx.alvo?.i), 'Últimas do fio ao vivo')}${panorama(c, d)}${d.stat ? share(d.stat, k) : ''}${aiBox(c)}
  ${st.length ? `<section><h3 style="margin-bottom:10px">Os assuntos principais</h3><div class="list">${st.map((s, i) => news(s, { story: 1, first: !i, open: ctx.open.has(s.i) })).join('')}</div></section>` : ''}
  <section><h3>O ritmo dos últimos 30 dias</h3><p class="small" style="margin:5px 0 14px">Altura: quantidade de notícias por dia. Toque em um dia para ver as manchetes dele.</p>${days(d)}</section>
  <section id="feed"><h3 style="margin-bottom:12px">${ctx.day ? `Manchetes de ${new Date(ctx.day * 864e5).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}` : 'Todas as notícias'}</h3>
  <div class="seg" role="group" aria-label="Período">${Object.entries(RANGE).map(([r, [t]]) => `<button class="chip" data-act="range" data-r="${r}" aria-pressed="${!ctx.day && ctx.range === r}">${t}</button>`).join('')}</div>
  <div class="acts" style="margin:12px 0 6px"><button class="lnk" data-act="sort">${ctx.sort === 'new' ? 'Ordenar por relevância' : 'Ordenar por horário'}</button><button class="lnk" data-act="pt">${ctx.pt ? 'Mostrar todos os idiomas' : 'Só em português'}</button>${D.ai && foreign ? `<button class="lnk" data-act="tr">Traduzir manchetes</button>` : ''}</div>
  <div class="list">${l.slice(0, n).map(x => news(x, { open: ctx.open.has(x.i) })).join('') || `<p class="small" style="padding:14px 0">${ctx.pt ? 'Nenhuma em português neste período. Mostre todos os idiomas ou aumente o período.' : 'Nada neste período. Escolha um intervalo maior.'}</p>`}</div>
  ${l.length > n ? `<button class="btn line" data-act="more">Mostrar mais ${Math.min(15, l.length - n)}</button>` : ''}</section>${portals(c, d)}`;
}
const portals = (c, d) => `<section><h3>Continue em outros portais</h3><div class="seg" style="margin-top:12px">${[['Google Notícias', `https://news.google.com/search?q=${encodeURIComponent(c.n)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`], ['BBC Brasil', `https://www.bbc.com/portuguese/search?q=${encodeURIComponent(c.n)}`], ['Reuters', `https://www.reuters.com/site-search/?query=${encodeURIComponent(c.en || c.n)}`], ['Al Jazeera', `https://www.aljazeera.com/search/${encodeURIComponent(c.en || c.n)}`], ['ONU News', `https://news.un.org/pt/search/${encodeURIComponent(c.n)}`]].map(([n, u]) => `<a class="chip" href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>${d.src?.length ? `<p class="small" style="margin-top:14px">Quem mais publicou sobre ${esc(the(c))} esta semana: ${esc(join(d.src.slice(0, 6)))}.</p>` : ''}</section>`;
function aiBox(c) {
  if (!D.ai) return ''; const a = aiNow.get(c.id);
  if (!a) return `<section class="ai"><p>Quer o que saiu nos últimos minutos? O Claude pesquisa na internet e explica cada notícia em linguagem simples.</p><button class="btn" data-act="ai">${icon('spark')}Buscar notícias agora</button></section>`;
  if (a.busy) return `<section class="ai"><p>Pesquisando notícias sobre ${esc(the(c))}. Costuma levar menos de um minuto.</p><button class="btn" disabled>${icon('spark')}Pesquisando</button></section>`;
  if (a.error) return `<section class="ai"><p>${esc(a.error)}</p><button class="btn" data-act="ai">Tentar de novo</button></section>`;
  return `<section class="ai"><h3>Pesquisado ${ago(a.at)}</h3><div class="out"><p>${esc(a.r.panorama)}</p>${(a.r.noticias || []).map(x => `<div><h4>${esc(x.titulo)}</h4><p class="small" style="margin:3px 0 6px">${esc(x.quando || '')}</p><p>${esc(x.o_que)} <b>Por que importa:</b> ${esc(x.por_que)}${x.conexao ? ` <b>Conexão:</b> ${esc(x.conexao)}` : ''}</p>${/^https?:/.test(x.url || '') ? `<a class="lnk" style="font-family:var(--sans)" href="${safe(x.url)}" target="_blank" rel="noopener">${icon('out')}Ler em ${esc(x.fonte || 'fonte')}</a>` : ''}</div>`).join('')}</div><p class="small">Resumo feito por IA a partir de uma busca na web. Confira na fonte antes de compartilhar.</p><button class="btn line" data-act="ai">Buscar de novo</button></section>`;
}
function tabRel() {
  const { d, id } = ctx, c = C(id), mx = d.rel[0]?.n || 1;
  return `<section><p class="pan">Com quem ${esc(the(c))} ${plural(c) ? 'dividem' : 'divide'} as manchetes. Quanto maior a barra, mais notícias da última semana citam os dois países juntos.</p></section>
  ${d.rel.length ? `<div class="list rel">${d.rel.map((r, i) => { const o = C(r.c), k = TAGS[r.t[0]].k, on = ctx.rel === r.c; return `<div style="padding:14px 0;border-top:${i ? 1 : 0}px solid var(--line)"><button class="rr" data-act="rel" data-id="${r.c}" aria-expanded="${on}">${flag(r.c)}<strong>${esc(o.n)}</strong><span class="small">${esc(tag(r.t[0]))}</span><span class="track" style="grid-column:2/4"><i class="bg-${k}" style="width:${Math.max(3, r.n / mx * 100)}%"></i></span></button>
  ${on ? `<div class="why"><p>O que mais liga os dois: ${join(r.t.map(t => `<b>${tag(t)}</b>`))}. ${esc(TAGS[r.t[0]].q)}</p><ul>${r.a.map(a => `<li><a href="${safe(a.u)}" target="_blank" rel="noopener">${esc(title(a))}</a><br><span class="small">${esc(a.s)}, ${ago(a.d)}</span></li>`).join('')}</ul><div><button class="btn line" data-act="go" data-id="${r.c}">Ir para ${esc(the(o))}</button></div></div>` : ''}</div>`; }).join('')}</div>` : '<p class="small">Ainda não há conexões suficientes nesta semana.</p>'}
  ${c.bl?.length ? `<section><h3>Grupos de que faz parte</h3><div class="seg" style="margin-top:12px">${c.bl.map(b => `<button class="chip" data-act="bloc" data-id="${b}">${esc(D.geo.blocById[b].n)}</button>`).join('')}</div></section>` : ''}`;
}
function tabFacts() {
  const c = C(ctx.id), [y0, y1, y2] = c.fx || [], mini = (h, u) => { const m = Math.max(...h.map(x => Math.abs(x[1]))); return `<div class="mini" aria-hidden="true">${h.map(x => `<i style="height:${Math.max(3, Math.abs(x[1]) / m * 100)}%" data-tip="<b>${x[0]}</b><br>${u(x[1])}"></i>`).join('')}</div>`; };
  const mv = (a, b) => { const p = (a / b - 1) * 100; return Math.abs(p) < .3 ? 'praticamente igual' : `${p > 0 ? 'perdeu' : 'ganhou'} ${num(Math.abs(p < 0 ? (b / a - 1) * 100 : (1 - b / a) * 100), 1)}% de valor`; };
  const rows = [c.pop && ['População', big(c.pop[1]), `${c.pr}º mais populoso, dado de ${c.pop[0]}`], c.gdp && ['Tamanho da economia (PIB)', usd(c.gdp[1]), `${c.gr}ª maior do mundo em ${c.gdp[0]}`, c.gdpH?.length > 3 && mini(c.gdpH, usd)], c.gdp && c.pop && ['PIB por habitante', 'US$ ' + num(Math.round(c.gdp[1] * 1e6 / c.pop[1] / 10) * 10), 'Riqueza produzida dividida pela população'], c.inf && ['Inflação no ano', num(c.inf[1], 1) + '%', `Alta média de preços em ${c.inf[0]}`, c.infH?.length > 3 && mini(c.infH, v => num(v, 1) + '%')], c.cur && ['Moeda', c.cur[1], y0 && c.cur[0] !== 'USD' ? `1 dólar = ${num(y0, y0 < 10 ? 3 : 2)} ${c.cur[0]}. ${y1 ? `Em um mês, ${mv(y0, y1)}` : ''}${y2 ? `; em um ano, ${mv(y0, y2)}` : ''}.` : c.cur[0] === 'USD' ? 'Usa o dólar americano' : ''], c.area && ['Área', num(c.area) + ' km²', c.area > 8515767 ? 'Maior que o Brasil' : c.id === 'BR' ? 'Quinto maior país do mundo' : `${num(c.area / 8515767 * 100, c.area > 85157 ? 0 : 2)}% da área do Brasil`]].filter(Boolean);
  return `<section><h3 style="margin-bottom:10px">Para entender ${esc(the(c))}</h3><p class="pan">${esc(c.nota)}</p></section><dl class="facts" style="margin:0">${rows.map(([t, v, n, m]) => `<div><dt>${t}</dt><dd style="${v.length > 16 ? 'font-size:21px' : ''}">${esc(v)}</dd><div class="n">${esc(n)}</div>${m || ''}</div>`).join('')}</dl>
  ${c.bl?.length ? `<section><h3>Grupos de que faz parte</h3><div class="seg" style="margin-top:12px">${c.bl.map(b => `<button class="chip" data-act="bloc" data-id="${b}">${esc(D.geo.blocById[b].n)}</button>`).join('')}</div></section>` : ''}
  <p class="note">População, PIB e inflação: Banco Mundial, último ano disponível. Câmbio de ${D.geo.fxd[0].split('-').reverse().join('/')}.</p>`;
}
function draw(keep) { if (ctx?.type !== 'country' || !ctx.d) return; const y = el.scrollTop, T = { now: tabNow, rel: tabRel, facts: tabFacts }; $('#body', el).innerHTML = T[ctx.tab](); el.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === ctx.tab)); if (keep) el.scrollTop = y; varre(el); }
export async function openCountry(id, alvo) {
  const c = C(id), st = D.world.stats[id], k = st ? lead(st) : 'p', me = { type: 'country', id, tab: 'now', range: 'd', sort: 'rel', max: 12, open: new Set(), alvo }; M.visita(id);
  show(`${band(c.n, `${c.cap && c.cap !== c.n ? 'Capital: ' + esc(c.cap) : esc(c.reg || '')}`, { k, row: `${flag(id)}<span>${st && st.n > 5 ? `Hoje a pauta principal é ${topic(k).toLowerCase()}` : 'Dia de poucas notícias'}</span><span class="bb"><button data-act="segue" data-id="${id}" aria-pressed="${M.seguindo.includes(id)}">${icon('sino')}<span>${M.seguindo.includes(id) ? 'Seguindo' : 'Seguir'}</span></button><button data-act="passapais" data-id="${id}" aria-label="Compartilhar">${icon('share')}</button></span>` })}
  <div class="tabs" role="tablist"><button role="tab" data-act="tab" data-t="now" aria-selected="true">Agora</button><button role="tab" data-act="tab" data-t="rel" aria-selected="false">Conexões</button><button role="tab" data-act="tab" data-t="facts" aria-selected="false">Raio-X</button></div><div class="pad" id="body"><p class="pan">Buscando as notícias ${esc(of(c))}.</p></div>`, me);
  try { me.d = await country(id); } catch { if (ctx === me) $('#body', el).innerHTML = `<p class="pan">As notícias ${esc(of(c))} não carregaram.</p><div><button class="btn" data-act="go" data-id="${id}">Tentar de novo</button></div>`; return null; }
  if (ctx !== me) return null; if (!me.d.items.some(x => now() - x.d < 88200)) me.range = me.d.items.some(x => now() - x.d < 604800) ? 'w' : 'm'; draw(); return me.d;
}
export async function refresh() { if (ctx?.type === 'country' && el.scrollTop < 400) { const me = ctx, d = await country(me.id, false).catch(() => null); if (d && ctx === me) { me.d = d; draw(true); } } else if (ctx?.type === 'world' && el.scrollTop < 300) openWorld(ctx.k, true); }

// ---------- mundo, conexões, blocos, glossário ----------
export const stories = () => D.world.stories;
export function openWorld(k, keep) {
  const open = keep ? ctx.open : new Set(), ed = (D.editorial?.items || []).filter(x => !k || x.k === k), st = D.world.stories.filter(s => !k || s.k === k), live = D.world.live.filter(x => !k || x.k === k), y = el.scrollTop;
  show(`${band(k ? topic(k) : 'O mundo agora', k ? esc(TOPICS[k].d) : `${num(D.world.total24)} citações de países em notícias das últimas 24 horas`, { k: k || '', row: `<span>${D.auto ? 'Atualizado ' + ago(D.world.gen) : 'Edição de ' + when(D.world.gen)}</span>` })}<div class="pad">${faixa(W.list.filter(a => !k || a.k === k), 'Últimas do fio ao vivo')}
  ${ed.length ? `<section><h3 style="margin-bottom:10px">Para entender o dia</h3><div class="list">${ed.map((x, i) => edi(x, !i)).join('')}</div></section>` : ''}
  ${st.length ? `<section><h3 style="margin-bottom:10px">${ed.length ? 'Mais histórias em vários portais' : 'As histórias que mais circulam'}</h3><div class="list">${st.slice(0, 16).map((s, i) => news(s, { story: 1, first: !i && !ed.length, where: 1, open: open.has(s.i) })).join('')}</div></section>` : ''}
  <section><h3 style="margin-bottom:10px">Chegando agora</h3><div class="list">${live.slice(0, 30).map(x => news(x, { where: 1, open: open.has(x.i) })).join('')}</div></section></div>`, { type: 'world', k, open }); varre(el); if (keep) el.scrollTop = y;
}
const edi = (x, first) => `<article class="${first ? 'lead1' : ''}"><div class="meta"><span class="k ${x.k}">${esc(tag(x.g))}</span></div><p class="hl">${esc(x.t)}</p><div style="margin:-2px 0 12px">${flags(x.c)}</div><div class="pan" style="font-size:17px;display:grid;gap:9px"><p>${esc(x.r)}</p><p><b>Por que importa.</b> ${esc(x.q)}</p>${x.o ? `<p><b>Fique de olho.</b> ${esc(x.o)}</p>` : ''}</div><div class="acts" style="margin-top:10px">${x.a.map(a => `<a class="lnk" href="${safe(a.u)}" target="_blank" rel="noopener">${icon('out')}${esc(a.s)}</a>`).join('')}</div></article>`;
export function openNet() {
  const l = D.world.rel.slice(0, 26), mx = l[0].n;
  show(`${band('Conexões', 'Os pares de países que mais aparecem juntos nas notícias da semana. Cada arco no globo é uma dessas ligações.')}<div class="pad"><div class="list rel">${l.map((r, i) => `<button class="rr" data-act="pair" data-i="${i}" style="padding:14px 0;border-top:${i ? 1 : 0}px solid var(--line);grid-template-columns:auto minmax(0,1fr) auto"><span style="display:flex;gap:5px">${flag(r.a)}${flag(r.b)}</span><strong style="font-size:17px">${esc(C(r.a).n)} e ${esc(C(r.b).n)}</strong><span class="small">${esc(tag(r.t[0]))}</span><span class="track" style="grid-column:1/4;margin-top:5px"><i class="bg-${TAGS[r.t[0]].k}" style="width:${Math.max(2, Math.sqrt(r.n / mx) * 100)}%"></i></span></button>`).join('')}</div></div>`, { type: 'net' });
}
export function openBlocs(id) {
  const b = id && D.geo.blocById[id];
  show(`${band(b ? b.n : 'Blocos e alianças', b ? esc(b.f) : 'Quem está com quem. Escolha um grupo para vê-lo aceso no globo.')}<div class="pad"><div class="seg">${D.geo.blocs.map(x => `<button class="chip" data-act="bloc" data-id="${x.id}" aria-pressed="${x.id === id}">${esc(x.n)}</button>`).join('')}</div>
  ${b ? `<p class="pan">${esc(b.d)}</p><section><h3 style="margin-bottom:12px">${b.c.length} países</h3>${flags([...b.c].sort((x, y) => C(x).n.localeCompare(C(y).n, 'pt')))}</section>${blocNews(b)}` : ''}</div>`, { type: 'bloc', id, open: new Set() });
}
function blocNews(b) { const s = new Set(b.c), l = D.world.stories.filter(x => x.c.filter(c => s.has(c)).length >= Math.min(2, x.c.length)).slice(0, 6); return l.length ? `<section><h3 style="margin-bottom:10px">Histórias que envolvem o grupo</h3><div class="list">${l.map(x => news(x, { story: 1, where: 1 })).join('')}</div></section>` : ''; }
export function openTemas(t) {
  const G = D.world.tags || {}, o = Object.entries(G).sort((a, b) => b[1].n - a[1].n), mx = o[0]?.[1].n || 1, x = G[t], T = TAGS[t]; if (!t || !x) return show(`${band('Assuntos', 'Escolha um tema e veja no globo onde ele mais aparece hoje.')}<div class="pad">${['g', 'p', 'e'].map(k => `<section><h3 class="k ${k}" style="margin-bottom:6px">${topic(k)}</h3><div class="temas">${o.filter(([i]) => TAGS[i]?.k === k).map(([i, v]) => `<button data-act="tema" data-id="${i}"><strong>${esc(TAGS[i].n)}</strong><span class="track"><i class="bg-${k}" style="width:${Math.max(3, Math.sqrt(v.n / mx) * 100)}%"></i></span><small>${num(v.n)}</small></button>`).join('')}</div></section>`).join('')}</div>`, { type: 'temas' });
  const ps = Object.entries(x.c).filter(([i]) => D.byId[i]).slice(0, 8), vivas = W.list.filter(a => a.g.includes(t)).slice(0, 14);
  show(`${band(T.n[0].toUpperCase() + T.n.slice(1), esc(T.o), { k: T.k, row: '<button class="volta" data-act="tema">Todos os assuntos</button>' })}<div class="pad"><p class="pan">${esc(T.q)}</p>${vivas.length ? faixa(vivas, 'Últimas sobre isso') : ''}<section><h3 style="margin-bottom:12px">Onde mais se fala disso hoje</h3>${flags(ps.map(p => p[0]))}</section><section><h3 style="margin-bottom:10px">As principais notícias</h3><div class="list">${x.a.map((a, i) => news(a, { first: !i && !!a.m, where: 1 })).join('')}</div></section></div>`, { type: 'tema', t, open: new Set() });
}
export function openMeu() {
  const v = M.visitados, n = Object.keys(v).filter(i => D.byId[i]).length, regs = {}; for (const c of D.geo.list) (regs[c.reg] ||= []).push(c); const t = Date.now() / 1000;
  show(`${band('Meu Perigeu', 'Os países que você segue, o que salvou e por onde já passou. Fica guardado só neste navegador.')}<div class="pad">
  <section><h3 style="margin-bottom:8px">Países que você segue</h3>${M.seguindo.length ? `<div class="list">${M.seguindo.map(id => { const w = wireFor(id), a = w[0] || D.world.stories.find(s => s.c.includes(id)), nv = w.filter(x => t - x.d < 10800).length; return `<button class="seg1" data-act="go" data-id="${id}">${flag(id)}<span><strong>${esc(C(id).n)}</strong>${nv ? `<em>${nv} nas últimas 3 h</em>` : ''}<span class="small" ${a ? tt(a) : ''}>${a ? esc(a.pt || a.t) : 'Nada novo por enquanto'}</span></span></button>`; }).join('')}</div>` : '<p class="small">Abra um país e toque em Seguir. Ele aparece aqui com as novidades.</p>'}</section>
  <section><h3 style="margin-bottom:8px">Notícias salvas</h3>${M.salvas.length ? `<div class="list">${M.salvas.map(a => news(a)).join('')}</div>` : '<p class="small">Toque no marcador de uma notícia para guardar e ler depois.</p>'}</section>
  <section><h3>Passaporte</h3><p class="small" style="margin:4px 0 14px">Você já abriu ${n} de ${D.geo.list.length} países e territórios.</p><div class="track" style="height:10px"><i class="bg-p" style="width:${Math.max(1, n / D.geo.list.length * 100)}%"></i></div>${Object.entries(regs).filter(r => r[0]).map(([r, l]) => `<h4>${esc(r)}<small>${l.filter(c => v[c.id]).length} de ${l.length}</small></h4><div class="passa">${l.sort((a, b) => !!v[b.id] - !!v[a.id] || a.n.localeCompare(b.n, 'pt')).map(c => `<button data-act="go" data-id="${c.id}" class="${v[c.id] ? 'sim' : ''}" title="${esc(c.n)}" aria-label="${esc(c.n)}">${flag(c.id)}</button>`).join('')}</div>`).join('')}</section></div>`, { type: 'meu', open: new Set() });
}
export function openGloss() {
  show(`${band('Entenda os termos', 'O que as palavras das manchetes querem dizer, sem economês nem diplomatês.')}<div class="pad"><input class="field" id="gq" type="search" placeholder="Buscar termo" aria-label="Buscar termo"><dl class="gl" id="gl" style="margin:0"></dl>
  <section class="note"><h3 style="color:var(--ink)">De onde vêm as notícias</h3><p>As manchetes vêm do <a href="https://www.gdeltproject.org" target="_blank" rel="noopener">Projeto GDELT</a>, que acompanha portais do mundo todo em dezenas de idiomas a cada 15 minutos${D.auto ? ', de feeds de jornais, do Google Notícias e do fio ao vivo, que recebe as postagens de 129 jornais verificados na rede Bluesky no segundo em que saem' : ''}. O texto completo fica sempre no site de quem publicou.</p><p>Editoria, assunto, tom e conexões são calculados por computador e podem errar. Aparecer junto na mesma notícia não significa que um país causou algo no outro.</p><p>Fronteiras: Natural Earth, com a Crimeia como parte da Ucrânia, conforme as resoluções da ONU. Mapas do planeta: Solar System Scope (CC BY 4.0) e NASA. Estrelas: catálogo d3-celestial. Indicadores: Banco Mundial (CC BY 4.0).</p></section></div>`, { type: 'gloss' });
  const put = q => { const f = fold(q), l = GLOSSARY.filter(g => fold(g.t + ' ' + g.d).includes(f)); $('#gl').innerHTML = l.map(g => `<div class="${g.k}"><dt>${esc(g.t)}</dt><dd>${esc(g.d)}</dd></div>`).join('') || '<p class="small" style="padding:14px 0">Esse termo ainda não está no glossário.</p>'; }; put(''); $('#gq').oninput = e => put(e.target.value);
}

// ---------- ações ----------
const redraw = () => ctx.type === 'country' ? draw(true) : null;
const act = {
  tema: b => app.temas(b.dataset.id), segue: b => { const s = M.segue(b.dataset.id); b.setAttribute('aria-pressed', s); $('span', b).textContent = s ? 'Seguindo' : 'Seguir'; app.meuMudou(); },
  salva: b => { const s = M.salva(reg.get(b.dataset.i).x); el.querySelectorAll(`[data-act=salva][data-i="${CSS.escape(b.dataset.i)}"]`).forEach(x => x.setAttribute('aria-pressed', s)); },
  passa: b => { const { x } = reg.get(b.dataset.i); app.compartilha(title(x), '#' + (x.c[0] || '').toLowerCase(), b); }, passapais: b => app.compartilha(`O que está acontecendo ${inn(C(b.dataset.id))} agora`, '#' + b.dataset.id.toLowerCase(), b),
  close: () => app.home(), go: b => app.go(b.dataset.id), bloc: b => app.bloc(b.dataset.id), tab: b => { ctx.tab = b.dataset.t; draw(); const t = $('.tabs', el)?.offsetTop; if (el.scrollTop > t) el.scrollTop = t; },
  k: b => { ctx.k = ctx.k === b.dataset.k ? null : b.dataset.k; ctx.max = 12; draw(true); }, range: b => { ctx.range = b.dataset.r; ctx.day = null; ctx.max = 12; draw(true); }, sort: () => { ctx.sort = ctx.sort === 'new' ? 'rel' : 'new'; draw(true); }, pt: () => { ctx.pt = !ctx.pt; draw(true); }, more: () => { ctx.max += 15; draw(true); },
  day: b => { const k = +b.dataset.day; ctx.day = ctx.day === k ? null : k; ctx.max = 12; draw(true); if (ctx.day) $('#feed', el).scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  rel: b => { ctx.rel = ctx.rel === b.dataset.id ? null : b.dataset.id; draw(true); app.focusPair(ctx.id, ctx.rel); }, pair: b => app.pair(D.world.rel[b.dataset.i]),
  why: b => { const { x, story } = reg.get(b.dataset.i), art = b.closest('article'), w = $('.why', art), on = !w; w ? w.remove() : art.insertAdjacentHTML('beforeend', why(x, story)); b.setAttribute('aria-expanded', on); on ? ctx.open?.add(x.i) : ctx.open?.delete(x.i); },
  explain: async b => { const { x, story } = reg.get(b.dataset.i), art = b.closest('article'); b.disabled = true; b.lastChild.textContent = 'Pesquisando e escrevendo'; let r; try { r = await ask('explicar', { i: x.i, t: x.t, s: story ? x.a[0].s : x.s, c: x.c, g: x.g, o: (x.a || []).slice(1, 5).map(a => a.t) }); aiX.set(x.i, r); } catch (e) { r = { error: e.message }; } if (!art.isConnected) return; const w = $('.why', art); if (r.error) { b.disabled = false; b.lastChild.textContent = 'Tentar de novo'; b.insertAdjacentHTML('afterend', `<p class="small" style="margin-top:8px">${esc(r.error)}</p>`); } else if (w) w.outerHTML = why(x, story); },
  ai: async () => { const id = ctx.id; aiNow.set(id, { busy: 1 }); draw(true); try { aiNow.set(id, { r: await ask('agora', C(id)), at: Date.now() / 1000 }); } catch (e) { aiNow.set(id, { error: e.message }); } if (ctx?.id === id && ctx.tab === 'now') draw(true); },
  tr: async b => { const l = [...ctx.d.stories, ...filtered().slice(0, ctx.max)].filter(x => x.l !== 'pt' && !pt(x)).map(x => [x.i, x.t]).slice(0, 24); b.textContent = 'Traduzindo'; try { const r = await ask('traduzir', l); if (Array.isArray(r)) l.forEach((x, i) => typeof r[i] === 'string' && tr.set(x[0], r[i])); draw(true); } catch (e) { b.textContent = e.message; } },
};
el.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act]?.(b); });
el.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.closest('.faixa') ? e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'semfoto' })) : e.target.remove(); }, true);
el.addEventListener('scroll', () => { if (innerWidth < 820 && el.scrollTop > 30) el.classList.add('tall'); }, { passive: true });
const tip = $('#chart-tip'); el.addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.innerHTML = t.dataset.tip; tip.hidden = false; tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, e.clientX - tip.offsetWidth / 2)) + 'px'; tip.style.top = e.clientY - tip.offsetHeight - 14 + 'px'; }); el.addEventListener('pointerleave', () => tip.hidden = true);
