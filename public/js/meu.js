// O que fica guardado neste navegador: países visitados e seguidos, notícias salvas e ajustes.
const WEB = typeof document !== 'undefined', K = 'perigeu:1'; let S; try { S = JSON.parse(localStorage.getItem(K)); } catch {} S = { v: {}, seg: [], salvo: [], temas: [], cfg: {}, ...(S && typeof S === 'object' ? S : {}) }; S.cfg ||= {};
const put = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch {} };
export const M = {
  get visitados() { return S.v; }, get seguindo() { return S.seg; }, get salvas() { return S.salvo; }, get trad() { return !!S.trad; }, get tradEscolhida() { return 'trad' in S; }, set trad(v) { S.trad = v; put(); },
  rec: j => (S.rec2 ||= {})[j] || 0, setRec(j, v) { (S.rec2 ||= {})[j] = v; put(); },
  cfg: k => S.cfg[k], set(k, v) { S.cfg[k] = v; put(); veste(); }, apaga() { try { localStorage.removeItem(K); } catch {} S = { v: {}, seg: [], salvo: [], temas: [], cfg: {} }; veste(); },
  get temas() { return S.temas ||= []; }, segueTema(x) { if (!x) return false; const i = S.temas.indexOf(x); i < 0 ? S.temas.unshift(x) : S.temas.splice(i, 1); S.temas.length = Math.min(30, S.temas.length); put(); return i < 0; },
  /** O que a pessoa segue além de países e pesquisas: assuntos (ass) e jornais (jor). */
  lig: k => S[k] ||= [], alterna(k, x) { const l = S[k] ||= [], i = l.indexOf(x); i < 0 ? l.unshift(x) : l.splice(i, 1); l.length = Math.min(120, l.length); put(); return i < 0; },
  /** Anota uma ação, para as missões e as conquistas. Zera a parte da edição a cada 12 h. */
  fez(k, n = 1) { const j = M.jogos, e = String(Math.floor(Date.now() / 432e5)); if (j.edf !== e) { j.edf = e; j.fez = {}; j.mis = []; } (j.fez ||= {})[k] = (j.fez[k] || 0) + n; (j.tot ||= {})[k] = (j.tot[k] || 0) + n; put(); M.aoFazer?.(k); },
  /** Jogos: pontos, sequência de dias, medalhas e o que já foi jogado nesta edição. */
  get jogos() { return S.jogos ||= { xp: 0, seq: 0, ult: 0, med: [], ed: '', feito: {}, vezes: {} }; }, gravaJogos() { put(); },
  visita(id) { S.v[id] ||= Math.round(Date.now() / 1000); put(); M.fez('pais'); },
  segue(id) { M.fez('segue'); const i = S.seg.indexOf(id); i < 0 ? S.seg.unshift(id) : S.seg.splice(i, 1); put(); return i < 0; },
  salva(x) { M.fez('salva'); const i = S.salvo.findIndex(a => a.i === x.i); i < 0 ? S.salvo.unshift({ i: x.i, u: x.u || x.a?.[0]?.u, t: x.t, pt: x.pt, s: x.s || x.a?.[0]?.s, l: x.l, d: x.d || x.d1, k: x.k, g: x.g, c: x.c, m: x.m, ms: x.ms, arq: x.arq }) : S.salvo.splice(i, 1); S.salvo.length = Math.min(200, S.salvo.length); put(); return i < 0; },
  salvou: i => S.salvo.some(a => a.i === i),
};
export const calmo = () => WEB && !!S.cfg.movimento || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Aplica os ajustes de aparência na página. */
export function veste() { if (!WEB) return; const h = document.documentElement, c = S.cfg, esc = c.tema === 'escuro' || (c.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); h.dataset.papel = esc ? 'escuro' : 'claro'; h.style.setProperty('--letra', c.letra || 1); for (const [a, k] of [['contraste', 'contraste'], ['simples', 'fonte'], ['calmo', 'movimento'], ['daltonico', 'cores']]) h.toggleAttribute('data-' + a, !!c[k]); }
if (WEB) { veste(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', veste); }
