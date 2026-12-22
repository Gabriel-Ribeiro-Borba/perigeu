// O que fica guardado neste navegador: países visitados e seguidos, notícias salvas, preferências.
const K = 'perigeu:1'; let S; try { S = JSON.parse(localStorage.getItem(K)); } catch {} S = { v: {}, seg: [], salvo: [], ...(S && typeof S === 'object' ? S : {}) };
const put = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch {} };
export const M = {
  get visitados() { return S.v; }, get seguindo() { return S.seg; }, get salvas() { return S.salvo; }, get trad() { return !!S.trad; }, get tradEscolhida() { return 'trad' in S; }, set trad(v) { S.trad = v; put(); }, get recorde() { return S.rec || 0; }, set recorde(v) { S.rec = v; put(); },
  visita(id) { const antes = S.v[id]; S.v[id] = Math.round(Date.now() / 1000); put(); return antes; },
  segue(id) { const i = S.seg.indexOf(id); i < 0 ? S.seg.unshift(id) : S.seg.splice(i, 1); put(); return i < 0; },
  salva(x) { const i = S.salvo.findIndex(a => a.i === x.i); i < 0 ? S.salvo.unshift({ i: x.i, u: x.u || x.a?.[0]?.u, t: x.pt || x.t, s: x.s || x.a?.[0]?.s, l: x.pt ? 'pt' : x.l, d: x.d || x.d1, k: x.k, g: x.g, c: x.c, m: x.m }) : S.salvo.splice(i, 1); S.salvo.length = Math.min(200, S.salvo.length); put(); return i < 0; },
  salvou: i => S.salvo.some(a => a.i === i),
};
