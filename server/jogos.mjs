// Material dos jogos, congelado por 12 horas para que todos recebam o mesmo desafio na mesma edição.
import { COUNTRIES } from './geo.mjs';
import { rank } from './store.mjs';
const fold = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), RUIM = /\b(rape|estupr|suicid|child abuse|abuso infantil|beheaded|decapita)/i;
export const edicao = (z = Date.now()) => Math.floor(z / 432e5);
export function material(s, antes, z = Date.now()) {
  if (antes?.ed === edicao(z)) return antes; const now = s.updated / 1000 || z / 1000, st = s.stats(now), tg = s.subjects(now), dura = 'gpec', serve = a => !RUIM.test(a.t) && a.t.length > 40 && a.t.length < 150 && COUNTRIES[a.c[0]];
  const man = []; for (const l of ['pt', 'en', 'es']) { const us = {}; for (const a of [...s.items.values()].filter(a => a.l === l && now - a.d < 1.6 * 86400 && a.c.length === 1 && serve(a)).sort((a, b) => rank(b) + (dura.includes(b.k) ? 6 : 0) - rank(a) - (dura.includes(a.k) ? 6 : 0))) { if ((us[a.c[0]] = (us[a.c[0]] || 0) + 1) > 2) continue; man.push({ i: a.i, t: a.t, l, c: a.c[0], u: a.u, s: a.s, d: a.d }); if (man.filter(x => x.l === l).length >= 70) break; } }
  const lin = []; for (const l of ['pt', 'en', 'es']) { const por = {}; for (const a of s.items.values()) { const d = (now - a.d) / 86400; if (a.l !== l || d < 2 || d > 58 || !dura.includes(a.k) || !serve(a)) continue; const k = Math.floor(a.d / 86400); if (!por[k] || rank(a) > rank(por[k])) por[k] = a; } for (const a of Object.values(por)) lin.push({ i: a.i, t: a.t, l, c: a.c[0], u: a.u, s: a.s, d: a.d }); }
  return { ed: edicao(z), man, lin, st: Object.fromEntries(Object.entries(st).map(([i, x]) => [i, x.n])), tg: Object.fromEntries(Object.entries(tg).filter(([, v]) => v.n > 40).map(([k, v]) => [k, Object.keys(v.c).slice(0, 10)])) };
}
