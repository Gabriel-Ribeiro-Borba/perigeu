// Navegação do Perigeu: liga o globo, a folha de leitura, o fio ao vivo e as páginas.
import { createGlobe } from './globe.js';
import { D, temas as esperaTemas, boot, extra, listen, now } from './data.js';
import { I, NATIVAS, aplica, carrega, escolhe, t, tem } from './i18n.js';
import { M, calmo } from './meu.js';
import { W, emAlta, start, semeia } from './live.js';
import { T, comeca, varre } from './trad.js';
import { initAI } from './ai.js';
import * as F from './folha.js';
import * as Pais from './pais.js';
import * as Capa from './capa.js';
import * as Pag from './paginas.js';
import * as Hoje from './hoje.js';
import * as Checar from './checar.js';
import { prepara as prepararVoz } from './voz.js';
import * as Radar from './radar.js';
import * as Planeta from './planeta.js';
import * as Fio from './fio.js';
import * as Tv from './tv.js';
import * as Tempo from './tempo.js';
import * as Shot from './shot.js'; import * as Bolsa from './bolsa.js'; import * as Jornais from './jornais.js';
import * as Jogo from './jogos/central.js';
import * as Conexoes from './conexoes.js';
import * as Pesquisa from './pesquisa.js';
import * as Entenda from './entenda.js';
import * as Minha from './minha.js';
import * as Som from './tocador.js';
import { pacote } from './data.js';
import { vira } from './arquivo.js';
import { ED } from './topics.js';
import { cotas } from './mercados.js';
import { $, $$, C, HEX, ago, esc, flag, fold, img, kDe, lead, num, tag, title, topic, topicMin, tt } from './util.js';

let G = null, camada = null, modo = 'home'; const largo = () => innerWidth >= 1000, coluna = () => innerWidth >= 1120, SEM = !!M.cfg('lista');
const folhaW = () => F.el.classList.contains('larga') ? innerWidth : Math.min(1180, Math.max(600, innerWidth * .56));
const casa = () => !largo() ? { d: innerHeight < 500 ? 4.1 : 4.7, x: 0, y: innerHeight < 500 ? 0 : -.215 } : { d: 4.2, x: coluna() ? .1 : .2, y: .035 }; const emCasa = () => modo === 'home';

// de perto: quem fez as imagens (obrigatório e justo) e a escala do mapa
function credito(q) { const e = $('#credito'); e.hidden = !q; e.innerHTML = q === 'rua' ? `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">${t('mapa.corrigir')}</a>` : q ? `<a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOxCloudless</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX</a> (Contains modified Copernicus Sentinel data 2016) <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>` : ''; }
let ultR = '', expl = false; function regua(mpx) { const e = $('#regua'), x = modo === 'home' && G && G.view.d < (expl ? 2.2 : 1.9); if (x !== expl) { expl = x; document.body.classList.toggle('explora', x); if (x) G.offset(0, 0); else enquadra(false); } if (!mpx || F.el.hidden === false && !largo()) { if (!e.hidden) { e.hidden = true; ultR = ''; } return; } const alvo = mpx * 110, p = 10 ** Math.floor(Math.log10(alvo)), m = [5, 2, 1].find(k => k * p <= alvo) * p, s = m >= 1000 ? `${num(m / 1000)} km` : `${num(m)} m`, w = Math.round(m / mpx); if (ultR === s + w) return; ultR = s + w; e.hidden = false; e.innerHTML = `<i style="width:${w}px"></i>${s}`; }
// ---------- camadas do globo ----------
function pontos() { const m = new Map(), z = now(); for (const p of D.world.points) { if (camada && p.k !== camada) continue; const k = Math.round(p.p[0] / 1.2) + '|' + Math.round(p.p[1] / 1.2); let o = m.get(k); if (!o) m.set(k, o = { ll: [p.p[1], p.p[0]], n: 0, g: 0, p: 0, e: 0, c: 0, s: 0, v: 0 }); o.n++; o[p.k]++; if (z - p.d < 2700) o.fresh = 1; } return [...m.values()].sort((a, b) => b.n - a.n).map(o => ({ ...o, color: HEX[lead(o)] })); }
const escala = (o, hex) => { const mx = Math.log(1 + Math.max(...Object.values(o))), r = {}; for (const id in o) { const v = Math.log(1 + o[id]) / mx; if (v > .2) r[id] = [hex, .1 + .78 * ((v - .2) / .8) ** 1.5]; } return r; };
const calor = k => escala(Object.fromEntries(Object.entries(D.world.stats).map(([i, s]) => [i, s[k]])), HEX[k]);
const arco = (a, b, n, mx, g) => ({ a: C(a).ll, b: C(b).ll, w: Math.sqrt(n / mx), color: HEX[kDe(g)] });
function cena() { G.setPoints(pontos()); G.paint(camada ? calor(camada) : {}); G.setArcs([]); G.mood({ clouds: camada ? .2 : .85, needles: 1 }); }
const enquadra = aberta => { const h = casa(); const rtl = document.documentElement.dir === 'rtl', m = emCasa() && coluna() ? Math.max(300, Math.min(430, innerWidth * .22)) : 0, s = rtl ? -1 : 1; const q = emCasa() && largo() && $('#manchete') ? $('#manchete').offsetWidth + 24 : 0; G.margem = rtl ? q : m; G.margemE = rtl ? m : q; G.topo = $('#topo').offsetHeight + (largo() && emCasa() ? 44 : 4) + (I.google ? 57 : 0); if (!aberta) G.offset(h.x * s, h.y); else if (largo()) G.offset(-folhaW() / innerWidth / 2 * s, .02); else G.offset(0, -.325); };
function troca(m) { if (m === 'tv' || m === 'jogo') Som.fecha(); Tv.desliga(); Tempo.desliga(); Jogo.desliga(); Fio.limpa(); Planeta.limpa(); if (modo === 'hoje') Hoje.paraMusica(); if (modo === 'natureza' && m !== 'natureza') G.setPoints(pontos()); $('#tip').hidden = true; tiraMarcas(); modo = m; document.body.dataset.modo = m; G.piso = m === 'tv' ? .4 : 1; menu(); }
const endereco = h => { try { history.replaceState(null, '', location.href.split('#')[0] + (h ? '#' + h : '')); } catch {} };
function girar(d = 3.6) { G.select(null); G.setArcs([]); enquadra(true); G.flyTo([G.view.lon, G.view.lat * .6], d); }
function sobe(id, k, o = {}) { const ext = G.extent(id); G.spin(false); G.paint({}); G.select(id, HEX[k] || k); G.setArcs([]); G.mood({ dim: .5, clouds: .1, needles: .5 }); const c = C(id), i = G.liftInfo(), ll = i && c.id !== 'US' ? [(i.c[0] + c.ll[0]) / 2, (i.c[1] + c.ll[1]) / 2] : c.ll, z = Math.max(.5, Math.min(2.15, ext * .034 + .4)) * (largo() ? 1 : 1.5) * (o.longe || 1); G.flyTo(ll, 1 + z, { tilt: z < 1.6 ? .5 - z * .12 : .18, ms: o.ms }); }
function meio(a, b) { const R = Math.PI / 180, v = [a, b].map(([o, l]) => [Math.cos(l * R) * Math.sin(o * R), Math.sin(l * R), Math.cos(l * R) * Math.cos(o * R)]), m = v[0].map((x, i) => x + v[1][i]), n = Math.hypot(...m); if (n < .15) return; G.flyTo([Math.atan2(m[0], m[2]) / R, Math.asin(m[1] / n) / R], 1.75 + (2 - n) * 2.4); }
function centro(ids, d) { const v = ids.reduce((s, i) => { const [lo, la] = C(i).ll, a = lo * Math.PI / 180, q = la * Math.PI / 180; return [s[0] + Math.cos(q) * Math.sin(a), s[1] + Math.sin(q), s[2] + Math.cos(q) * Math.cos(a)]; }, [0, 0, 0]), r = Math.hypot(...v) / ids.length; G.flyTo([Math.atan2(v[0], v[2]) * 57.2958, Math.max(-30, Math.min(45, Math.asin(v[1] / Math.hypot(...v)) * 57.2958))], r > .93 ? d : 3.7); }

// ---------- páginas ----------
const PAG = {
  capa: () => { troca('capa'); Capa.capa(); girar(3.6); G.mood({ clouds: .85, needles: .8 }); },
  temas: x => { troca('temas'); Pag.temas(x); girar(); const v = x && D.world.tags?.[x]; G.mood({ clouds: .15, needles: v ? 0 : .8 }); G.paint(v ? escala(v.c, HEX[kDe(x)]) : {}); const l = v && Object.keys(v.c).find(i => D.byId[i]); if (l) G.flyTo(C(l).ll, 3.1); },
  hoje: () => { troca('hoje'); Hoje.pagina(); girar(3.6); }, checar: x => { troca('checar'); G.paint({}); Checar.pagina(x); girar(3.7); G.mood({ clouds: .3, needles: 0 }); },
  radar: x => { troca('radar'); G.paint({}); Radar.pagina(x); girar(3.6); G.mood({ clouds: .15, needles: 0 }); },
  natureza: x => { troca('natureza'); F.el.classList.remove('larga'); girar(3.4); G.paint({}); G.setPoints([]); G.mood({ clouds: .5, needles: 1 }); Planeta.abre(G, x).then(() => modo === 'natureza' && enquadra(true)); enquadra(true); },
  net: x => { troca('net'); Conexoes.pagina(x); girar(3.7); G.paint({}); G.mood({ clouds: .12, needles: 0, dim: .35 }); const l = D.world.rel.slice(0, 60); G.setArcs(l.map(r => arco(r.a, r.b, r.n, l[0].n, r.t[0]))); G.flyTo([18, 22], 3.7); },
  pesquisa: x => { troca('pesquisa'); Pesquisa.pagina(x); girar(3.6); G.paint({}); G.mood({ clouds: .3, needles: 0 }); }, entenda: x => { troca('entenda'); Entenda.pagina(x); girar(3.6); G.paint({}); G.mood({ clouds: .3, needles: 0 }); },
  bloc: x => { troca('bloc'); Pag.bloc(x); girar(); G.mood({ clouds: .12, needles: 0 }); const b = x && D.geo.blocById[x]; G.paint(b ? Object.fromEntries(b.c.map(i => [i, [HEX.p, .8]])) : {}); if (b) centro(b.c, 2.5); },
  comparar: x => { troca('comparar'); const [a, b] = Pag.comparar(x); girar(); G.mood({ clouds: .12, needles: 0 }); if (b) app.par(a, b); },
  shot: x => { troca('shot'); Shot.pagina(x); girar(3.1); G.mood({ clouds: .3, needles: 0 }); }, mercados: x => { troca('mercados'); Bolsa.pagina(x); girar(3.7); G.paint({}); G.mood({ clouds: .2, needles: 0 }); }, jornal: x => { troca('jornal'); Jornais.pagina(x); girar(3.7); G.paint({}); G.mood({ clouds: .3, needles: 0 }); },
  jogos: () => simples('jogos', Jogo.pagina), meu: x => { troca('meu'); Minha.pagina(x); girar(3.8); G.paint(Object.fromEntries(M.seguindo.map(i => [i, [HEX.e, .7]]))); G.mood({ clouds: .4, needles: 0 }); }, fontes: () => simples('fontes', Pag.fontes), ajustes: () => simples('ajustes', Pag.ajustes), sobre: () => simples('sobre', Pag.sobre), termos: () => simples('termos', Pag.termos), privacidade: () => simples('privacidade', Pag.privacidade), lista: () => simples('lista', Pag.lista), menu: () => simples('menu', Pag.menuTela),
  tv: x => { troca('tv'); F.fecha(); camada = null; G.spin(false); Tv.liga(x); },
  tempo: () => { palco('tempo'); G.mood({ clouds: .1, needles: 0 }); G.flyTo([G.view.lon, 14], largo() ? 3.3 : 3.6); G.spin(true); Tempo.liga(); },
  ...Object.fromEntries(['orbita', 'quiz', 'onde', 'grupos', 'palavra', 'maior', 'ordem', 'silhueta', 'lacuna', 'grafico', 'memoria', 'intruso'].map(k => [k, () => { palco('jogo'); G.paint({}); G.mood({ clouds: .2, needles: 0 }); G.spin(k !== 'onde' && k !== 'orbita'); Jogo.abre(k); }])),
  vivo: () => { if (largo()) return app.home(); troca('vivo'); F.fecha(); }, globo: () => app.home(),
};
// quando a página cobre o globo inteiro, ele para de ser desenhado
new MutationObserver(() => { const c = F.el.classList; G?.pause?.(!F.el.hidden && (c.contains('larga') || (!largo() && (c.contains('alta') || innerHeight < 500 || !['pais', 'natureza', 'net', 'bloc'].includes(modo))))); }).observe(F.el, { attributes: true, attributeFilter: ['class', 'hidden'] });
const simples = (m, f) => { troca(m); f(); girar(3.8); G.paint({}); G.mood({ clouds: .85, needles: .8 }); };
const palco = m => { troca(m); F.fecha(); G.select(null); G.setArcs([]); G.offset(largo() ? .14 : 0, largo() ? 0 : -.2); };
export const app = {
  home() { if (SEM) return app.vai('capa'); troca('home'); F.fecha(); G.select(null); G.spin(true); enquadra(false); cena(); G.flyTo([G.view.lon, G.view.lat * .5], casa().d); endereco(''); abertura(); },
  vai(id, x) { if (!PAG[id] && id !== 'gloss') return; if (SEM && ['onde', 'orbita', 'tempo', 'tv'].includes(id)) return; if (id === 'gloss') id = 'entenda'; if (['capa', 'temas', 'radar', 'hoje', 'mercados', 'meu', 'natureza'].includes(id) && D.world && !D.world.temasOk && !D.live) { const w = D.world; return esperaTemas.then(() => { w.temasOk = true; app.vai(id, x); }); } PAG[id](x); if (!['menu', 'vivo', 'globo'].includes(id)) endereco((id === 'tv' ? 'assistir' : id) + (x && typeof x === 'string' ? '/' + encodeURIComponent(x) : '')); },
  async pais(id, alvo) {
    if (!D.byId[id]) return; troca('pais'); const st = D.world.stats[id], k = st ? lead(st) : 'p'; F.el.classList.remove('larga'); endereco(id.toLowerCase()); const p = Pais.abre(id, alvo); enquadra(true); sobe(id, k);
    const d = await p; if (!d || modo !== 'pais' || F.ctx?.id !== id) return; const mx = d.rel[0]?.n || 1; G.setArcs(d.rel.slice(0, 7).map(r => arco(id, r.c, r.n, mx, r.t[0])));
  },
  historia(x) { if (!x) return; troca('historia'); Capa.historia(x); girar(3); G.mood({ clouds: .12, needles: 0 }); const cs = x.c.filter(i => D.byId[i]).slice(0, 6); G.paint(Object.fromEntries(cs.map((i, n) => [i, [HEX[x.k], n ? .45 : .85]]))); G.setArcs(cs.slice(1).map(c => arco(cs[0], c, 1, 1, x.g[0]))); if (cs[1]) meio(C(cs[0]).ll, C(cs[1]).ll); else if (cs[0]) G.flyTo(C(cs[0]).ll, 2.4); },
  par(a, b) { if (!b) return sobe(a, lead(D.world.stats[a])); const r = D.world.rel.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a)), g = r?.t[0] || 'diplomacia', h = HEX[kDe(g)]; if (modo !== 'pais') { G.paint({ [a]: [h, .8], [b]: [h, .8] }); G.setArcs([arco(a, b, 1, 1, g)]); } meio(C(a).ll, C(b).ll); },
  rota: h => endereco(h), copia: async s => { try { await navigator.clipboard.writeText(s); aviso(t('copiado')); } catch { aviso(t('copia.nao')); } },
  arco(a, b, g, voa) { const h = HEX[kDe(g || D.world.rel.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a))?.t[0] || 'diplomacia')]; G.paint({ [a]: [h, .8], [b]: [h, .8] }); G.setArcs([{ a: C(a).ll, b: C(b).ll, w: 1, color: h }]); if (voa && !largo()) F.el.classList.remove('alta'); meio(C(a).ll, C(b).ll); },
  pintar(m) { G.paint(Object.fromEntries(Object.entries(m).filter(([i]) => D.byId[i]))); }, olhar(ids, h) { const cs = ids.filter(i => D.byId[i]); if (!cs[0]) return; G.spin(false); G.paint(Object.fromEntries(cs.slice(0, 5).map((i, n) => [i, [h, n ? .4 : .85]]))); G.flyTo(C(cs[0]).ll, largo() ? 2.8 : 3.1, { ms: 1500 }); },
  calor(m, k) { const o = Object.fromEntries(Object.entries(m).filter(([i]) => D.byId[i])); if (!Object.keys(o).length) return G.paint({}); G.paint(escala(o, HEX[k])); const p = Object.entries(o).sort((a, b) => b[1] - a[1])[0][0]; G.flyTo(C(p).ll, 3.2); },
  voa(x) { if (!['capa', 'home', 'historia'].includes(modo)) return; const cs = x.c.filter(i => D.byId[i]); if (!cs[0]) return; G.spin(false); G.paint({ [cs[0]]: [HEX[x.k], .8] }); G.flyTo(C(cs[0]).ll, casa().d - .5, { ms: 1800 }); pulsa(x, 1.2); },
  mudou: () => linha(), procura: s => app.vai('pesquisa', s), aviso, alta: () => $('#folha').classList.add('alta'),
  async compartilha(s, hash) { const url = location.href.split('#')[0] + hash; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Perigeu', text: s, url }); await navigator.clipboard.writeText(`${s}\n${url}`); aviso(t('copiado')); } catch (e) { if (e?.name !== 'AbortError') aviso(url); } },
};
F.liga(app); let avT; function aviso(s) { const a = $('#aviso'); a.textContent = s; a.hidden = false; clearTimeout(avT); avT = setTimeout(() => a.hidden = true, 3600); }

// ---------- menus ----------
const MENU = ['capa', SEM ? 'lista' : 'globo', 'shot', 'hoje', 'temas', 'radar', 'mercados', 'natureza', ...(SEM ? [] : ['tv']), 'pesquisa', 'checar', 'jogos', 'meu', 'menu'], ABAS = ['capa', SEM ? 'lista' : 'globo', 'shot', 'vivo', 'pesquisa', 'menu'];
const atual = () => ({ home: 'globo', jogo: 'jogos' })[modo] || modo;
function menu() { document.title = modo === 'home' || !tem('n.' + modo) ? t('titulo.site') : `${t('n.' + modo)} | Perigeu`; const b = (k, c) => `<button data-vai="${k}" ${atual() === k ? 'aria-current="page"' : ''}>${t(c && tem(`n.${k}.c`) ? `n.${k}.c` : k === 'menu' && !c ? 'n.mais' : tem(`n.${k}.m`) ? `n.${k}.m` : 'n.' + k)}</button>`; $('#menu').innerHTML = MENU.map(k => b(k)).join(''); $('#abas').innerHTML = ABAS.map(k => b(k, 1)).join(''); legenda(); }
function legenda() { $('#legenda').innerHTML = `<div class="op" role="group" aria-label="${t('globo.mostra')}"><button data-k="" aria-pressed="${!camada}">${t('k.todas')}</button>${ED.map(k => `<button class="${k}" data-k="${k}" aria-pressed="${camada === k}">${topic(k)}</button>`).join('')}</div><p>${camada ? t('globo.calor', { k: topicMin(camada) }) : t('globo.legenda')}</p>`; }
document.addEventListener('click', e => { const b = e.target.closest('[data-vai]'); if (!b || !G) return; const k = b.dataset.vai; if (atual() === k && k !== 'capa') return app.home(); app.vai(k); });
$('#home').addEventListener('scroll', e => document.body.classList.toggle('rolou', e.target.scrollTop > 60), { passive: true, capture: true }); $('#volta').onclick = () => app.home();
$('#legenda').onclick = e => { const b = e.target.closest('button'); if (!b || !G) return; camada = b.dataset.k || null; cena(); legenda(); linha(); Fio.filtra(camada); };
$('#zoom').onclick = e => { const b = e.target.closest('button'); if (b) G?.zoom(+b.dataset.z); };
$('#marca').onclick = e => { e.preventDefault(); if (!G) return; camada = null; Fio.filtra(null); app.home(); }; $('#pular').onclick = e => { e.preventDefault(); if (G) app.vai('capa'); };

// ---------- tela inicial: manchete e linha de países ----------
let lider = '', marcas = []; const tiraMarcas = () => { marcas.forEach(f => f()); marcas = []; };
/** As principais do dia: a primeira em destaque, as outras numeradas embaixo e marcadas no globo. */
function abertura() {
  if (SEM || !D.world) return; const u0 = emAlta(), u = u0, l = [...(u ? [u] : []), ...Capa.destaques()].filter(x => !camada || x.k === camada).slice(0, 10), a = l[0], k = l.map(x => x.i + (x.n || '') + (x.r?.at || '')).join(); if (!a) return; if (lider === k) return marca(l); lider = k; l.forEach(x => F.reg.set(x.i, x));
  $('#manchete').className = a.k; $('#manchete').innerHTML = `<p class="chapeu">${a.ja ? t('urgente', { n: a.n }) : esc(C(a.c[0]).n)}</p><h1><button data-h="${esc(a.i)}" ${tt(a)}>${esc(title(a))}</button></h1><p class="res" data-tt="rs${esc(a.i)}" data-tl="${a.txt || a.r?.[I.l] ? I.l : a.r ? 'en' : I.l}">${esc(Capa.resumo(a))}</p><div class="ouvir"><button class="bt cheio" data-vai="shot">${t('sh.botao')}</button><button id="ouvir" class="bt">${t('vz.ouvir')}</button><button class="lk" data-vai="capa">${t('capa.titulo')}</button></div><h2 class="tdia">${t('home.dia')}<span class="setas"><button data-seta="-1" aria-label="${t('tv.anterior')}" disabled>‹</button><button data-seta="1" aria-label="${t('tv.proxima')}">›</button></span></h2><ol class="dia" start="2">${l.slice(1).map((x, i) => `<li class="${x.k}"><button data-h="${esc(x.i)}"><b aria-hidden="true">${i + 2}</b><span><span class="chapeu">${esc(C(x.c[0]).n)}</span><span ${tt(x)}>${esc(title(x))}</span></span></button></li>`).join('')}</ol>`; varre($('#manchete')); marca(l);
}
/** Janela baixa: vai tirando peças da abertura até ela não encostar nos filtros do topo. */
function cabe() { const m = $('#manchete'), g = $('#legenda'); if (!m || !largo() || modo !== 'home') return; m.classList.remove('aperta', 'aperta2'); for (const c of ['aperta', 'aperta2']) { if (m.getBoundingClientRect().top >= g.getBoundingClientRect().bottom + 6) return; m.classList.add(c); } }
addEventListener('resize', () => requestAnimationFrame(cabe)); document.fonts?.ready.then(() => setTimeout(cabe, 300));
function marca(l) { cabe(); enquadra(!F.el.hidden); tiraMarcas(); if (!emCasa() || !largo()) return; const us = new Set(), postos = [], livre = p => { for (const [x, y] of [[0, 0], [9, 0], [-9, 0], [0, 7], [0, -7], [9, 7], [-9, 7], [9, -7], [-9, -7], [18, 0], [-18, 0]]) { const q = [p[0] + x, p[1] + y]; if (postos.every(r => Math.abs(r[0] - q[0]) * Math.cos(q[1] / 57.3) > 7.5 || Math.abs(r[1] - q[1]) > 5.5)) { postos.push(q); return q; } } postos.push(p); return p; }; l.slice(0, 10).forEach((x, i) => { const c = x.c.find(c => D.byId[c] && !us.has(c)); if (!c) return; us.add(c); const e = document.createElement('button'); e.className = 'marcaN ' + x.k; e.textContent = i + 1; e.setAttribute('aria-label', `${C(c).n}: ${title(x)}`); e.tabIndex = -1; e.onclick = () => app.historia(x); document.body.append(e); marcas.push(G.pin(e, livre(C(c).ll))); }); }
const rolou = () => { const d = $('.dia'); if (!d) return; const x = Math.abs(d.scrollLeft), m = d.scrollWidth - d.clientWidth - 8; d.classList.toggle('fim', x >= m); $$('[data-seta]').forEach(b => b.disabled = +b.dataset.seta < 0 ? x < 8 : x >= m); }; $('#manchete').addEventListener('scroll', rolou, { capture: true, passive: true });
$('#manchete').onclick = e => { const st = e.target.closest('[data-seta]'); if (st) { const d = $('.dia'); return d.scrollBy({ left: d.clientWidth * .85 * st.dataset.seta * (I.dir === 'rtl' ? -1 : 1), behavior: M.cfg('movimento') ? 'auto' : 'smooth' }); } if (e.target.closest('#ouvir')) return Som.abre(); const b = e.target.closest('[data-h]'); if (b) app.historia(F.reg.get(b.dataset.h)); };
let cot = []; function linha() {
  const st = D.world.stats, seg = camada ? [] : M.seguindo.filter(i => D.byId[i]).slice(0, 6), l = Object.entries(st).filter(([id, s]) => D.byId[id] && !seg.includes(id) && s.n >= 45 && s.r >= 1.15 && (!camada || lead(s) === camada)).map(([id, s]) => [id, s, s.r * Math.log10(s.n)]).sort((a, b) => b[2] - a[2]).slice(0, 9);
  $('#linha').innerHTML = `${seg.length ? `<span>${t('seguindo.titulo')}</span>${seg.map(id => { const n = W.list.filter(a => a.c[0] === id && Date.now() / 1000 - a.d < 10800).length; return `<button data-id="${id}">${flag(id)}<b>${esc(C(id).n)}</b>${n ? `<small>${t('meu.n', { n })}</small>` : ''}</button>`; }).join('')}<i class="corte"></i>` : ''}<span title="${t('alta.d')}">${t('alta')}</span>${l.map(([id, s]) => `<button data-id="${id}">${flag(id)}<b>${esc(C(id).n)}</b><small>${t('alta.x', { x: num(s.r, 1) })}</small></button>`).join('')}${cot.length ? `<i class="corte"></i>${cot.map(x => `<span class="cota">${t(x.k)} <b>${x.v}</b>${x.p != null ? `<small class="${x.p >= 0 ? 'sobe' : 'desce'}">${x.p >= 0 ? '+' : '−'}${num(Math.abs(x.p), 1)}%</small>` : ''}</span>`).join('')}` : ''}`;
}
$('#linha').onclick = e => { const b = e.target.closest('button'); if (b) app.pais(b.dataset.id); };
$('#linha').addEventListener('wheel', e => { if (!e.deltaX && e.deltaY) { e.currentTarget.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

// ---------- busca de países e notícias ----------
{ const q = $('#q'), ul = $('#qlist'); let l = [], at = 0, base = null;
  const put = () => { let sep = ''; ul.innerHTML = l.map((x, i) => { const h = x.tudo ? sep : t(x.u ? 'busca.noticias' : 'busca.paises'), s = h !== sep && l.some(y => y.u) ? `<li class="sep" aria-hidden="true">${sep = h}</li>` : ''; return s + (x.tudo ? `<li role="option" class="tudo" data-n="${i}" aria-selected="${i === at}">${t('busca.tudo', { q: `<b>${esc(x.tudo)}</b>` })}</li>` : x.u ? `<li role="option" class="nt" data-n="${i}" aria-selected="${i === at}">${flag(x.c)}<span ${tt(x)}>${esc(title(x))}</span><small>${esc(x.s)}, ${ago(x.d)}</small></li>` : `<li role="option" data-n="${i}" aria-selected="${i === at}">${flag(x.id)}${esc(x.n)}<small>${D.world.stats[x.id] ? t('hoje', { n: num(D.world.stats[x.id].n) }) : ''}</small></li>`); }).join(''); ul.hidden = !l.length; q.setAttribute('aria-expanded', !!l.length); varre(ul); };
  const run = () => { if (!D.world) return; const f = fold(q.value.trim()); at = 0; const ps = f ? D.geo.list.map(c => { const a = [c.n, c.pt, c.en, c.es, c.cap].map(x => fold(x || '')); return [c, a[0].startsWith(f) ? 0 : a.some(x => x.startsWith(f)) ? 1 : a.some(x => x.includes(f)) ? 2 : 9]; }).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || (D.world.stats[b[0].id]?.n || 0) - (D.world.stats[a[0].id]?.n || 0)).slice(0, 5).map(x => x[0]) : Object.entries(D.world.stats).sort((a, b) => b[1].n - a[1].n).filter(x => D.byId[x[0]]).slice(0, 7).map(x => C(x[0]));
    const ws = f.split(/\s+/).filter(w => w.length > 1), ns = f.length > 2 ? [...W.list.map(a => ({ ...a, c: a.c[0] })), ...(base || [])].filter(a => { const s = a.f ||= fold(title(a) + ' ' + a.t); return ws.every(w => s.includes(w)); }).slice(0, 9) : []; l = [...ps, ...ns]; if (f.length > 2) l.push({ tudo: q.value.trim() }); put(); if (f.length > 1 && !base) { base = []; extra('arquivo').then(async i => { for (const [k] of i.slice(0, 3)) base.push(...(await pacote('b', k)).map(vira).map(a => ({ ...a, c: a.c[0] }))); run(); }).catch(() => {}); } };
  const pega = x => { q.value = ''; l = []; put(); q.blur(); if (x.tudo) app.vai('pesquisa', x.tudo); else if (x.u) app.pais(x.c, W.byId.get(x.i) || { ...x, c: [x.c], g: x.g || [{ g: 'diplomacia', p: 'governo', e: 'emprego' }[x.k]] }); else app.pais(x.id); };
  q.oninput = q.onfocus = run; q.onblur = () => setTimeout(() => { l = []; put(); }, 180); q.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; put(); } else if (e.key === 'Enter' && l[at]) pega(l[at]); else if (e.key === 'Escape') { l = []; put(); q.blur(); } }; ul.onpointerdown = e => { const li = e.target.closest('[data-n]'); if (li) { e.preventDefault(); pega(l[+li.dataset.n]); } }; }
addEventListener('keydown', e => {
  if (!G || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement; if (e.key === 'Escape') return a !== $('#q') && app.home(); if (/INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  if (e.key === '?') { e.preventDefault(); Pag.atalhos(); } else if (e.key === '/') { e.preventDefault(); $('#q').focus(); } else if (e.key === '+' || e.key === '=') G.zoom(.75); else if (e.key === '-') G.zoom(1.33);
  else if (a === document.body || a.id === 'globe') { const s = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (s) { e.preventDefault(); G.spin(false); G.flyTo([G.view.lon + s[0], Math.max(-75, Math.min(75, G.view.lat + s[1]))], undefined, { ms: 350 }); } else { const k = Pag.TECLAS[e.key.toLowerCase()]; if (k) app.vai(k); } }
});

// ---------- início ----------
const fail = m => { $('#boott').textContent = m; };
/** Só mexe no texto quando ele muda de verdade, para não desfazer a tradução do Google. */
const escreve = (e, s) => { if ((e._t ??= e.textContent) !== s) e.textContent = e._t = s; };
function relogio() { if (!D.world) return; const vivo = W.on && W.last; $('#estado').classList.toggle('on', !!vivo); escreve($('#estado span'), vivo ? t('vivo.status', { t: ago(W.last) }) + (W.jornais && largo() ? ', ' + t('vivo.jornais', { n: W.jornais }) : '') : D.auto ? t('atualizado', { t: ago(D.world.gen) }) : t('edicao', { t: new Date(D.world.gen * 1000).toLocaleString(I.loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })); $$('[data-ago]').forEach(e => escreve(e, ago(+e.dataset.ago))); Fio.conta(); }
const dicaEl = $('#tip');
function passa(id, x, y) { if (!id || expl || modo === 'tv' || modo === 'jogo' || modo === 'natureza') { dicaEl.hidden = true; return; } if (dicaEl.dataset.id !== id) { const s = D.world.stats[id], st = W.list.find(a => a.c[0] === id) || D.world.stories.find(z => z.c[0] === id); dicaEl.dataset.id = id; dicaEl.innerHTML = `<strong>${flag(id)}${esc(C(id).n)}</strong>${s ? `${t('tip.n', { n: num(s.n) })}, ${esc(tag(s.t[0]))}` : t('tip.pouco')}${st ? `<em ${tt(st)}>${esc(title(st).slice(0, 130))}</em>` : ''}`; varre(dicaEl); } dicaEl.hidden = false; const w = dicaEl.offsetWidth, h = dicaEl.offsetHeight; dicaEl.style.left = (x + 18 + w > innerWidth ? x - w - 14 : x + 18) + 'px'; dicaEl.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 14)) + 'px'; }
const pulsa = (a, f = 1) => a.c.slice(0, 2).forEach((c, i) => D.byId[c] && G?.pulse(C(c).ll, HEX[a.k], i ? f * .6 : f));
function avisa(a) { const id = a.c.slice(0, 2).find(c => M.seguindo.includes(c)); if (!id || !M.cfg('avisos') || !document.hidden || Notification?.permission !== 'granted') return; const n = new Notification(t('aviso.pais', { x: C(id).n }), { body: title(a), tag: id, icon: 'assets/icone-192.png' }); n.onclick = () => { focus(); app.pais(id, a); n.close(); }; }
const nulo = () => new Proxy({ view: { lon: 0, lat: 0 }, still: true, extent: () => 10, liftInfo: () => null, pin: el => { el.remove(); return () => {}; } }, { get: (o, k) => o[k] ?? (() => {}) });
// #tv seria Tuvalu, então a página Assistir usa #assistir
function rota() { let [a, ...b] = decodeURIComponent(location.hash.slice(1)).split('/'); b = b.join('/'); if (a === 'assistir') a = ' tv'; if (D.byId[a.toUpperCase()]) { app.pais(a.toUpperCase()); return true; } a = a.trim(); if (a === 'gloss') a = 'entenda'; if (PAG[a]) { app.vai(a, b); return true; } return false; }
(async () => {
  let ligaIdioma; const trad = I.google, dados = boot(new Promise(r => ligaIdioma = r)); dados.catch(() => {}); const pedido = new URLSearchParams(location.search).get('l'); if (NATIVAS[pedido] && !trad) M.set('idioma', pedido); await carrega(trad ? 'en' : escolhe(pedido || M.cfg('idioma'))); ligaIdioma(trad || M.cfg('orig') ? '' : I.l); aplica(); $('#bidioma').textContent = trad ? '文A' : I.l.toUpperCase(); $('#bidioma').setAttribute('aria-label', `${trad ? '文A' : I.l.toUpperCase()}, ${t('aj.idioma')}: ${NATIVAS[I.l]}`); $('#data').textContent = new Date().toLocaleDateString(I.loc, { weekday: 'long', day: 'numeric', month: 'long' }); document.title = t('titulo.site'); document.body.classList.toggle('semglobo', SEM); T.on ||= false;
  if (trad) { document.body.classList.add('google'); for (let i = 0; i < 50 && !/translated-/.test(document.documentElement.className); i++) await new Promise(r => setTimeout(r, 100)); if (/translated-rtl/.test(document.documentElement.className)) document.documentElement.dir = 'rtl'; }
  try { await dados; await nomes(); } catch (e) { console.error(e); return fail(t('erro.dados')); }
  setInterval(relogio, 10000); menu(); linha(); relogio(); if (!trad) comeca(); setTimeout(prepararVoz, 2500);
  let erro = false; if (SEM) G = nulo(); else try { G = await createGlobe({ canvas: $('#globe'), labelsEl: $('#labels'), onHover: passa, onPick: (id, ll) => { if (modo === 'jogo') return Jogo.clicou(id, ll); if (modo === 'natureza' && Planeta.clicou(id, ll)) return; if (id) app.pais(id); else if (modo !== 'home' && modo !== 'natureza') app.home(); }, onProgress: p => $('#orb').style.width = p * 100 + '%', lowPower: innerWidth < 700 || (navigator.deviceMemory || 8) < 4 || !!M.cfg('dados'), calma: calmo(), leve: !!M.cfg('leve'), credito, regua }); }
  catch (e) { console.error(e); erro = true; aviso(t('erro.globo')); G = nulo(); }
  const centros = {}; for (const c of D.geo.list) centros[c.id] = { ll: c.ll, small: !c.area || c.area < 24000 };
  G.setIds(D.geo.ids); G.setCenters(centros, id => D.byId[id] ? id : PAR[id] || id);
  const st = D.world.stats, quentes = new Set(Object.entries(st).filter(x => x[1].r > 1.5 && x[1].n > 60).map(x => x[0]));
  G.setLabels([...[['atl', -38, 28], ['atl', -14, -26], ['pac', -150, 12], ['pac', 172, -30], ['ind', 78, -20], ['art', 0, 84], ['aus', 60, -60]].map(([k, lo, la]) => ({ id: '', t: t('oc.' + k), ll: [lo, la], cls: 'oceano' })), ...D.geo.list.filter(c => c.id !== 'AQ').map(c => ({ id: c.id, t: c.n.length > 20 ? c.n.replace('República Democrática', 'R. D.') : c.n, ll: c.ll, hot: quentes.has(c.id), z: Math.sqrt(c.area || 1) * .02 + Math.log2(1 + (st[c.id]?.n || 0)) * 6 })).sort((a, b) => b.z - a.z).slice(0, 130)]);
  const ctx = { get G() { return G; }, aviso, casa: () => app.home(), pais: id => app.pais(id), calmo: G.still, pinta: m => G.paint(m), prende: (el, ll) => G.pin(el, ll), nomes: v => G.showLabels(v), compartilha: app.compartilha, pulsa, emCasa, brilha: id => G.hoverPaint(id), abre: a => app.pais(a.c[0], a), olha: id => G.flyTo(C(id).ll, 2.6), vai: app.vai, solta: () => { G.select(null); G.mood({ clouds: .08, needles: 0 }); G.flyTo([G.view.lon, Math.max(-35, Math.min(45, G.view.lat))], largo() ? 3.3 : 3.6); },
    mostra: (id, certo) => sobe(id, certo ? '#3fa877' : '#dc5268', { longe: 1.7 }), voa: x => { const id = x.c[0]; sobe(id, x.k, { longe: 1.5, ms: 2100 }); G.offset(0, largo() ? -.12 : -.26); setTimeout(() => { if (Tv.ligada() && G.selected === id) { pulsa(x, 1.3); G.setArcs(x.c.filter(c => c !== id && D.byId[c]).slice(0, 5).map(c => arco(id, c, 1, 1, x.g[0]))); } }, 1500); } };
  Fio.init(ctx); Tv.init(ctx); Tempo.init(ctx); Jogo.init(ctx); G.view.lon = -new Date().getTimezoneOffset() / 4 + (G.still ? 0 : 70); G.view.lat = 6; enquadra(false); cena(); $('#boot').classList.add('done'); setTimeout(() => $('#boot').remove(), 900);
  if (!SEM) abertura(); if (!rota()) { if (SEM || erro) app.vai('capa'); else G.flyTo([-new Date().getTimezoneOffset() / 4, 4], casa().d, { ms: 3000 }); }
  addEventListener('hashchange', rota); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (modo === 'home') { enquadra(false); } else if (F.ctx) enquadra(true); }, 120); });
  initAI(() => Pais.desenha(true)); const cota = () => cotas().then(x => { cot = x; linha(); }); cota(); setInterval(() => !document.hidden && cota(), 90000);
  listen(m => { relogio(); if (m.type === 'world') { semeia(); linha(); abertura(); if (modo === 'home') cena(); Pais.renova(); } });
  let pronto = false; const lote = () => { Fio.desenha(); relogio(); if (!pronto && W.list.length > 5) { pronto = true; if (modo === 'home') enquadra(false); linha(); W.list.slice(0, 5).reverse().forEach((a, i) => setTimeout(() => emCasa() && pulsa(a, .9), 700 * i)); } if (modo === 'home') abertura(); if (F.ctx?.tipo === 'pais' && !$('#novas .fita li')) Pais.renova(); if (F.ctx?.tipo === 'capa') Capa.agora(); };
  start({ batch: lote, state: relogio, item: a => { Fio.chegou(a); F.chegou(a); Tv.chegou(a); avisa(a); if (modo === 'home') abertura(); else if (modo !== 'tv' && modo !== 'jogo') pulsa(a, .8); relogio(); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !trad) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__perigeu = { G, app, D, W, F };
})();
/** Fora do português, os nomes de países e capitais vêm do navegador e de i18n/capitais.json. */
async function nomes() { if (I.l === 'pt') return; const n = new Intl.DisplayNames([I.loc], { type: 'region' }), cap = await fetch('i18n/capitais.json').then(r => r.json()).catch(() => ({})); for (const c of D.geo.list) { c.pt = c.n; try { c.n = n.of(c.id) || c.en; } catch { c.n = c.en; } if (c.n === c.id) c.n = c.en; c.cap = cap[I.l]?.[c.id] || cap.en?.[c.id] || c.cap; } }
const PAR = { GF: 'FR', PM: 'FR', WF: 'FR', PF: 'FR', TF: 'FR', BL: 'FR', MF: 'FR', GU: 'US', MP: 'US', VI: 'US', AS: 'US', AW: 'NL', CW: 'NL', SX: 'NL', FO: 'DK', GG: 'GB', JE: 'GB', IM: 'GB', BM: 'GB', KY: 'GB', VG: 'GB', TC: 'GB', AI: 'GB', MS: 'GB', SH: 'GB', PN: 'GB', GS: 'GB', IO: 'GB', HM: 'AU', NF: 'AU', NU: 'NZ', CK: 'NZ', AX: 'FI' };
