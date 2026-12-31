// Dados do Tempo, só de fontes que permitem uso comercial: previsão do MET Norway (CC BY 4.0), 30 anos de clima da NASA POWER e nomes de cidades do GeoNames (CC BY 4.0).
// As regras do MET Norway pedem no máximo 4 casas nas coordenadas, respeitar o cache (o navegador já faz) e dar o crédito.
import { D } from './data.js'; import { posicao, nascePoe } from './astro.js'; import { fold } from './util.js';
const j = (u, ms = 15000) => fetch(u, { signal: AbortSignal.timeout(ms) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
/** Símbolo do MET Norway no código internacional de tempo (WMO), que a página já usa. */
export const codigo = s => { s = (s || '').replace(/_.*/, ''); return s.includes('thunder') ? 95 : /sleet/.test(s) ? 66 : s.includes('snow') ? 73 : s.includes('showers') ? 80 : s === 'lightrain' ? 51 : s.includes('rain') ? 63 : s === 'fog' ? 45 : { clearsky: 0, fair: 1, partlycloudy: 2 }[s] ?? 3; };
const dois = n => String(n).padStart(2, '0'), fmt = new Map();
/** Diferença do fuso para o horário de Greenwich naquele instante, em ms. */
const desvio = (ms, tz) => { let f = fmt.get(tz); if (!f) fmt.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })); const p = Object.fromEntries(f.formatToParts(ms).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 6e4) * 6e4; };
let lista; const cidades = () => lista ||= fetch('i18n/cidades.txt').then(r => { if (!r.ok) throw Error(r.status); return r.text(); }).then(x => { const [f, a, ...l] = x.split('\n'), fz = f.split('|'), ad = a.split('|'); return l.map(q => { const [n, p, e, lat, lon, z, pop, o] = q.split('\t'); return { n, p, e: ad[e], ll: [+lon, +lat], tz: fz[z], pop: +pop, o: o ? o.split('|') : null, f: fold(n) }; }); }).catch(e => { lista = null; throw e; });
/** Busca de cidade por nome, inclusive o nome usado em outros idiomas. As maiores vêm primeiro. */
export async function acha(q) {
  const lit = q.trim().toLowerCase(); q = fold(lit); const l = await cidades(), a = [], b = [], c = []; for (const x of l) { if (x.f === q) a.push([x, x.n]); else if (x.f.startsWith(q)) b.push([x, x.n]); else if (x.o) { const o = x.o.find(k => k.toLowerCase() === lit) || x.o.find(k => fold(k) === q) || x.o.find(k => fold(k).startsWith(q)); if (o) (fold(o) === q ? a : c).push([x, o]); } else if (x.f.includes(' ' + q)) c.push([x, x.n]); }
  return [...a.sort((x, y) => y[0].pop - x[0].pop), ...[...b, ...c].sort((x, y) => y[0].pop - x[0].pop)].slice(0, 8).map(([x, n]) => ({ n, s: [fold(x.e || '') !== fold(n) && x.e, D.byId[x.p]?.n].filter(Boolean).join(', '), p: x.p, ll: x.ll, tz: x.tz }));
}
/** Fuso de um ponto qualquer: o da cidade mais próxima, ou o da longitude, no meio do oceano. */
export async function fuso([lon, lat]) { try { const k = Math.cos(lat * .01745); let m = 30, z = ''; for (const x of await cidades()) { const dx = Math.abs(x.ll[0] - lon), d = ((dx > 180 ? 360 - dx : dx) * k) ** 2 + (x.ll[1] - lat) ** 2; if (d < m) { m = d; z = x.tz; } } if (z) return z; } catch {} const h = Math.round(lon / 15); return h ? `Etc/GMT${h > 0 ? '-' : '+'}${Math.abs(h)}` : 'UTC'; }
const url = (ll, m = 'compact') => `https://api.met.no/weatherapi/locationforecast/2.0/${m}?lat=${+ll[1].toFixed(2)}&lon=${+ll[0].toFixed(2)}`;
/** Temperatura e tempo de agora: { t, w }. */
export async function agora(ll) { const { properties: { timeseries: s } } = await j(url(ll), 9000), z = Date.now(), x = s.findLast(k => Date.parse(k.time) <= z) || s[0], d = x.data; return { t: d.instant.details.air_temperature, w: codigo((d.next_1_hours || d.next_6_hours)?.summary.symbol_code) }; }
/** Transforma a resposta do MET Norway em agora, horas e dias no horário do lugar. */
export function arruma(r, ll, tz, z = Date.now()) {
  const s = r.properties.timeseries.map(x => ({ ms: Date.parse(x.time), i: x.data.instant.details, h: x.data.next_1_hours, s: x.data.next_6_hours })), a = s.findLast(x => x.ms <= z) || s[0], off = desvio(z, tz), local = ms => new Date(ms + desvio(ms, tz)).toISOString().slice(0, 16), dia = ms => posicao('sol', ms, ll).alt > -.8 ? 1 : 0, kmh = v => v * 3.6, sim = x => codigo((x.h || x.s)?.summary.symbol_code), hs = s.filter(x => x.h), D1 = new Map();
  for (const x of s) {
    const p = x.h ? [x.h, 1] : x.s ? [x.s, 6] : null, meio = x.ms + (p ? p[1] * 18e5 : 0), k = local(meio).slice(0, 10); if (x.ms + (p?.[1] || 1) * 36e5 <= z) continue; let d = D1.get(k); if (!d) D1.set(k, d = { t: [], p: 0, w: [], h: 0, uv: 0 });
    d.t.push(x.i.air_temperature); if (p) { d.h += p[1]; d.p += p[0].details.precipitation_amount || 0; d.w.push(codigo(p[0].summary.symbol_code)); if (p[1] === 6 && p[0].details.air_temperature_max != null) d.t.push(p[0].details.air_temperature_max, p[0].details.air_temperature_min); } d.uv = Math.max(d.uv, x.i.ultraviolet_index_clear_sky || 0);
  }
  const dias = [...D1].filter(([, d], i) => d.h && (!i || d.h >= 18)), soma = n => s.reduce((t, x) => t + (x.ms + 36e5 > z && x.ms < z + n * 36e5 ? (x.h || x.s)?.details.precipitation_amount || 0 : 0), 0), zero = Date.parse(local(z).slice(0, 10) + 'T00:00Z') - off, sol = nascePoe('sol', zero, ll), hm = ms => ms ? local(ms) : null, mx = w => { const c = {}; for (const x of w) c[x] = (c[x] || 0) + 1; return +Object.keys(c).sort((p, q) => c[q] - c[p] || q - p)[0]; };
  return {
    timezone: tz, utc_offset_seconds: off / 1000, chuva24: soma(24), chuva7: soma(168), uv: Math.max(0, ...s.filter(x => x.ms > z - 36e5 && x.ms < z + 864e5).map(x => x.i.ultraviolet_index_clear_sky || 0)),
    current: { temperature_2m: a.i.air_temperature, apparent_temperature: a.i.apparent_air_temperature ?? a.i.air_temperature, relative_humidity_2m: a.i.relative_humidity, dew_point_2m: a.i.dew_point_temperature, weather_code: sim(a), cloud_cover: a.i.cloud_area_fraction, pressure_msl: a.i.air_pressure_at_sea_level, wind_speed_10m: kmh(a.i.wind_speed), wind_direction_10m: a.i.wind_from_direction, is_day: dia(z) },
    hourly: { ms: hs.map(x => x.ms), temperature_2m: hs.map(x => x.i.air_temperature), precipitation: hs.map(x => x.h.details.precipitation_amount || 0), weather_code: hs.map(sim), wind_speed_10m: hs.map(x => kmh(x.i.wind_speed)) },
    // o tempo do dia é o mais comum; se chover 1 mm ou mais, vale o tipo de chuva
    daily: { time: dias.map(x => x[0]), weather_code: dias.map(([, d]) => { const m = d.p >= 1 ? d.w.filter(w => w > 45) : d.w.filter(w => w <= 45); return mx(m.length ? m : d.w); }), temperature_2m_max: dias.map(([, d]) => Math.max(...d.t)), temperature_2m_min: dias.map(([, d]) => Math.min(...d.t)), precipitation_sum: dias.map(([, d]) => d.p) },
    sol: { nasce: hm(sol.nasce), poe: hm(sol.poe), seg: sol.nasce && sol.poe ? Math.abs(sol.poe - sol.nasce) / 1000 : posicao('sol', zero + 432e5, ll).alt > 0 ? 86400 : 0 },
  };
}
export const previsao = async (ll, tz) => arruma(await j(url(ll, 'complete')), ll, tz);
/** Máxima, mínima e chuva de cada dia, de 1995 a 2024. */
export async function trinta(ll) { const { properties: { parameter: p } } = await j(`https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR&community=AG&longitude=${ll[0].toFixed(2)}&latitude=${ll[1].toFixed(2)}&start=19950101&end=20241231&format=JSON`, 45000), k = Object.keys(p.T2M_MAX), v = o => k.map(d => o[d] > -900 ? o[d] : null); return { time: k.map(d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`), temperature_2m_max: v(p.T2M_MAX), temperature_2m_min: v(p.T2M_MIN), precipitation_sum: v(p.PRECTOTCORR) }; }
