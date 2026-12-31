// Cotações do dia: câmbio, ouro e bitcoin, do arquivo do site (currency-api, domínio público).
import { D } from './data.js'; import { I } from './i18n.js'; import { C, num } from './util.js';
const moeda = () => { const r = (navigator.languages || []).map(l => l.split('-')[1]).find(r => r && C(r).cur) || { pt: 'BR', en: 'GB', es: 'ES', fr: 'FR', de: 'DE', it: 'IT', ru: 'RU', ar: 'EG', hi: 'IN', zh: 'CN', ja: 'JP', ko: 'KR', tr: 'TR', id: 'ID' }[I.l]; return C(r).cur?.[0] || 'EUR'; };
export async function cotas() {
  const usd = {}, ont = {}; for (const c of D.geo.list) if (c.cur && c.fx) { usd[c.cur[0]] = c.fx[0]; if (c.fx[3]) ont[c.cur[0]] = c.fx[3]; } usd.USD = ont.USD = 1; const m = moeda(), val = x => new Intl.NumberFormat(I.loc, { style: 'currency', currency: m, maximumFractionDigits: 2 }).format(x), o = [];
  if (usd[m]) for (const [k, c] of [['mk.dolar', 'USD'], ['mk.euro', 'EUR'], ['mk.libra', 'GBP']]) if (c !== m && usd[c]) o.push({ k, v: val(usd[m] / usd[c]), p: ont[m] && ont[c] ? ((usd[m] / usd[c]) / (ont[m] / ont[c]) - 1) * 100 : null });
  for (const [q, k] of [['xau', 'mk.ouro'], ['btc', 'mk.btc']]) { const x = D.geo.mt?.[q]; if (x) o.push({ k, v: 'US$ ' + num(x[0]), p: x[1] ? (x[0] / x[1] - 1) * 100 : null }); }
  return o;
}
