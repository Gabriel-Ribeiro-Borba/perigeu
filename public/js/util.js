import { D } from './data.js';
import { TAGS, TOPICS, LANGS } from './topics.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
export const safe = u => /^https?:\/\//i.test(u) ? esc(u) : '#';
export const $ = (s, r = document) => r.querySelector(s);
export const C = id => D.byId[id] || { id, n: id, art: '' };
export const the = c => (c.art ? c.art + ' ' : '') + c.n;
export const of = c => ({ o: 'do ', a: 'da ', os: 'dos ', as: 'das ' }[c.art] || 'de ') + c.n;
export const inn = c => ({ o: 'no ', a: 'na ', os: 'nos ', as: 'nas ' }[c.art] || 'em ') + c.n;
export const plural = c => /s$/.test(c.art);
export const icon = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const flag = id => { const f = D.flags, k = f.pos[id]; if (k === undefined) return ''; return `<span class="flag" role="img" aria-label="" style="background-size:${f.cols * 100}% ${f.rows * 100}%;background-position:${(k % f.cols) / (f.cols - 1) * 100}% ${Math.floor(k / f.cols) / (f.rows - 1) * 100}%"></span>`; };
export const num = (x, d = 0) => x.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const big = x => x >= 1e9 ? num(x / 1e9, 2) + (x >= 2e9 ? ' bilhões' : ' bilhão') : x >= 1e6 ? num(x / 1e6, x < 1e7 ? 1 : 0) + (x >= 2e6 ? ' milhões' : ' milhão') : x >= 1e4 ? num(x / 1e3) + ' mil' : num(x);
export const usd = m => m >= 1e6 ? `US$ ${num(m / 1e6, 2)} tri` : m >= 1e3 ? `US$ ${num(m / 1e3, m < 1e4 ? 1 : 0)} bi` : `US$ ${num(m)} mi`;
export function ago(t) { const s = Math.max(0, Date.now() / 1000 - t); if (s < 60) return `há ${Math.max(1, Math.round(s))} s`; if (s < 3600) return `há ${Math.round(s / 60)} min`; if (s < 86400) return `há ${Math.round(s / 3600)} h`; if (s < 172800) return 'ontem'; if (s < 604800) return `há ${Math.floor(s / 86400)} dias`; return new Date(t * 1000).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', ''); }
export const when = t => new Date(t * 1000).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const tag = g => TAGS[g]?.n || g;
export const topic = k => TOPICS[k].n;
export const lang = l => LANGS[l] || l;
export const lead = st => st ? ['g', 'p', 'e'].reduce((a, b) => (st[b] > st[a] ? b : a), 'g') : 'p';
export const HEX = { g: '#f0614f', p: '#6e93ff', e: '#e0a820' };
export const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
export const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const title = x => x.pt || x.t;
/** Marca uma manchete para a tradução automática do navegador. */
export const tt = x => `data-tt="${esc(x.i)}" data-tl="${x.pt ? 'pt' : esc(x.l || 'pt')}"`;
