// Base dos jogos: edição de 12 horas (igual para todo mundo), sorteio com semente, pontos, níveis, medalhas e sons.
import { D, extra, TR } from '../data.js'; import { I, t } from '../i18n.js'; import { M } from '../meu.js'; import { W } from '../live.js'; import { $, C, esc, leio, num } from '../util.js';
export const TURNO = 432e5, edicao = () => Math.floor(Date.now() / TURNO), proxima = () => (edicao() + 1) * TURNO - Date.now();
/** Sorteio com semente: na mesma edição, todos recebem o mesmo desafio. */
/** Rodízio: tira n itens de uma lista fixa sem repetir nenhum até ela acabar. Cada edição pega o trecho seguinte; quando a lista termina, embaralha de novo. */
export function gira(nome, lista, n, chave = x => x.id ?? x) {
  const l = [...lista].sort((a, b) => String(chave(a)) < String(chave(b)) ? -1 : 1), T = l.length; if (T <= n) return semente(nome + edicao()).mix(l); const porVolta = Math.floor(T / n), e = edicao(), volta = Math.floor(e / porVolta), k = e % porVolta, m = v => semente(`${nome}|${v}`).mix(l); const o = m(volta).slice(k * n, k * n + n);
  if (k === 0) { const antes = new Set(m(volta - 1).slice((porVolta - 1) * n, porVolta * n).map(chave)); if (o.some(x => antes.has(chave(x)))) return m(volta).filter(x => !antes.has(chave(x))).slice(0, n); } return o;
}
const semente = s => sorte(s, 1);
export function sorte(nome, fixa) { let h = 2166136261; for (const c of fixa ? nome : `${edicao()}|${nome}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = () => { h = (h + 0x6d2b79f5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; r.mix = a => a.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); r.um = a => a[Math.floor(r() * a.length)]; return r; }
/** Material da edição (data/jogos.json, congelado pelo robô a cada 12 h). Sem ele, usa as notícias do momento. */
export async function material() { let j = null; try { j = await extra('jogos'); } catch {} if (!j) { const l = [...D.world.stories, ...D.world.live, ...Object.values(D.world.tags || {}).flatMap(x => x.a)]; j = { ed: edicao(), man: l.filter(a => a.c.length === 1).map(a => ({ t: a.t, l: a.l, c: a.c[0], u: a.u || a.a?.[0]?.u, s: a.s || a.a?.[0]?.s, d: a.d || a.d1 })), st: Object.fromEntries(Object.entries(D.world.stats).map(([i, s]) => [i, s.n])), tg: Object.fromEntries(Object.entries(D.world.tags || {}).map(([k, v]) => [k, Object.keys(v.c).slice(0, 10)])), lin: [] }; } const meu = a => a.l !== I.l && a.i && TR.has(a.i) ? { ...a, t: TR.get(a.i), l: I.l } : a; j.lin = (j.lin || []).map(meu); const m = j.man.map(meu).filter(a => D.byId[a.c]); j.meus = m.filter(a => a.l === I.l).length > 11 ? m.filter(a => a.l === I.l) : m.filter(a => leio(a)); return j; }
// ---------- pontuação ----------
const NIV = [0, 150, 400, 800, 1400, 2300, 3600, 5400, 8000, 12000, 16500, 22000, 28500, 36000, 45000];
export const nivel = (xp = M.jogos.xp) => { let n = 0; while (n < NIV.length - 1 && xp >= NIV[n + 1]) n++; return { n: n + 1, nome: t('jg.niveis').split('|')[n], de: NIV[n], ate: NIV[n + 1] || NIV[n], xp }; };
export const JOGOS = ['orbita', 'quiz', 'grupos', 'onde', 'palavra', 'maior', 'ordem', 'silhueta', 'lacuna', 'grafico', 'memoria', 'intruso'];
const tot = k => M.jogos.tot?.[k] || 0, REGS = ['Américas', 'Europa', 'África', 'Ásia', 'Oceania'], soma = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
/** Conquistas: [código, símbolo, quanto já tem, quanto precisa]. As de fim 1 com valor nulo só saem na hora do jogo. */
export const CONQ = [
  ['primeiro', 'I', () => soma(M.jogos.vezes), 1], ['dez', 'X', () => soma(M.jogos.vezes), 10], ['cinquenta', 'L', () => soma(M.jogos.vezes), 50], ['duzentas', 'CC', () => soma(M.jogos.vezes), 200],
  ['completa', 'V', null, 1], ['todos', '∞', () => Object.keys(M.jogos.vezes).length, JOGOS.length], ['cem', 'C', null, 1], ['cem5', 'C⁵', () => tot('cem'), 5], ['cem25', 'C²⁵', () => tot('cem'), 25], ['orbita500', '★', null, 1],
  ['seq3', '3', () => M.jogos.seq, 3], ['seq7', '7', () => M.jogos.seq, 7], ['seq30', '30', () => M.jogos.seq, 30], ['nivel5', 'N5', () => nivel().n, 5], ['nivel10', 'N10', () => nivel().n, 10], ['nivel15', 'N15', () => nivel().n, 15],
  ['mis3', 'M', () => tot('missao'), 3], ['mis15', 'M+', () => tot('missao'), 15], ['mis60', 'M!', () => tot('missao'), 60], ['dobro5', '×2', () => tot('destaque'), 5],
  ['pais10', '10', () => Object.keys(M.visitados).length, 10], ['pais50', '50', () => Object.keys(M.visitados).length, 50], ['pais100', '100', () => Object.keys(M.visitados).length, 100], ['pais200', '200', () => Object.keys(M.visitados).length, 200], ['volta', '◯', () => REGS.filter(r => Object.keys(M.visitados).some(i => D.byId[i]?.reg === r)).length, 5],
  ['shot1', 'S', () => tot('shot'), 1], ['shot10', 'S+', () => tot('shot'), 10], ['shot50', 'S!', () => tot('shot'), 50], ['segue5', '✓', () => M.seguindo.length + M.lig('ass').length + M.lig('jor').length + M.temas.length, 5], ['salva10', '▣', () => M.salvas.length, 10], ['bolsa5', '$', () => tot('mercado'), 5], ['coruja', '☾', null, 1],
], MEDALHAS = CONQ.map(c => c[0]);
/** Entrega as conquistas que já foram alcançadas; devolve as novas. */
export function confere() { const j = M.jogos, nova = []; for (const [k, , f, n] of CONQ) if (f && !j.med.includes(k) && f() >= n) { j.med.push(k); nova.push(k); } if (nova.length) M.gravaJogos(); return nova; }
// ---------- missões da edição ----------
const MIS = { shot: 1, pais: 3, jogo: 3, destaque: 1, oitenta: 1, mercado: 1, pesquisa: 1, segue: 1, salva: 1, conexao: 2 };
/** Três missões por edição, iguais para todos; cada uma vale 40 pontos. */
export function missoes() { M.fez('_', 0); const j = M.jogos; return sorte('missoes').mix(Object.keys(MIS)).slice(0, 3).map(k => ({ k, n: MIS[k], f: Math.min(MIS[k], j.fez?.[k] || 0), ok: (j.mis || []).includes(k) })); }
let ocupado = false; export function vigia(aviso) { M.aoFazer = () => { if (ocupado) return; ocupado = true; try { const j = M.jogos, antes = nivel(); for (const m of missoes()) if (!m.ok && m.f >= m.n) { (j.mis ||= []).push(m.k); j.xp += 40; (j.tot ||= {}).missao = (j.tot.missao || 0) + 1; M.gravaJogos(); aviso(`${t('ms.feita')} ${t('ms.' + m.k)}. +40`); som('nivel'); } const n = confere(); if (n.length) aviso(t('jg.medalha', { x: t('jg.med.' + n[0]) })); const d = nivel(); if (d.n > antes.n) aviso(t('jg.subiu', { x: d.nome })); } finally { ocupado = false; } }; }
export const hoje = () => { const j = M.jogos, e = String(edicao()); if (j.ed !== e) { j.ed = e; j.feito = {}; M.gravaJogos(); } return j; };
/** Os jogos de hoje: Órbita, sempre em um modo diferente, e mais cinco. Um deles é o destaque, que vale o dobro. Os outros voltam nas próximas edições.
 * serve: o que funciona neste idioma e aparelho; tem: o que tem material nesta edição (se faltar, o seguinte entra no lugar, sem mexer nos demais). */
export function daEdicao(serve = () => true, tem = () => true) { const l = JOGOS.slice(1).filter(serve), k = edicao() % l.length, r = [...l.slice(k), ...l.slice(0, k)]; const p = [r[0], r[2], r[3], r[5], r[7], r[8]].filter(Boolean).slice(0, 5), v = [...p, ...r.filter(x => !p.includes(x))].filter(tem).slice(0, 5); return { destaque: v[0], lista: ['orbita', ...v].filter(serve), depois: r.filter(x => !v.includes(x)) }; }
export const DOBRO = { k: null }; // preenchido pela central
/** Registra um resultado de 0 a 100. Na mesma edição só vale a melhora sobre o que já fez. */
export function registra(jogo, pts) {
  const j = hoje(), antes = nivel(), melhor = j.feito[jogo] ?? -1, ganho = Math.max(0, pts - Math.max(0, melhor)) * (DOBRO.k === jogo ? 2 : 1); j.feito[jogo] = Math.max(melhor, pts); j.xp += ganho; j.vezes[jogo] = (j.vezes[jogo] || 0) + 1; const rec = pts > M.rec(jogo); if (rec) M.setRec(jogo, pts);
  const d = new Date(), dia = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); if (j.ult !== dia) { j.seq = j.ult === dia - 1 ? j.seq + 1 : 1; j.ult = dia; }
  for (const [k, v] of [['jogo', 1], ['cem', pts >= 100], ['oitenta', pts >= 80], ['destaque', DOBRO.k === jogo]]) if (v) M.fez(k); const feitos = Object.keys(j.feito).length, nova = [], ganha = (k, v) => { if (v && !j.med.includes(k)) { j.med.push(k); nova.push(k); } }; ganha('completa', feitos >= 5); ganha('cem', pts >= 100); ganha('orbita500', jogo === 'orbita' && pts >= 80); ganha('coruja', d.getHours() < 5); nova.push(...confere()); M.gravaJogos();
  const dep = nivel(); return { ganho, rec, nova, subiu: dep.n > antes.n ? dep : null };
}
// ---------- passar para a próxima ----------
let relogioJ; /** Mostra a resposta por um instante e segue sozinho: mais tempo quando errou, para dar tempo de ler a certa. O botão adianta; quem prefere ir no próprio ritmo desliga nos Ajustes. */
export function avanca(f, certo) { clearTimeout(relogioJ); const b = $('#jn'); let foi = false; const vai = () => { if (foi || !b.isConnected) return; foi = true; clearTimeout(relogioJ); f(); }; b.onclick = vai; b.focus({ preventScroll: true }); if (M.cfg('jogoman')) return; const ms = certo ? 1300 : 2800; b.style.setProperty('--ms', ms + 'ms'); b.classList.add('conta'); relogioJ = setTimeout(vai, ms); }
// ---------- sons ----------
let ac; export function som(tipo) { if (M.cfg('mudo')) return; try { ac ||= new AudioContext(); const S = { certo: [[523, 0, .09], [784, .08, .16]], errado: [[196, 0, .16], [147, .1, .2]], toque: [[440, 0, .04]], pega: [[880, 0, .06], [1175, .05, .09]], nivel: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1047, .3, .28]], bate: [[90, 0, .22]], fim: [[392, 0, .14], [330, .14, .14], [262, .28, .3]] }[tipo] || []; for (const [f, q, d] of S) { const o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + q; o.type = tipo === 'bate' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, z); g.gain.exponentialRampToValueAtTime(.09, z + .012); g.gain.exponentialRampToValueAtTime(.0001, z + d); o.connect(g).connect(ac.destination); o.start(z); o.stop(z + d + .03); } } catch {} }
// ---------- cartão ----------
export const el = $('#palco');
export function tela(ctx, nome, corpo, info = '') { el.hidden = false; el.className = 'jogo j-' + nome; el.innerHTML = `<div class="cima"><b>${t('jogos.' + nome)}</b>${info}<button id="jx">${t('tv.sair')}</button></div>${corpo}`; $('#jx').onclick = () => ctx.vai('jogos'); }
export function resultado(ctx, nome, pts, { txt = '', extra: ex = '', grade = '', refaz } = {}) {
  pts = Math.max(0, Math.min(100, Math.round(pts))); const r = registra(nome, pts), n = nivel(); som(r.subiu ? 'nivel' : pts >= 50 ? 'certo' : 'fim'); ctx.nomes(true);
  tela(ctx, nome, `<h2 tabindex="-1">${t('jogo.final', { n: pts, t: 100 })}</h2>${txt ? `<p>${txt}</p>` : ''}<p class="ganho">${r.ganho ? t('jg.ganho', { n: r.ganho }) : t('jg.semganho')}${r.rec ? ` ${t('jogo.recorde')}` : ''}</p><div class="escala"><i style="width:${n.ate > n.de ? (n.xp - n.de) / (n.ate - n.de) * 100 : 100}%"></i></div><p class="small">${t('jg.nivel', { n: n.n, x: esc(n.nome) })}, ${num(n.xp)} ${t('jg.xp')}</p>${r.subiu ? `<p class="subiu">${t('jg.subiu', { x: esc(r.subiu.nome) })}</p>` : ''}${r.nova.map(k => `<p class="subiu">${t('jg.medalha', { x: t('jg.med.' + k) })}</p>`).join('')}${ex}<div class="ctl"><button class="bt cheio" id="jp">${t('jg.outros')}</button>${refaz ? `<button class="bt" id="jr">${t('jogo.denovo')}</button>` : ''}<button class="bt" id="js">${t('compartilhar')}</button></div>`);
  $('#jp').onclick = () => ctx.vai('jogos'); if (refaz) $('#jr').onclick = refaz; $('#js').onclick = () => ctx.compartilha(`Perigeu, ${t('jogos.' + nome)}: ${pts}/100${grade ? '\n' + grade : ''}`, '#jogos'); $('h2', el).focus({ preventScroll: true });
}
export { C, D, I, M, W, t };
