// Memória do Perigeu: guarda as notícias, junta repetidas, agrupa histórias e mede conexões entre países.
import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { COUNTRIES } from './geo.mjs';
import { TAGS } from '../public/js/core/themes.js';
import { saiu, SEM_FOTO } from '../public/js/core/fora.js';

const H = 3600, D = 86400, DIAS = 60, ED = 'gpecsv', zero = () => ({ g: 0, p: 0, e: 0, c: 0, s: 0, v: 0, n: 0, o: 0 });
const dura = a => a.k === 'g' || a.k === 'p' || a.k === 'e';
const lead = r => [...ED].reduce((a, b) => (r[b] > r[a] ? b : a), 'g');
/** Corta uma lista já ordenada sem deixar esporte e cultura tomarem o lugar da política e da economia (nem o contrário). */
const equilibra = (l, cap, parte = .6) => { const d = l.filter(dura).slice(0, Math.round(cap * parte)), o = l.filter(a => !dura(a)).slice(0, cap - d.length), s = new Set([...d, ...o]); for (const a of l) { if (s.size >= cap) break; s.add(a); } return l.filter(a => s.has(a)); };
const fold = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// o que o GDELT às vezes confunde com nome de gente
const LUGAR = new Set(Object.values(COUNTRIES).flatMap(c => [c.n, c.en, c.es, c.cap]).filter(Boolean).map(fold));
const NAO_NOME = /latin|states|united|american|minister|president|sabha|linkedin|whatsapp|facebook|instagram|youtube|wikimedia|commons|nino|nina|bolivar|street|times|news|press|bank|court|university|party|house|gaddafi|hussein|jr$|street|soprado|getty|reuters/i;
const TOP = new Set(('reuters.com apnews.com bbc.com bbc.co.uk theguardian.com nytimes.com washingtonpost.com ft.com bloomberg.com wsj.com economist.com aljazeera.com dw.com france24.com lemonde.fr elpais.com elmundo.es ' +
  'g1.globo.com globo.com oglobo.globo.com valor.globo.com folha.uol.com.br uol.com.br estadao.com.br cnnbrasil.com.br agenciabrasil.ebc.com.br bbc.com/portuguese rfi.fr publico.pt expresso.pt observador.pt dn.pt poder360.com.br nexojornal.com.br correiobraziliense.com.br veja.abril.com.br exame.com infomoney.com.br gazetadopovo.com.br metropoles.com jn.pt rtp.pt lusa.pt euronews.com ' +
  'cnn.com cnbc.com npr.org politico.com politico.eu axios.com abcnews.go.com cbsnews.com nbcnews.com foreignpolicy.com spiegel.de zeit.de faz.net tagesschau.de sueddeutsche.de corriere.it repubblica.it ansa.it lefigaro.fr ' +
  'scmp.com japantimes.co.jp nikkei.com straitstimes.com channelnewsasia.com thehindu.com indianexpress.com hindustantimes.com timesofindia.indiatimes.com dawn.com koreatimes.co.kr koreaherald.com yna.co.kr abc.net.au smh.com.au rnz.co.nz ' +
  'haaretz.com timesofisrael.com jpost.com arabnews.com thenationalnews.com middleeasteye.net al-monitor.com iranintl.com kyivindependent.com pravda.com.ua ukrinform.net themoscowtimes.com meduza.io ' +
  'lanacion.com.ar clarin.com infobae.com eltiempo.com elcomercio.pe eluniversal.com.mx milenio.com emol.com latercera.com elpais.com.uy ultimahora.com abc.com.py efectococuyo.com ' +
  'premiumtimesng.com punchng.com dailymaverick.co.za news24.com nation.africa theeastafrican.co.ke africanews.com jeuneafrique.com allafrica.com egypttoday.com news.un.org cbc.ca theglobeandmail.com globalnews.ca').split(' '));
const STOP = new Set('about after against amid from have more over says said than that their this what when where which will with your para pela pelo como mais sobre contra entre apos diz ante tras desde hasta dice este esta segun depois antes novo nova news live update updates president presidente prime minister government governo gobierno first best noticias today hoje dans avec pour plus selon apres nach uber gegen einen eine wird noch auch dopo dalla della delle degli sono'.split(' '));
const LB = { pt: 7, en: 3.5, es: 3 };
export const isTop = s => TOP.has(s) || TOP.has(s.replace(/^(www|edition|news|english|en)\./, ''));
export const rank = a => a.w * .5 + Math.log2(1 + (a.n || 1)) * 5 + (isTop(a.s) ? 9 : 0) + (LB[a.l] || 0);
const norm = t => t.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 90);
const inc = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };

// grupos grandes demais para contar notícias entre membros
const GERAL = new Set('g20 apec ocde csnu commonwealth g7 ua liga brics ue otan'.split(' '));

/** Atende os pedidos de veículos (core/fora.js). Se o veículo que saiu era só um dos que deram a notícia, ela fica com o seguinte. */
export function atende(a, fora, semFoto = SEM_FOTO) {
  if (a.m && (saiu(a.ms || a.s, fora) || saiu(a.ms || a.s, semFoto))) { delete a.m; delete a.ms; }
  if (a.x) a.x = a.x.filter(x => !saiu(x.s, fora)); if (!saiu(a.s, fora)) return a;
  const o = a.x?.shift(); if (!o) return null; if (a.m) a.ms ||= a.s; return Object.assign(a, { s: o.s, u: o.u, l: o.l, n: Math.max(1, (a.n || 1) - 1) });
}

export class Store {
  constructor(file) {
    this.file = file; this.items = new Map(); this.titles = new Map(); this.slots = new Set();
    this.hours = {}; this.days = {}; this.updated = 0; this.lastSlot = {}; this.google = {};
    if (file && existsSync(file)) this.load();
  }
  add(a) {
    a = atende(a); if (!a) return null;
    const key = norm(a.t); const dup = this.items.get(a.i) || this.items.get(this.titles.get(key));
    if (dup) {
      if (dup.u !== a.u && dup.s !== a.s && !(dup.x || []).some(x => x.s === a.s)) {
        dup.n = (dup.n || 1) + 1; (dup.x ||= []).length < 10 && dup.x.push({ s: a.s, u: a.u, l: a.l });
        if (isTop(a.s) && !isTop(dup.s)) { const o = { s: dup.s, u: dup.u, l: dup.l }; if (dup.m) dup.ms ||= dup.s; /* a foto continua sendo de quem a publicou */ dup.s = a.s; dup.u = a.u; dup.l = a.l; dup.x[dup.x.length - 1] = o; }
        if (!dup.m && a.m) { dup.m = a.m; dup.ms = a.ms || a.s; }
      }
      return null;
    }
    this.items.set(a.i, a); this.titles.set(key, a.i); return a;
  }
  /** Soma um arquivo de 15 min do GDELT às notícias e às estatísticas. */
  ingest(slot, stream, ms, { items, total }) {
    const id = slot + stream; if (this.slots.has(id)) return []; this.slots.add(id);
    const t = ms / 1000, hk = Math.floor(t / H), dk = Math.floor(t / D), fresh = [];
    const hour = (this.hours[hk] ||= {}), day = (this.days[dk] ||= { f: {}, c: {}, r: {} });
    const hs = (hour[stream] ||= { f: 0, c: {} }); hs.f++; inc(day.f, stream);
    for (const a of items) {
      a.c.forEach((iso, i) => {
        const wt = i === 0 ? 1 : .6;
        for (const box of [hs.c, day.c]) { const key = box === day.c ? iso + stream : iso; const o = (box[key] ||= { ...zero(), t: {} }); o[a.k] += wt; o.n += wt; o.o += a.o * wt; if (i === 0 || a.g[0]) inc(o.t, a.g[0], wt); }
      });
      const cs = a.c.slice(0, 4);
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        const [x, y] = [cs[i], cs[j]].sort(), r = (day.r[x + y] ||= { n: 0, t: {} }), v = i === 0 ? 1 : .4; r.n += v; inc(r.t, a.g[0], v);
      }
      const f = this.add(a); if (f) fresh.push(f);
    }
    this.updated = Date.now(); if (!this.lastSlot[stream] || slot > this.lastSlot[stream]) this.lastSlot[stream] = slot;
    return fresh;
  }
  prune(now = Date.now() / 1000) {
    const byC = this.index(), keep = new Set();
    for (const list of byC.values()) {
      const b = [[], [], [], []];
      for (const a of list) { const age = now - a.d; if (age < (DIAS + 1) * D) b[age < 1.25 * D ? 0 : age < 7.5 * D ? 1 : age < 31 * D ? 2 : 3].push(a); }
      [340, 280, 260, 200].forEach((cap, i) => { b[i].sort((x, y) => rank(y) - rank(x)); equilibra(b[i], cap).forEach(a => keep.add(a.i)); });
    }
    for (const id of this.items.keys()) if (!keep.has(id)) this.items.delete(id);
    this.titles = new Map([...this.items.values()].map(a => [norm(a.t), a.i]));
    const hk = Math.floor(now / H), dk = Math.floor(now / D);
    for (const k in this.hours) if (hk - k > 74) delete this.hours[k];
    for (const k in this.days) if (dk - k > DIAS + 2) delete this.days[k];
    this.slots = new Set([...this.slots].sort().slice(-16000));
  }
  index() {
    const m = new Map();
    for (const a of this.items.values()) a.c.forEach((c, i) => { if (i > 2) return; let l = m.get(c); if (!l) m.set(c, l = []); l.push(a); });
    return m;
  }
  /** Média por arquivo (corrige dias em que coletamos mais ou menos amostras). */
  dayRate(dk, iso) {
    const d = this.days[dk]; if (!d) return null; const o = zero();
    for (const s of ['a', 'b']) { const f = d.f[s], c = d.c[iso + s]; if (f && c) for (const k in o) o[k] += (c[k] || 0) / f; }
    return o;
  }
  last24(now) {
    const hk = Math.floor(now / H), out = {}, files = { a: 0, b: 0 };
    for (let h = hk - 24; h <= hk; h++) for (const s of ['a', 'b']) {
      const x = this.hours[h]?.[s]; if (!x) continue; files[s] += x.f;
      for (const iso in x.c) { const c = x.c[iso], o = (out[iso] ||= { ...zero(), t: {}, fa: 0, fb: 0 }); for (const k in zero()) o[k] += c[k] || 0; o['f' + s] += c.n; for (const t in c.t) inc(o.t, t, c.t[t]); }
    }
    return { by: out, files };
  }
  stats(now = Date.now() / 1000) {
    const { by, files } = this.last24(now), dk = Math.floor(now / D), res = {};
    for (const iso in by) {
      const c = by[iso]; let base = 0, bt = 0, bn = 0, nd = 0;
      for (let k = dk - 30; k < dk - 1; k++) { const r = this.dayRate(k, iso); if (this.days[k]) { nd++; if (r) { base += r.n; bt += r.o; bn += r.n; } } }
      const rate = (files.a ? c.fa / files.a : 0) + (files.b ? c.fb / files.b : 0); base = nd ? base / nd : 0;
      res[iso] = { n: Math.round(c.n), ...Object.fromEntries([...ED].map(k => [k, Math.round(c[k])])), o: +(c.o / c.n).toFixed(1), o30: bn ? +(bt / bn).toFixed(1) : null,
        r: base > .12 && nd > 6 ? +(rate / base).toFixed(2) : null, t: Object.entries(c.t).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]) };
    }
    return res;
  }
  relations(now, days = 7) {
    const dk = Math.floor(now / D), soma = (de, ate) => { const m = {}; for (let k = de; k <= ate; k++) { const d = this.days[k]; if (!d) continue; const f = Math.max(1, (d.f.a || 0) + (d.f.b || 0)); for (const p in d.r) { const o = (m[p] ||= { n: 0, t: {} }); o.n += d.r[p].n / f; for (const t in d.r[p].t) inc(o.t, t, d.r[p].t[t] / f); } } return m; };
    const m = soma(dk - days + 1, dk), ant = soma(dk - 2 * days + 1, dk - days);
    return Object.entries(m).map(([p, o]) => { const v = ant[p]?.n || 0; return { a: p.slice(0, 2), b: p.slice(2), n: +(o.n * 10).toFixed(1), t: Object.entries(o.t).sort((x, y) => y[1] - x[1]).slice(0, 3).map(x => x[0]), v: v > .02 ? +(o.n / v).toFixed(2) : null }; }).filter(r => r.n >= .1).sort((x, y) => y.n - x.n);
  }
  /** Todas as conexões da semana, com as manchetes que citam os dois países. Devolve [lista leve, manchetes por par]. */
  conexoes(now = Date.now() / 1000, idx = this.index(), max = 6000) {
    const rel = this.relations(now), TENSO = new Set(['guerra', 'militar', 'sancoes', 'terror', 'ciber', 'fronteiras']), COOP = new Set(['paz', 'diplomacia', 'comercio', 'turismo', 'espaco']), lista = [], man = {};
    for (const r of rel) {
      if (lista.length >= max) break; const A = idx.get(r.a) || [], B = new Set(idx.get(r.b) || []), v = [];
      for (const a of A) if (now - a.d < 10 * D && B.has(a)) v.push([a, rank(a) + (a.c.slice(0, 2).includes(r.a) && a.c.slice(0, 2).includes(r.b) ? 14 : 0) + (dura(a) ? 4 : 0) - (now - a.d) / D]);
      if (!v.length) continue; v.sort((x, y) => y[1] - x[1]); const t = v.reduce((s, [a]) => s + (TENSO.has(a.g[0]) ? 1 : COOP.has(a.g[0]) ? -1 : 0), 0) / v.length, tom = v.reduce((s, [a]) => s + a.o, 0) / v.length;
      const seen = new Set(), top = []; for (const [a] of v) { if (seen.has(a.s) && v.length > 8) continue; seen.add(a.s); top.push(a); if (top.length >= 7) break; }
      lista.push({ a: r.a, b: r.b, n: r.n, t: r.t, v: r.v, m: v.length, h: +t.toFixed(2), o: +tom.toFixed(1) }); man[r.a + r.b] = top.map(slim);
    }
    return [lista, man];
  }
  /** Cenário de cada aliança. As manchetes são só as que citam o grupo pelo nome: notícia entre dois membros quase nunca é sobre ele. Com pouca coisa na semana, entram as anteriores. */
  aliancas(blocos, now = Date.now() / 1000) {
    const all = [...this.items.values()].filter(a => now - a.d < 7.5 * D), st = this.stats(now), rel = this.relations(now), o = {};
    for (const b of blocos) {
      const S = new Set(b.c), re = new RegExp(b.re, 'i'), rc = b.rc && new RegExp(b.rc), cita = a => re.test(a.t) || (rc && a.l !== 'pt' && rc.test(a.t)), nome = all.filter(cita), antes = nome.length < 6 ? [...this.items.values()].filter(a => now - a.d >= 7.5 * D && cita(a)) : [], dentro = GERAL.has(b.id) ? [] : all.filter(a => dura(a) && a.c.slice(0, 3).filter(c => S.has(c)).length >= 2 && a.c.slice(0, 4).every(c => S.has(c)));
      const v = [...nome, ...antes].map(a => [a, rank(a) + 40]).map(([a, r]) => [a, r - (now - a.d) / D * 2]).sort((x, y) => y[1] - x[1]), seen = new Set(), top = [], usos = {}; for (const [a] of v) { const k = norm(a.t).slice(0, 40); if (seen.has(k) || (usos[a.s] = (usos[a.s] || 0) + 1) > 2) continue; seen.add(k); top.push(a); if (top.length >= 12) break; }
      const tg = {}; for (const [a] of v.slice(0, 400)) inc(tg, a.g[0]); const m = b.c.filter(c => st[c]).sort((x, y) => st[y].n - st[x].n);
      o[b.id] = { n: nome.length, d: dentro.length, h: nome.filter(a => now - a.d < D).length, t: Object.entries(tg).sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0]), m: m.slice(0, 5), rel: rel.filter(r => S.has(r.a) && S.has(r.b)).slice(0, 5).map(r => [r.a, r.b, r.t.find(x => 'gpe'.includes(TAGS[x]?.k)) || r.t[0]]), alta: b.c.filter(c => st[c]?.r >= 1.4 && st[c].n > 30).sort((x, y) => st[y].r - st[x].r).slice(0, 4), a: top.map(slim) };
    }
    return o;
  }
  /**
   * Junta notícias que falam do mesmo fato. No mesmo idioma compara as palavras do título;
   * entre idiomas diferentes compara nomes próprios (pessoas, lugares, siglas) e países.
   */
  cluster(list, thr = .47) {
    const N = list.length, df = new Map(), bump = x => df.set(x, (df.get(x) || 0) + 1);
    const F = list.map(a => {
      const p = new Set(), w = new Set(), toks = a.t.normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u);
      toks.forEach((x, i) => {
        if (/^\d+$/.test(x) || x.length < 3) return; const lo = x.toLowerCase(); if (STOP.has(lo)) return;
        if (/^\p{Lu}/u.test(x) && (i > 0 || x.length > 5) && a.l !== 'de') p.add(lo.slice(0, 5));
        if (x.length > 3) w.add(lo.slice(0, 6));
      });
      for (const e of a.e || []) { const last = e.toLowerCase().split(' ').pop(); if (last.length > 3 && !STOP.has(last)) p.add(last.slice(0, 5)); }
      a.c.slice(0, 3).forEach(c => p.add('@' + c));
      const P = [...p].map(x => 'p' + x), W = [...w].map(x => 'w' + x); P.forEach(bump); W.forEach(bump); return { P, W };
    });
    const idf = x => { const v = Math.log(1 + N / df.get(x)); return (x[1] === '@' ? .35 : 1) * v * v; };
    const nP = F.map(f => Math.sqrt(f.P.reduce((s, x) => s + idf(x) ** 2, 0)) || 1), nW = F.map(f => Math.sqrt(f.W.reduce((s, x) => s + idf(x) ** 2, 0)) || 1);
    const inv = new Map(), cl = [], of = new Int32Array(N);
    list.forEach((a, i) => {
      const sp = new Map(), sw = new Map(), sh = new Map();
      for (const [set, m] of [[F[i].P, sp], [F[i].W, sw]]) for (const x of set) { const d = df.get(x); if (d < 2 || d > Math.max(30, N * .12)) continue; const v = idf(x) ** 2; for (const j of inv.get(x) || []) { m.set(j, (m.get(j) || 0) + v); if (m === sp && x[1] !== '@') sh.set(j, (sh.get(j) || 0) + 1); } }
      const vote = new Map();
      for (const j of new Set([...sp.keys(), ...sw.keys()])) {
        if (Math.abs(list[j].d - a.d) > 1.8 * D) continue;
        const cp = (sp.get(j) || 0) / (nP[i] * nP[j]), cw = (sw.get(j) || 0) / (nW[i] * nW[j]);
        const both = sh.get(j) || 0;
        const sim = list[j].l === a.l ? Math.max(cw, both > 1 ? .4 * cp + .55 * cw : 0) : both > 1 && a.c.includes(list[j].c[0]) ? cp * (both > 2 ? 1 : .88) : 0;
        if (sim > thr) { let v = vote.get(of[j]); if (!v) vote.set(of[j], v = []); v.push(sim); }
      }
      let best = -1, bs = 0;
      for (const [c, v] of vote) { v.sort((x, y) => y - x); const size = cl[c].length, need = Math.min(3, Math.ceil(size / 5)); if (v.length < need) continue; const s = v[0]; if (s > bs) { best = c; bs = s; } }
      if (best < 0) { best = cl.length; cl.push([]); } of[i] = best; cl[best].push(a);
      for (const x of [...F[i].P, ...F[i].W]) { let l = inv.get(x); if (!l) inv.set(x, l = []); if (l.length < 500) l.push(i); }
    });
    // segunda passada: une grupos pequenos que contam partes da mesma história
    const prof = cl.map((c, k) => { const m = new Map(); list.forEach((_, i) => { if (of[i] === k) for (const x of F[i].P) m.set(x, (m.get(x) || 0) + 1); }); for (const [x, v] of m) if (v / c.length < .34) m.delete(x); else m.set(x, idf(x) * Math.sqrt(v / c.length)); return m; });
    const len = prof.map(m => Math.sqrt([...m.values()].reduce((s, v) => s + v * v, 0)) || 1), order = cl.map((_, i) => i).filter(i => cl[i].length > 1).sort((a, b) => cl[b].length - cl[a].length), gone = new Set();
    for (let x = 0; x < order.length; x++) { const i = order[x]; if (gone.has(i)) continue;
      for (let y = x + 1; y < order.length; y++) { const j = order[y]; if (gone.has(j)) continue; let dot = 0, sh = 0; for (const [f, v] of prof[j]) if (prof[i].has(f)) { dot += v * prof[i].get(f); if (f[1] !== '@') sh++; }
        if (sh > 1 && dot / (len[i] * len[j]) > .6) { cl[i].push(...cl[j]); gone.add(j); } } }
    return cl.filter((_, i) => !gone.has(i));
  }
  story(cl, now) {
    const src = new Set(), langs = new Set(), cc = {}, tg = {}, kk = {}; let tone = 0, outlets = 0;
    for (const a of cl) { src.add(a.s); (a.x || []).forEach(x => src.add(x.s)); outlets += a.n || 1; langs.add(a.l); a.c.forEach((c, i) => inc(cc, c, i ? .5 : 1)); a.g.forEach((g, i) => inc(tg, g, 1 / (i + 1))); inc(kk, a.k); tone += a.o; }
    const by = [...cl].sort((a, b) => rank(b) - rank(a)), head = by.find(a => a.l === 'pt') || by.find(a => a.l === 'en') || by.find(a => a.l === 'es') || by[0];
    const seen = new Set(), arts = [];
    for (const a of [head, ...by]) { if (seen.has(a.s)) continue; seen.add(a.s); arts.push(slim(a)); if (arts.length >= 9) break; }
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]); const cs = top(cc), max = cs[0][1];
    return { i: head.i, t: head.t, l: head.l, k: top(kk)[0][0], g: top(tg).slice(0, 3).map(x => x[0]), c: cs.filter(x => x[1] >= max * .22).slice(0, 6).map(x => x[0]), o: +(tone / cl.length).toFixed(1),
      n: Math.max(src.size, outlets), nl: langs.size, d0: Math.min(...cl.map(a => a.d)), d1: Math.max(...cl.map(a => a.d)), a: arts };
  }
  worldStories(now, limit = 48) {
    const list = [...this.items.values()].filter(a => now - a.d < 1.3 * D).sort((a, b) => rank(b) - rank(a)).slice(0, 7000);
    const fresh = s => 1 / (1 + Math.max(0, now - s.d1) / (10 * H));
    return this.cluster(list).filter(c => c.length > 2).map(c => this.story(c, now)).map(s => ({ ...s, z: ({ c: .8, s: .5, v: .5 }[s.k] || 1) * Math.log2(1 + Math.min(s.n, 90)) * (1 + Math.log2(s.nl) * .55) * (s.c.length > 1 ? 1 + s.c.length * .06 : .7) * (.4 + fresh(s)) })).sort((a, b) => b.z - a.z).slice(0, limit);
  }
  world(now = Date.now() / 1000) {
    const st = this.stats(now), all = [...this.items.values()];
    const live = equilibra(all.filter(a => now - a.d < 8 * H && ['pt', 'en', 'es'].includes(a.l)).sort((a, b) => (b.d + rank(b) * 60) - (a.d + rank(a) * 60)), 120).map(slim);
    const points = equilibra(all.filter(a => a.p && now - a.d < D).sort((a, b) => rank(b) - rank(a)), 1500).map(a => ({ i: a.i, p: a.p, k: a.k, d: a.d, c: a.c[0], t: a.t.slice(0, 120), s: a.s }));
    return { gen: Math.round(now), slot: this.lastSlot, tags: this.subjects(now), stats: st, ritmo: this.ritmo(now), rel: this.relations(now).slice(0, 160), stories: this.worldStories(now), live, points, nomes: this.names(now), total24: Object.values(st).reduce((s, x) => s + x.n, 0) };
  }
  /** Quantas notícias de cada assunto em cada um dos últimos 14 dias, por arquivo lido (para comparar dias). */
  ritmo(now) {
    const dk = Math.floor(now / D), o = {}; for (let k = dk - 13; k <= dk; k++) { const d = this.days[k], f = d && Math.max(1, (d.f.a || 0) + (d.f.b || 0)); for (const id in TAGS) (o[id] ||= []).push(0); if (!d) continue; for (const c in d.c) for (const t in d.c[c].t) if (o[t]) o[t][k - dk + 13] += d.c[c].t[t] / f; }
    for (const t in o) o[t] = o[t].map(x => +x.toFixed(2)); return o;
  }
  /** Pessoas que mais aparecem nas manchetes das últimas 24 horas: [nome, manchetes, sobrenome para a busca]. */
  names(now, limit = 16) {
    const rec = [...this.items.values()].filter(a => now - a.d < D), full = {}, chave = p => fold(p).replace(/[^a-z]/g, '').slice(0, 7);
    for (const a of rec) { const es = a.e || []; for (const e of es) { const w = e.split(' ').filter(x => !/^jr\.?$/i.test(x)); if (w.length < 2 || w.length > 4 || es.some(x => x !== e && x.startsWith(e + ' ')) || NAO_NOME.test(e) || [...LUGAR].some(x => (' ' + fold(e) + ' ').includes(' ' + x + ' '))) continue; const k = chave(w.at(-1)); if (k.length < 4) continue; (a._n ||= new Set()).add(k); const o = (full[k] ||= {}); o[w.join(' ')] = (o[w.join(' ')] || 0) + 1; } }
    const vale = Object.fromEntries(Object.entries(full).map(([k, o]) => [k, Object.entries(o).sort((a, b) => b[1] - a[1])[0]]).filter(x => x[1][1] >= 6)), cont = {}, forma = {};
    for (const a of rec) { const v = new Set(); for (const w of a.t.match(/\p{Lu}[\p{L}'’-]{3,}/gu) || []) { const k = chave(w); if (!vale[k] || v.has(k) || !a._n?.has(k)) continue; v.add(k); inc(cont, k, Math.min(4, a.n || 1)); inc((forma[k] ||= {}), w); } delete a._n; }
    return Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, n]) => { const f = vale[k][0].split(' '), g = Object.entries(forma[k]).filter(x => x[0] !== x[0].toUpperCase()).sort((a, b) => b[1] - a[1]).find(x => fold(x[0]).length === fold(f.at(-1)).length || chave(x[0]) === chave(f.at(-1)))?.[0]; if (g) f[f.length - 1] = g; return [f.join(' '), n, f.at(-1)]; });
  }
  /** Assuntos do dia: quanto cada um rendeu, em que países, e as melhores manchetes. */
  subjects(now) {
    const { by } = this.last24(now), o = {}; for (const iso in by) for (const t in by[iso].t) { const x = (o[t] ||= { n: 0, c: {} }), v = Math.round(by[iso].t[t]); if (v) { x.n += v; x.c[iso] = v; } }
    const rec = [...this.items.values()].filter(a => now - a.d < 1.4 * D && ['pt', 'en', 'es'].includes(a.l)).sort((a, b) => rank(b) - rank(a));
    for (const t in o) { const used = {}, a = []; for (const x of rec) { if (x.g[0] !== t || (used[x.c[0]] = (used[x.c[0]] || 0) + 1) > 2) continue; a.push(slim(x)); if (a.length >= 14) break; } o[t].a = a; o[t].c = Object.fromEntries(Object.entries(o[t].c).sort((x, y) => y[1] - x[1]).slice(0, 60)); }
    return o;
  }
  /** Linha do tempo: em cada um dos últimos 60 dias, todos os países citados, do mais ao menos citado, e quem fugiu do próprio normal. */
  timeline(now = Date.now() / 1000) {
    const dk = Math.floor(now / D), ds = []; for (let k = dk - DIAS + 1; k <= dk; k++) if (this.days[k]) ds.push(k); if (!ds.length) return { gen: Math.round(now), days: [] };
    const isos = [...new Set(ds.flatMap(k => Object.keys(this.days[k].c).map(x => x.slice(0, 2))))], R = {}, tot = {}; for (const k of ds) { tot[k] = 0; for (const i of isos) { const r = this.dayRate(k, i); if (r?.n) { (R[i] ||= {})[k] = r; tot[k] += r.n; } } }
    const mt = ds.reduce((s, k) => s + tot[k], 0) / ds.length, mean = {}; for (const i in R) mean[i] = ds.reduce((s, k) => s + (R[i][k]?.n || 0), 0) / ds.length;
    const idx = this.index(), out = [];
    for (const k of ds) { const c = {}, sc = [], l = [], f = tot[k] / mt || 1; for (const i in R) { const r = R[i][k]; if (!r) continue; const q = lead(r), n = Math.round(r.n * 96); if (n) l.push([i, n, q]); if (mean[i] < .12) continue; const x = r.n / f / mean[i]; if (x > 1.15) c[i] = [+Math.min(9, x).toFixed(1), q]; sc.push([i, x, (x - 1) * Math.log(1 + r.n * 6), q]); }
      const top = []; for (const [i, x, , q] of sc.sort((a, b) => b[2] - a[2])) { if (top.length >= 4 || x < 1.3) break; const a = (idx.get(i) || []).filter(a => Math.floor(a.d / D) === k && a.c[0] === i && ['pt', 'en', 'es'].includes(a.l)).sort((a, b) => rank(b) - rank(a))[0]; if (a) top.push({ c: i, r: +x.toFixed(1), k: q, i: a.i, t: a.t, u: a.u, s: a.s, l: a.l, ...(a.m && { m: a.m, ...(a.ms && a.ms !== a.s && { ms: a.ms }) }) }); }
      out.push({ d: k, c, top, l: l.sort((a, b) => b[1] - a[1]) }); }
    return { gen: Math.round(now), days: out };
  }
  /** Arquivo pesquisável: um pacote por dia, com linhas enxutas [título, site, idioma, países, editoria, assunto, hora, endereço, portais]. */
  arquivo(now = Date.now() / 1000) { const o = {}; for (const a of this.items.values()) { if (now - a.d > (DIAS + 1) * D) continue; const k = Math.floor(a.d / D); (o[k] ||= []).push(a); } for (const k in o) o[k] = equilibra(o[k].sort((a, b) => rank(b) - rank(a)), 7000).map(a => [a.t, a.s, a.l, a.c.slice(0, 4).join(''), a.k, a.g[0], a.d, a.u, a.n || 1, a.i]); return o; }
  /** As fotos das notícias do arquivo, à parte e em blocos de 4 horas, para a página só baixar as que vai mostrar: id → foto, ou [foto, dono]. */
  fotos(arq) { const o = {}; for (const r of Object.values(arq).flat()) { const a = this.items.get(r[9]), b = o[Math.floor(r[6] / 14400)] ||= {}; if (a?.m) b[a.i] = a.ms && a.ms !== a.s ? [a.m, a.ms] : a.m; } return o; }
  country(iso, now = Date.now() / 1000, idx) {
    const list = ((idx || this.index()).get(iso) || []), dk = Math.floor(now / D);
    const recent = list.filter(a => now - a.d < 1.6 * D).sort((a, b) => rank(b) - rank(a)).slice(0, 260);
    const wt = s => s.c[0] === iso ? 1 : s.c.includes(iso) ? .55 : .2;
    const stories = this.cluster(recent).map(c => this.story(c, now)).map(s => ({ ...s, z: (Math.log2(1 + s.n) * 2 + rank(this.items.get(s.i)) * .16) * wt(s) })).sort((a, b) => b.z - a.z).slice(0, 7);
    const pick = [], used = new Set(), grab = (lo, hi, cap) => equilibra(list.filter(a => now - a.d >= lo && now - a.d < hi).sort((a, b) => (rank(b) + (b.c[0] === iso ? 6 : 0)) - (rank(a) + (a.c[0] === iso ? 6 : 0))), cap).forEach(a => { if (!used.has(a.i)) { used.add(a.i); pick.push(a); } });
    grab(-H, 3 * H, 22); grab(0, D, 80); grab(D, 7 * D, 70); grab(7 * D, 31 * D, 90); grab(31 * D, (DIAS + 1) * D, 60);
    const daily = []; for (let k = dk - DIAS + 1; k <= dk; k++) { const r = this.dayRate(k, iso); daily.push(r ? [k, ...[...ED].map(q => +r[q].toFixed(2)), r.n ? +(r.o / r.n).toFixed(1) : 0] : [k, null]); }
    const rel = this.relations(now).filter(r => r.a === iso || r.b === iso).slice(0, 9).map(r => { const o = r.a === iso ? r.b : r.a; const ex = list.filter(a => a.c.includes(o) && now - a.d < 7 * D).sort((a, b) => rank(b) - rank(a)).slice(0, 4).map(slim); return { c: o, n: r.n, t: r.t, a: ex }; });
    const src = {}; for (const a of list) if (now - a.d < 7 * D && a.c[0] === iso) inc(src, a.s);
    return { iso, gen: Math.round(now), stat: this.stats(now)[iso] || null, sources: new Set(recent.flatMap(a => [a.s, ...(a.x || []).map(x => x.s)])).size, stories, items: pick.sort((a, b) => b.d - a.d).map(slim), daily, rel, src: Object.entries(src).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]) };
  }
  save() { if (!this.file) return; const tmp = this.file + '.tmp'; writeFileSync(tmp, gzipSync(JSON.stringify({ v: 1, items: [...this.items.values()], slots: [...this.slots], hours: this.hours, days: this.days, lastSlot: this.lastSlot, updated: this.updated, google: this.google }))); renameSync(tmp, this.file); }
  load() { try { const j = JSON.parse(gunzipSync(readFileSync(this.file))); for (let a of j.items) { a = atende(a); if (!a) continue; if (a.d > j.updated / 1000) a.d = Math.round(j.updated / 1000) - 300; this.items.set(a.i, a); this.titles.set(norm(a.t), a.i); } Object.assign(this, { slots: new Set(j.slots), hours: j.hours, days: j.days, lastSlot: j.lastSlot || {}, updated: j.updated, google: j.google || {} }); } catch (e) { console.error('Memória ilegível, começando do zero:', e.message); } }
}
export const slim = a => ({ i: a.i, u: a.u, t: a.t, s: a.s, l: a.l, d: a.d, k: a.k, g: a.g.slice(0, 3), c: a.c, o: a.o, ...(a.n > 1 && { n: a.n }), ...(a.m && { m: a.m, ...(a.ms && a.ms !== a.s && { ms: a.ms }) }), ...(a.x && { x: a.x.slice(0, 4) }), ...(isTop(a.s) && { top: 1 }), ...(a.vivo && { vivo: 1 }) });
