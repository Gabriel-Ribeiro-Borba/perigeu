import { createGlobe } from './globe.js';
import { D, boot, extra, listen, now } from './data.js';
import { initAI } from './ai.js';
import * as S from './sheet.js';
import * as Fio from './fio.js';
import * as Tv from './tv.js';
import * as Tempo from './tempo.js';
import * as Jogo from './jogo.js';
import { W, start } from './live.js';
import { varre } from './trad.js';
import { M } from './meu.js';
import { TAGS, TOPICS } from './topics.js';
import { $, C, HEX, ago, esc, flag, fold, icon, lead, num, tag, title, topic, tt } from './util.js';

let G = null, layer = null, mode = 'home'; const wide = () => innerWidth >= 820, rail = () => innerWidth >= 1120 && !$('#fio').hidden, SW = () => Math.min(600, Math.max(420, innerWidth * .42));
const home = () => !wide() ? { d: 3.5, x: 0, y: -.13 } : { d: 3.3, x: rail() ? .035 : .15, y: .01 };
const casaLimpa = () => mode === 'home' && !S.current();

// ---------- camadas do globo ----------
function points() { const m = new Map(), t = now(); for (const p of D.world.points) { if (layer && p.k !== layer) continue; const k = Math.round(p.p[0] / 1.2) + '|' + Math.round(p.p[1] / 1.2); let o = m.get(k); if (!o) m.set(k, o = { ll: [p.p[1], p.p[0]], n: 0, g: 0, p: 0, e: 0 }); o.n++; o[p.k]++; if (t - p.d < 2700) o.fresh = 1; } return [...m.values()].sort((a, b) => b.n - a.n).map(o => ({ ...o, color: HEX[lead(o)] })); }
const escala = (o, hex) => { const mx = Math.log(1 + Math.max(...Object.values(o))), r = {}; for (const id in o) { const v = Math.log(1 + o[id]) / mx; if (v > .2) r[id] = [hex, .1 + .78 * ((v - .2) / .8) ** 1.5]; } return r; };
const heat = k => escala(Object.fromEntries(Object.entries(D.world.stats).map(([i, s]) => [i, s[k]])), HEX[k]);
const arcOf = (a, b, n, mx, t) => ({ a: C(a).ll, b: C(b).ll, w: Math.sqrt(n / mx), color: HEX[TAGS[t]?.k || 'p'] });
function scene() { G.setPoints(points()); if (mode === 'home' || mode === 'world') { G.paint(layer ? heat(layer) : {}); G.setArcs([]); G.mood({ clouds: layer ? .25 : .9, needles: 1 }); } }
const offs = open => { const h = home(); G.margem = rail() ? 330 : 0; if (!open) G.offset(h.x, h.y); else if (wide()) G.offset(-SW() / innerWidth / 2, 0); else G.offset(0, -.31); };
/** Troca de tela: encerra o que estava aberto e deixa o globo pronto. */
function troca(m) { Tv.desliga(); Tempo.desliga(); Jogo.desliga(); Fio.limpa(); $('#tip').hidden = true; mode = m; document.body.dataset.modo = m; G.piso = m === 'tv' ? .4 : 1; }

// ---------- navegação ----------
const app = {
  home() { troca('home'); S.close(); G.select(null); G.spin(true); offs(false); scene(); G.flyTo([G.view.lon, G.view.lat * .5], home().d); dock(); history.replaceState(null, '', location.pathname + location.search); },
  async go(id, alvo) {
    if (!D.byId[id]) return; troca('country'); const st = D.world.stats[id], k = st ? lead(st) : 'p'; offs(true); lift(id, k); dock(); if (location.hash !== '#' + id.toLowerCase()) history.replaceState(null, '', '#' + id.toLowerCase());
    const d = await S.openCountry(id, alvo); if (!d || mode !== 'country' || S.current()?.id !== id) return; const mx = d.rel[0]?.n || 1; G.setArcs(d.rel.slice(0, 7).map(r => arcOf(id, r.c, r.n, mx, r.t[0])));
  },
  bloc(id) { troca('bloc'); G.select(null); S.openBlocs(id); offs(true); G.setArcs([]); G.mood({ clouds: .15, needles: 0 }); const b = id && D.geo.blocById[id]; G.paint(b ? Object.fromEntries(b.c.map(i => [i, ['#6e93ff', .82]])) : {}); if (b) centro(b.c, 2.5); dock(); },
  temas(t) { troca('temas'); G.select(null); S.openTemas(t); offs(true); G.setArcs([]); const x = t && D.world.tags?.[t]; G.mood({ clouds: .15, needles: x ? 0 : .8 }); G.paint(x ? escala(x.c, HEX[TAGS[t].k]) : {}); G.flyTo(x ? C(Object.keys(x.c).find(i => D.byId[i])).ll : [G.view.lon, G.view.lat * .6], x ? 3.1 : 3.5); dock(); },
  net() { troca('net'); G.select(null); S.openNet(); offs(true); G.paint({}); G.mood({ clouds: .15, needles: 0, dim: .35 }); const l = D.world.rel.slice(0, 45); G.setArcs(l.map(r => arcOf(r.a, r.b, r.n, l[0].n, r.t[0]))); G.flyTo([18, 22], 3.7); dock(); },
  pair(r) { const a = C(r.a).ll, b = C(r.b).ll; G.setArcs([arcOf(r.a, r.b, 1, 1, r.t[0])]); G.paint({ [r.a]: [HEX[TAGS[r.t[0]].k], .75], [r.b]: [HEX[TAGS[r.t[0]].k], .75] }); mid(a, b); },
  focusPair(id, o) { if (!o) return lift(id, lead(D.world.stats[id])); mid(C(id).ll, C(o).ll); },
  world(k) { troca('world'); G.select(null); S.openWorld(k); offs(true); scene(); G.flyTo([G.view.lon, G.view.lat * .6], 3.5); dock(); },
  gloss() { painel('gloss', S.openGloss); }, meu() { painel('meu', S.openMeu); }, meuMudou: () => segue(),
  tv(x) { troca('tv'); S.close(); layer = null; G.spin(false); Tv.liga(x); dock(); },
  tempo() { troca('tempo'); S.close(); G.select(null); G.setArcs([]); G.mood({ clouds: .12, needles: 0 }); G.offset(wide() ? .12 : 0, wide() ? 0 : -.2); G.flyTo([G.view.lon, 14], wide() ? 3.3 : 3.6); G.spin(true); Tempo.liga(); dock(); },
  jogo() { troca('jogo'); S.close(); G.select(null); G.setArcs([]); G.mood({ clouds: .1, needles: 0 }); G.offset(wide() ? .12 : 0, wide() ? 0 : -.2); G.spin(false); Jogo.liga(); dock(); },
  async compartilha(t, hash, b) { const url = location.origin + location.pathname + hash; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Perigeu', text: t, url }); await navigator.clipboard.writeText(`${t}\n${url}`); aviso('Link copiado. É só colar na conversa.'); } catch (e) { if (e?.name !== 'AbortError') aviso(url); } },
};
S.init(app);
function painel(m, f) { troca(m); G.select(null); f(); offs(true); G.setArcs([]); G.paint({}); G.mood({ clouds: .9, needles: .8 }); G.flyTo([G.view.lon, G.view.lat], 3.8); dock(); }
let avT; function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(avT); avT = setTimeout(() => a.hidden = true, 3200); }
function lift(id, k, o = {}) { const ext = G.extent(id); G.spin(false); G.paint({}); G.select(id, HEX[k] || k); G.setArcs([]); G.mood({ dim: .5, clouds: .12, needles: .55 }); const c = C(id), i = G.liftInfo(), ll = i && c.id !== 'US' ? [(i.c[0] + c.ll[0]) / 2, (i.c[1] + c.ll[1]) / 2] : c.ll, z = Math.max(.5, Math.min(2.15, ext * .034 + .4)) * (wide() ? 1 : 1.5) * (o.longe || 1); G.flyTo(ll, 1 + z, { tilt: z < 1.6 ? .5 - z * .12 : .18, ms: o.ms }); }
function mid(a, b) { const R = Math.PI / 180, v = [a, b].map(([o, l]) => [Math.cos(l * R) * Math.sin(o * R), Math.sin(l * R), Math.cos(l * R) * Math.cos(o * R)]), m = v[0].map((x, i) => x + v[1][i]), n = Math.hypot(...m); if (n < .15) return; G.flyTo([Math.atan2(m[0], m[2]) / R, Math.asin(m[1] / n) / R], 1.75 + (2 - n) * 2.4); }
function centro(ids, d) { const v = ids.reduce((s, i) => { const [lo, la] = C(i).ll, a = lo * Math.PI / 180, q = la * Math.PI / 180; return [s[0] + Math.cos(q) * Math.sin(a), s[1] + Math.sin(q), s[2] + Math.cos(q) * Math.cos(a)]; }, [0, 0, 0]), r = Math.hypot(...v) / ids.length; G.flyTo([Math.atan2(v[0], v[2]) * 57.2958, Math.max(-30, Math.min(45, Math.asin(v[1] / Math.hypot(...v)) * 57.2958))], r > .93 ? d : 3.7); }

// ---------- menu ----------
const ITEMS = [['now', 'Agora', 'now', 'world'], ['tv', 'Assistir', 'tv', 'tv'], ['temas', 'Assuntos', 'temas', 'temas'], ['net', 'Conexões', 'net', 'net'], ['bloc', 'Blocos', 'bloc', 'bloc'], 0, ['tempo', '30 dias', 'tempo', 'tempo'], ['jogo', 'Onde fica?', 'jogo', 'jogo'], ['meu', 'Meu Perigeu', 'meu', 'meu'], ['gloss', 'Entenda', 'book', 'gloss']];
$('#dock').innerHTML = ITEMS.map(x => x ? `<button data-k="${x[0]}" aria-pressed="false">${icon(x[2])}<span>${x[1]}</span></button>` : '<hr>').join('');
function dock() { $('#dock').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', ITEMS.find(x => x && x[0] === b.dataset.k)[3] === mode)); document.querySelectorAll('.key button').forEach(b => b.setAttribute('aria-pressed', layer === b.dataset.k)); $('#legend').textContent = layer ? `Países com cor mais forte tiveram mais notícias de ${topic(layer).toLowerCase()} nas últimas 24 horas. Toque em um deles para entender por quê.` : 'Cada agulha de luz é um lugar citado nas últimas 24 horas. Quando sai uma notícia, o país pulsa. Toque nele para entender o que acontece.'; }
$('#dock').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k || !G) return; const m = ITEMS.find(x => x && x[0] === k)[3]; if (mode === m) return app.home(); app[m](); };
$('.key').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k || !G) return; layer = layer === k ? null : k; hot(); scene(); dock(); Fio.filtra(layer); };
$('#zoom').onclick = e => { const b = e.target.closest('button'); if (b) G?.zoom(+b.dataset.z); };
$('#brand').onclick = e => { e.preventDefault(); layer = null; Fio.filtra(null); hot(); app.home(); };

// ---------- países em alta e seguidos ----------
function hot() { const st = D.world.stats, seg = layer ? [] : M.seguindo.filter(i => D.byId[i]).slice(0, 6), l = Object.entries(st).filter(([id, s]) => D.byId[id] && !seg.includes(id) && s.n >= 45 && s.r >= 1.15 && (!layer || lead(s) === layer)).map(([id, s]) => [id, s, s.r * Math.log10(s.n)]).sort((a, b) => b[2] - a[2]).slice(0, 14); $('#hoth').textContent = seg.length ? 'Você segue, e mais falados que o normal hoje' : 'Mais falados que o normal hoje'; $('#hot').innerHTML = [...seg.map(id => { const s = st[id], n = W.list.filter(a => a.c[0] === id && Date.now() / 1000 - a.d < 10800).length; return `<button data-id="${id}" class="seg">${flag(id)}<strong>${esc(C(id).n)}</strong><span>${n ? `${n} nas últimas 3 h` : s ? `${num(s.n)} em 24 h` : 'Sem novidades'}</span></button>`; }), ...l.map(([id, s]) => `<button data-id="${id}">${flag(id)}<strong>${esc(C(id).n)}</strong><span>${num(s.r, 1)}× o normal, ${esc(tag(s.t[0]))}</span></button>`)].join('') || '<p style="color:var(--dim)">Nenhum país fora do ritmo nesta editoria.</p>'; }
const segue = hot;
$('#hot').onclick = e => { const b = e.target.closest('button'); if (b) app.go(b.dataset.id); };

// ---------- busca de países e notícias ----------
{ const q = $('#q'), ul = $('#qlist'); let l = [], at = 0, base = null;
  const put = () => { let sep = ''; ul.innerHTML = l.map((x, i) => { const h = x.u ? 'Notícias' : 'Países', t = h !== sep && l.some(y => y.u) ? `<li class="sep" aria-hidden="true">${sep = h}</li>` : ''; return t + (x.u ? `<li role="option" class="nt" data-n="${i}" aria-selected="${i === at}">${flag(x.c)}<span ${tt(x)}>${esc(title(x))}</span><small>${esc(x.s)}, ${ago(x.d)}</small></li>` : `<li role="option" data-n="${i}" aria-selected="${i === at}">${flag(x.id)}${esc(x.n)}<small>${D.world.stats[x.id] ? num(D.world.stats[x.id].n) + ' hoje' : ''}</small></li>`); }).join(''); ul.hidden = !l.length; q.setAttribute('aria-expanded', !!l.length); varre(ul); };
  const run = () => { if (!D.world) return; const f = fold(q.value.trim()); at = 0; const ps = f ? D.geo.list.map(c => { const a = [fold(c.n), fold(c.en), fold(c.es), fold(c.cap)]; return [c, a[0].startsWith(f) ? 0 : a.some(x => x.startsWith(f)) ? 1 : a.some(x => x.includes(f)) ? 2 : 9]; }).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || (D.world.stats[b[0].id]?.n || 0) - (D.world.stats[a[0].id]?.n || 0)).slice(0, 5).map(x => x[0]) : Object.entries(D.world.stats).sort((a, b) => b[1].n - a[1].n).filter(x => D.byId[x[0]]).slice(0, 7).map(x => C(x[0]));
    const ws = f.split(/\s+/).filter(w => w.length > 1), ns = f.length > 2 ? [...W.list.map(a => ({ ...a, c: a.c[0] })), ...(base || [])].filter(a => { const t = a.f ||= fold(title(a) + ' ' + a.t); return ws.every(w => t.includes(w)); }).slice(0, 8) : []; l = [...ps, ...ns]; put(); if (f.length > 1 && !base) extra('busca').then(b => { base = b; run(); }).catch(() => {}); };
  const pick = x => { q.value = ''; l = []; put(); q.blur(); if (x.u) app.go(x.c, W.byId.get(x.i) || { ...x, c: [x.c], g: x.g || [{ g: 'diplomacia', p: 'governo', e: 'emprego' }[x.k]] }); else app.go(x.id); };
  q.oninput = q.onfocus = run; q.onblur = () => setTimeout(() => { l = []; put(); }, 180); q.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; put(); } else if (e.key === 'Enter' && l[at]) pick(l[at]); else if (e.key === 'Escape') { l = []; put(); q.blur(); } }; ul.onpointerdown = e => { const li = e.target.closest('[data-n]'); if (li) { e.preventDefault(); pick(l[+li.dataset.n]); } }; }
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && document.activeElement !== $('#q') && G) app.home(); if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); } });

// ---------- início ----------
const fail = m => { $('#boott').textContent = m; };
function clock() { $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' no seu horário'; if (!D.world) return; const vivo = W.on && W.last; $('#live').classList.toggle('on', !!vivo || (D.auto && Date.now() / 1000 - D.world.gen < 7200)); $('#livet').textContent = vivo ? (wide() ? `Ao vivo, última notícia ${ago(W.last)}` : `Ao vivo, ${ago(W.last)}`) : D.auto ? 'Atualizado ' + ago(D.world.gen) : 'Edição de ' + new Date(D.world.gen * 1000).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', ''); document.querySelectorAll('[data-ago]').forEach(e => { const t = ago(+e.dataset.ago); if (e.textContent !== t) e.textContent = t; }); Fio.conta(); }
const tipEl = $('#tip');
function hover(id, x, y) { if (!id || mode === 'tv' || mode === 'jogo') { tipEl.hidden = true; return; } if (tipEl.dataset.id !== id) { const s = D.world.stats[id], st = W.list.find(a => a.c[0] === id) || D.world.stories.find(z => z.c[0] === id); tipEl.dataset.id = id; tipEl.innerHTML = `<strong>${flag(id)}${esc(C(id).n)}</strong>${s ? `${num(s.n)} notícias em 24 h, mais sobre ${esc(tag(s.t[0]))}` : 'Poucas notícias hoje'}${st ? `<br><span style="color:#535b72" ${tt(st)}>${esc(title(st).slice(0, 120))}</span>` : ''}`; varre(tipEl); } tipEl.hidden = false; const w = tipEl.offsetWidth, h = tipEl.offsetHeight; tipEl.style.left = (x + 18 + w > innerWidth ? x - w - 14 : x + 18) + 'px'; tipEl.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 14)) + 'px'; }
const pulsa = (a, t = 1) => a.c.slice(0, 2).forEach((c, i) => D.byId[c] && G?.pulse(C(c).ll, HEX[a.k], i ? t * .6 : t));
(async () => {
  clock(); setInterval(clock, 10000); const data = boot(); data.catch(() => {});
  try { await data; } catch { return fail('As notícias não carregaram. Verifique a conexão e recarregue a página.'); }
  hot(); clock(); dock();
  try { G = await createGlobe({ canvas: $('#globe'), labelsEl: $('#labels'), onHover: hover, onPick: (id, ll) => { if (mode === 'jogo') return Jogo.clicou(id, ll); if (id) app.go(id); else if (mode !== 'home') app.home(); }, onProgress: p => $('#orb').style.strokeDasharray = `${p * 100} 100`, lowPower: innerWidth < 700 || (navigator.deviceMemory || 8) < 4 }); }
  catch (e) { console.error(e); $('#boot').style.pointerEvents = 'none'; fail('Seu navegador não abriu o globo 3D. Use a busca ou a lista abaixo para ler as notícias.'); G = new Proxy({ view: { lon: 0, lat: 0 }, still: true, extent: () => 10, liftInfo: () => null, pin: el => () => el.remove() }, { get: (t, k) => t[k] ?? (() => {}) }); }
  const centers = {}; for (const c of D.geo.list) centers[c.id] = { ll: c.ll, small: !c.area || c.area < 24000 };
  G.setIds(D.geo.ids); G.setCenters(centers, id => D.byId[id] ? id : PAR[id] || id);
  const st = D.world.stats, hotSet = new Set(Object.entries(st).filter(x => x[1].r > 1.5 && x[1].n > 60).map(x => x[0]));
  G.setLabels(D.geo.list.filter(c => c.id !== 'AQ').map(c => ({ id: c.id, t: c.n.length > 20 ? c.n.replace('República Democrática', 'R. D.') : c.n, ll: c.ll, hot: hotSet.has(c.id), z: Math.sqrt(c.area || 1) * .02 + Math.log2(1 + (st[c.id]?.n || 0)) * 6 })).sort((a, b) => b.z - a.z).slice(0, 110));
  const ctx = { aviso, casa: app.home, pais: id => app.go(id), calmo: G.still, pinta: m => G.paint(m), prende: (el, ll) => G.pin(el, ll), nomes: v => G.showLabels(v), compartilha: app.compartilha, pulsa, emCasa: casaLimpa, brilha: id => G.hoverPaint(id), abre: a => app.go(a.c[0], a), olha: id => G.flyTo(C(id).ll, 2.6), solta: () => { G.select(null); G.mood({ clouds: .1, needles: 0 }); G.flyTo([G.view.lon, Math.max(-35, Math.min(45, G.view.lat))], wide() ? 3.3 : 3.6); },
    mostra: (id, certo) => { lift(id, certo ? '#3fbf83' : '#f0614f', { longe: 1.7 }); }, voa: x => { const id = x.c[0]; lift(id, x.k, { longe: 1.5, ms: 2100 }); G.offset(0, wide() ? -.12 : -.26); setTimeout(() => { if (Tv.ligada() && G.selected === id) { pulsa(x, 1.3); G.setArcs(x.c.filter(c => c !== id && D.byId[c]).slice(0, 5).map(c => arcOf(id, c, 1, 1, x.g[0]))); } }, 1500); } };
  Fio.init(ctx); Tv.init(ctx); Tempo.init(ctx); Jogo.init(ctx); document.body.dataset.modo = 'home';
  G.view.lon = -new Date().getTimezoneOffset() / 4 + (G.still ? 0 : 70); G.view.lat = 6; offs(false); scene(); if (!$('#boott').textContent.startsWith('Seu')) { $('#boot').classList.add('done'); setTimeout(() => $('#boot').remove(), 900); }
  const h = location.hash.slice(1).toUpperCase(); if (D.byId[h]) app.go(h); else G.flyTo([-new Date().getTimezoneOffset() / 4, 2], home().d, { ms: 3000 });
  addEventListener('hashchange', () => { const x = location.hash.slice(1).toUpperCase(); if (D.byId[x] && S.current()?.id !== x) app.go(x); });
  addEventListener('resize', () => { if (mode === 'home') offs(false); else if (S.current()) offs(true); });
  initAI(() => { if (S.current()?.type === 'country') S.refresh(); });
  listen(m => { clock(); if (m.type === 'world') { hot(); if (mode === 'home' || mode === 'world') scene(); S.refresh(); } });
  let pronto = false; const lote = () => { Fio.desenha(); clock(); if (!pronto && W.list.length > 5) { pronto = true; if (mode === 'home') offs(false); hot(); W.list.slice(0, 5).reverse().forEach((a, i) => setTimeout(() => casaLimpa() && pulsa(a, .9), 700 * i)); }
    if (S.current() && !$('#novas .faixa li')) S.refresh(); };
  start({ batch: lote, state: clock, item: a => { Fio.chegou(a); S.chegou(a); Tv.chegou(a); if (!casaLimpa() && mode !== 'tv' && mode !== 'jogo') pulsa(a, .8); clock(); } });
  window.__perigeu = { G, app, D, W, S };
})();
const PAR = { GF: 'FR', PM: 'FR', WF: 'FR', PF: 'FR', TF: 'FR', BL: 'FR', MF: 'FR', GU: 'US', MP: 'US', VI: 'US', AS: 'US', AW: 'NL', CW: 'NL', SX: 'NL', FO: 'DK', GG: 'GB', JE: 'GB', IM: 'GB', BM: 'GB', KY: 'GB', VG: 'GB', TC: 'GB', AI: 'GB', MS: 'GB', SH: 'GB', PN: 'GB', GS: 'GB', IO: 'GB', HM: 'AU', NF: 'AU', NU: 'NZ', CK: 'NZ', AX: 'FI' };
