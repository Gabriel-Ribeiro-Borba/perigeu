import { createGlobe } from './globe.js';
import { D, boot, listen, now } from './data.js';
import { initAI } from './ai.js';
import * as S from './sheet.js';
import { TAGS, TOPICS } from './topics.js';
import { $, C, HEX, ago, esc, flag, fold, icon, lead, num, of, tag, the, topic, when } from './util.js';

let G = null, layer = null, mode = 'home'; const home = () => innerWidth < 820 ? { d: 3.5, x: 0, y: -.13 } : { d: 3.3, x: .15, y: .01 };
const wide = () => innerWidth >= 820, SW = () => Math.min(600, Math.max(420, innerWidth * .42));

// ---------- camadas do globo ----------
function points() { const m = new Map(), t = now(); for (const p of D.world.points) { if (layer && p.k !== layer) continue; const k = Math.round(p.p[0] / 1.2) + '|' + Math.round(p.p[1] / 1.2); let o = m.get(k); if (!o) m.set(k, o = { ll: [p.p[1], p.p[0]], n: 0, g: 0, p: 0, e: 0 }); o.n++; o[p.k]++; if (t - p.d < 2700) o.fresh = 1; } return [...m.values()].sort((a, b) => b.n - a.n).map(o => ({ ...o, color: HEX[lead(o)] })); }
function heat(k) { const st = D.world.stats, mx = Math.log(1 + Math.max(...Object.values(st).map(s => s[k]))), o = {}; for (const id in st) { const v = Math.log(1 + st[id][k]) / mx; if (v > .2) o[id] = [HEX[k], .1 + .78 * ((v - .2) / .8) ** 1.5]; } return o; }
const arcOf = (a, b, n, mx, t) => ({ a: C(a).ll, b: C(b).ll, w: Math.sqrt(n / mx), color: HEX[TAGS[t]?.k || 'p'] });
function scene() { G.setPoints(points()); if (mode === 'home' || mode === 'world') { G.paint(layer ? heat(layer) : {}); G.setArcs([]); G.mood({ clouds: layer ? .25 : .9, needles: 1 }); } }
const offs = open => { const h = home(); if (!open) G.offset(h.x, h.y); else if (wide()) G.offset(-SW() / innerWidth / 2, 0); else G.offset(0, -.31); };

// ---------- navegação ----------
const app = {
  home() { stopTour(); S.close(); mode = 'home'; G.select(null); G.spin(true); offs(false); scene(); G.flyTo([G.view.lon, G.view.lat * .5], home().d); dock(); history.replaceState(null, '', location.pathname + location.search); },
  async go(id) {
    if (!D.byId[id]) return; stopTour(); mode = 'country'; const c = C(id), st = D.world.stats[id], k = st ? lead(st) : 'p'; $('#tip').hidden = true; offs(true); lift(id, k); dock(); if (location.hash !== '#' + id.toLowerCase()) history.replaceState(null, '', '#' + id.toLowerCase());
    const d = await S.openCountry(id); if (!d || mode !== 'country') return; const mx = d.rel[0]?.n || 1; G.setArcs(d.rel.slice(0, 7).map(r => arcOf(id, r.c, r.n, mx, r.t[0])));
  },
  bloc(id) { stopTour(); mode = 'bloc'; G.select(null); S.openBlocs(id); offs(true); G.setArcs([]); G.mood({ clouds: .15, needles: 0 }); const b = id && D.geo.blocById[id]; G.paint(b ? Object.fromEntries(b.c.map(i => [i, ['#6e93ff', .82]])) : {}); if (b) { const v = b.c.reduce((s, i) => { const [lo, la] = C(i).ll, a = lo * Math.PI / 180, q = la * Math.PI / 180; return [s[0] + Math.cos(q) * Math.sin(a), s[1] + Math.sin(q), s[2] + Math.cos(q) * Math.cos(a)]; }, [0, 0, 0]), r = Math.hypot(...v) / b.c.length; G.flyTo([Math.atan2(v[0], v[2]) * 57.2958, Math.max(-30, Math.min(45, Math.asin(v[1] / Math.hypot(...v)) * 57.2958))], r > .93 ? 2.5 : 3.7); } dock(); },
  net() { stopTour(); mode = 'net'; G.select(null); S.openNet(); offs(true); G.paint({}); G.mood({ clouds: .15, needles: 0, dim: .35 }); const l = D.world.rel.slice(0, 45); G.setArcs(l.map(r => arcOf(r.a, r.b, r.n, l[0].n, r.t[0]))); G.flyTo([18, 22], 3.7); dock(); },
  pair(r) { const a = C(r.a).ll, b = C(r.b).ll; G.setArcs([arcOf(r.a, r.b, 1, 1, r.t[0])]); G.paint({ [r.a]: [HEX[TAGS[r.t[0]].k], .75], [r.b]: [HEX[TAGS[r.t[0]].k], .75] }); mid(a, b); },
  focusPair(id, o) { if (!o) return lift(id, lead(D.world.stats[id])); mid(C(id).ll, C(o).ll, true); },
  world(k) { stopTour(); mode = 'world'; G.select(null); S.openWorld(k); offs(true); scene(); G.flyTo([G.view.lon, G.view.lat * .6], 3.5); dock(); },
  gloss() { stopTour(); mode = 'gloss'; G.select(null); S.openGloss(); offs(true); G.setArcs([]); G.paint({}); G.flyTo([G.view.lon, G.view.lat], 3.8); dock(); },
};
S.init(app);
function lift(id, k) { const ext = G.extent(id); G.spin(false); G.paint({}); G.select(id, HEX[k]); G.setArcs([]); G.mood({ dim: .5, clouds: .12, needles: .55 }); const c = C(id), i = G.liftInfo(), ll = i && c.id !== 'US' ? [(i.c[0] + c.ll[0]) / 2, (i.c[1] + c.ll[1]) / 2] : c.ll, z = Math.max(.5, Math.min(2.15, ext * .034 + .4)) * (wide() ? 1 : 1.5); G.flyTo(ll, 1 + z, { tilt: z < 1.6 ? .5 - z * .12 : .18 }); }
function mid(a, b, soft) { const R = Math.PI / 180, v = [a, b].map(([o, l]) => [Math.cos(l * R) * Math.sin(o * R), Math.sin(l * R), Math.cos(l * R) * Math.cos(o * R)]), m = v[0].map((x, i) => x + v[1][i]), n = Math.hypot(...m); if (n < .15) return; G.flyTo([Math.atan2(m[0], m[2]) / R, Math.asin(m[1] / n) / R], 1.75 + (2 - n) * 2.4); }

// ---------- dock ----------
const ITEMS = [['g', 'Geopolítica', 'g'], ['p', 'Política', 'p'], ['e', 'Economia', 'e'], 0, ['now', 'Agora', 'now'], ['net', 'Conexões', 'net'], ['bloc', 'Blocos', 'bloc'], ['tour', 'Volta ao mundo', 'tour'], ['gloss', 'Entenda', 'book']];
$('#dock').innerHTML = ITEMS.map(x => x ? `<button data-k="${x[0]}" aria-pressed="false">${icon(x[2])}<span>${x[1]}</span></button>` : '<hr>').join('');
function dock() { const on = { now: mode === 'world' && !layer, net: mode === 'net', bloc: mode === 'bloc', gloss: mode === 'gloss' }; $('#dock').querySelectorAll('button').forEach(b => { const k = b.dataset.k; b.setAttribute('aria-pressed', !!(TOPICS[k] ? layer === k : on[k])); }); const L = $('#legend'); L.textContent = layer ? `Países com cor mais forte tiveram mais notícias de ${topic(layer).toLowerCase()} nas últimas 24 horas. Toque em um deles para entender por quê.` : 'Cada agulha de luz é um lugar citado nas notícias das últimas 24 horas. Toque em um país para entender o que acontece lá.'; }
$('#dock').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k || !G) return; if (TOPICS[k]) { layer = layer === k ? null : k; hot(); if (mode === 'world') return app.world(layer); if (mode === 'home') { scene(); return dock(); } return app.world(layer || undefined); } layer = k === 'now' ? null : layer; ({ now: () => mode === 'world' ? app.home() : app.world(), net: () => mode === 'net' ? app.home() : app.net(), bloc: () => mode === 'bloc' ? app.home() : app.bloc(), gloss: () => mode === 'gloss' ? app.home() : app.gloss(), tour: startTour })[k](); };
$('#zoom').onclick = e => { const b = e.target.closest('button'); if (b) G?.zoom(+b.dataset.z); };
$('#brand').onclick = e => { e.preventDefault(); layer = null; app.home(); };

// ---------- países em alta ----------
function hot() { const st = D.world.stats; const l = Object.entries(st).filter(([id, s]) => D.byId[id] && s.n >= 45 && s.r >= 1.15 && (!layer || lead(s) === layer)).map(([id, s]) => [id, s, s.r * Math.log10(s.n)]).sort((a, b) => b[2] - a[2]).slice(0, 14); $('#hot').innerHTML = l.map(([id, s]) => `<button data-id="${id}">${flag(id)}<strong>${esc(C(id).n)}</strong><span>${num(s.r, 1)}× o normal, ${esc(tag(s.t[0]))}</span></button>`).join('') || '<p style="color:var(--dim)">Nenhum país fora do ritmo nesta editoria.</p>'; }
$('#hot').onclick = e => { const b = e.target.closest('button'); if (b) app.go(b.dataset.id); };

// ---------- busca ----------
{ const q = $('#q'), ul = $('#qlist'); let l = [], at = 0;
  const put = () => { ul.innerHTML = l.map((c, i) => `<li role="option" data-id="${c.id}" aria-selected="${i === at}">${flag(c.id)}${esc(c.n)}<small>${D.world.stats[c.id] ? num(D.world.stats[c.id].n) + ' hoje' : ''}</small></li>`).join(''); ul.hidden = !l.length; q.setAttribute('aria-expanded', !!l.length); };
  const run = () => { const f = fold(q.value.trim()); at = 0; l = !D.world ? [] : f ? D.geo.list.map(c => { const n = fold(c.n), a = [n, fold(c.en), fold(c.es), fold(c.cap)]; return [c, n.startsWith(f) ? 0 : a.some(x => x.startsWith(f)) ? 1 : a.some(x => x.includes(f)) ? 2 : 9]; }).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || (D.world.stats[b[0].id]?.n || 0) - (D.world.stats[a[0].id]?.n || 0)).slice(0, 8).map(x => x[0]) : Object.entries(D.world.stats).sort((a, b) => b[1].n - a[1].n).filter(x => D.byId[x[0]]).slice(0, 7).map(x => C(x[0])); put(); };
  const pick = id => { q.value = ''; l = []; put(); q.blur(); app.go(id); };
  q.oninput = q.onfocus = run; q.onblur = () => setTimeout(() => { l = []; put(); }, 180); q.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; put(); } else if (e.key === 'Enter' && l[at]) pick(l[at].id); else if (e.key === 'Escape') { l = []; put(); q.blur(); } }; ul.onpointerdown = e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); pick(li.dataset.id); } }; }
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && document.activeElement !== $('#q') && G) app.home(); if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); } });

// ---------- volta ao mundo ----------
let tour = null;
function startTour() { const used = new Set(), src = (D.editorial?.items || D.world.stories.map(s => ({ k: s.k, g: s.g[0], t: s.pt || s.t, c: s.c, r: '', q: TAGS[s.g[0]].q }))), l = []; for (const x of src) { const id = x.c.find(c => !used.has(c)); if (!id) continue; used.add(id); l.push({ ...x, id }); if (l.length >= 8) break; } if (!l.length) return; S.close(); mode = 'tour'; layer = null; document.body.classList.add('touring'); tour = { l, i: 0, t: 0, run: !G.still }; stepTour(); dock(); }
function stopTour() { if (!tour) return; clearInterval(tour.iv); tour = null; $('#tour').hidden = true; document.body.classList.remove('touring'); }
function stepTour() { const x = tour.l[tour.i], el = $('#tour'); clearInterval(tour.iv); tour.t = 0; lift(x.id, x.k); G.offset(0, wide() ? -.16 : -.24); setTimeout(() => { if (tour?.l[tour.i] === x) G.setArcs(x.c.filter(c => c !== x.id).slice(0, 5).map(c => arcOf(x.id, c, 1, 1, x.g))); }, 900);
  el.hidden = false; el.className = x.k; el.innerHTML = `<div class="prog"><i></i></div><div class="h">${flag(x.id)}${esc(C(x.id).n)}<small>${tour.i + 1} de ${tour.l.length}</small></div><h2>${esc(x.t)}</h2><p>${esc(x.r || x.q)}</p><div class="ctl"><button class="r" data-t="-1" aria-label="Anterior">${icon('prev')}</button><button class="r" data-t="0" aria-label="Pausar ou continuar">${icon(tour.run ? 'pause' : 'play')}</button><button class="r" data-t="1" aria-label="Próxima">${icon('next')}</button><button class="r" data-t="x" aria-label="Encerrar a volta ao mundo">${icon('x')}</button><button class="btn" data-t="go">Abrir ${esc(the(C(x.id)))}</button></div>`;
  const len = 7000 + (x.t.length + (x.r || x.q).length) * 38; tour.iv = setInterval(() => { if (!tour?.run || document.hidden) return; tour.t += 100; $('.prog i', el).style.width = Math.min(100, tour.t / len * 100) + '%'; if (tour.t >= len) { if (tour.i + 1 < tour.l.length) { tour.i++; stepTour(); } else app.home(); } }, 100); }
$('#tour').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t === undefined) return; if (t === 'x') return app.home(); if (t === 'go') return app.go(tour.l[tour.i].id); if (t === '0') { tour.run = !tour.run; $('#tour [data-t="0"]').innerHTML = icon(tour.run ? 'pause' : 'play'); return; } tour.i = (tour.i + +t + tour.l.length) % tour.l.length; stepTour(); };

// ---------- início ----------
const fail = m => { $('#boott').textContent = m; };
function clock() { $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' no seu horário'; if (D.world) { $('#live').classList.toggle('on', D.auto && Date.now() / 1000 - D.world.gen < 7200); $('#livet').textContent = D.auto ? 'Atualizado ' + ago(D.world.gen) : 'Edição de ' + new Date(D.world.gen * 1000).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', ''); } }
const tipEl = $('#tip');
function hover(id, x, y) { if (!id || mode === 'tour') { tipEl.hidden = true; return; } if (tipEl.dataset.id !== id) { const s = D.world.stats[id], st = D.world.stories.find(z => z.c[0] === id); tipEl.dataset.id = id; tipEl.innerHTML = `<strong>${flag(id)}${esc(C(id).n)}</strong>${s ? `${num(s.n)} notícias em 24 h, mais sobre ${esc(tag(s.t[0]))}` : 'Poucas notícias hoje'}${st ? `<br><span style="color:#535b72">${esc((st.pt || st.t).slice(0, 110))}</span>` : ''}`; } tipEl.hidden = false; const w = tipEl.offsetWidth, h = tipEl.offsetHeight; tipEl.style.left = (x + 18 + w > innerWidth ? x - w - 14 : x + 18) + 'px'; tipEl.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 14)) + 'px'; }
(async () => {
  clock(); setInterval(clock, 10000);
  const data = boot(); data.catch(() => {});
  try { await data; } catch { return fail('As notícias não carregaram. Verifique a conexão e recarregue a página.'); }
  hot(); clock(); dock();
  try {
    G = await createGlobe({ canvas: $('#globe'), labelsEl: $('#labels'), onHover: hover, onPick: id => { if (id) app.go(id); else if (mode !== 'home') app.home(); }, onProgress: p => $('#orb').style.strokeDasharray = `${p * 100} 100`, lowPower: innerWidth < 700 || (navigator.deviceMemory || 8) < 4 });
  } catch (e) { console.error(e); $('#boot').style.pointerEvents = 'none'; fail('Seu navegador não abriu o globo 3D. Use a busca ou a lista abaixo para ler as notícias.'); G = new Proxy({ view: { lon: 0, lat: 0 }, still: true, extent: () => 10, liftInfo: () => null }, { get: (t, k) => t[k] ?? (() => {}) }); return; }
  const centers = {}; for (const c of D.geo.list) centers[c.id] = { ll: c.ll, small: !c.area || c.area < 24000 };
  const ids = D.geo.ids; G.setIds(ids); G.setCenters(centers, id => D.byId[id] ? id : PAR[id] || id);
  const st = D.world.stats, hotSet = new Set(Object.entries(st).filter(x => x[1].r > 1.5 && x[1].n > 60).map(x => x[0]));
  G.setLabels(D.geo.list.filter(c => c.id !== 'AQ').map(c => ({ id: c.id, t: c.n.length > 20 ? c.n.replace('República Democrática', 'R. D.') : c.n, ll: c.ll, hot: hotSet.has(c.id), z: Math.sqrt(c.area || 1) * .02 + Math.log2(1 + (st[c.id]?.n || 0)) * 6 })).sort((a, b) => b.z - a.z).slice(0, 110));
  G.view.lon = -new Date().getTimezoneOffset() / 4 + (G.still ? 0 : 70); G.view.lat = 6; offs(false); scene(); $('#boot').classList.add('done'); setTimeout(() => $('#boot').remove(), 900);
  const h = location.hash.slice(1).toUpperCase(); if (D.byId[h]) app.go(h); else G.flyTo([-new Date().getTimezoneOffset() / 4, 2], home().d, { ms: 3000 });
  addEventListener('hashchange', () => { const x = location.hash.slice(1).toUpperCase(); if (D.byId[x] && S.current()?.id !== x) app.go(x); });
  addEventListener('resize', () => offs(mode !== 'home' && mode !== 'tour'));
  initAI(() => { if (S.current()?.type === 'country') S.refresh(); });
  listen(m => { clock(); if (m.type === 'world') { hot(); if (mode === 'home' || mode === 'world') scene(); S.refresh(); } });
  window.__perigeu = { G, app, D };
})();
const PAR = { GF: 'FR', PM: 'FR', WF: 'FR', PF: 'FR', TF: 'FR', BL: 'FR', MF: 'FR', GU: 'US', MP: 'US', VI: 'US', AS: 'US', AW: 'NL', CW: 'NL', SX: 'NL', FO: 'DK', GG: 'GB', JE: 'GB', IM: 'GB', BM: 'GB', KY: 'GB', VG: 'GB', TC: 'GB', AI: 'GB', MS: 'GB', SH: 'GB', PN: 'GB', GS: 'GB', IO: 'GB', HM: 'AU', NF: 'AU', NU: 'NZ', CK: 'NZ', AX: 'FI' };
