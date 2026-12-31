// Mapas desenhados pelo próprio site, a partir das mesmas fronteiras do globo: silhueta de um país, mapa de uma região e mapa-múndi.
import { D } from './data.js';
import { esc, flag } from './util.js';
let S; const le = () => S ||= fetch('data/shapes.json').then(r => r.json()); const R = Math.PI / 180;
export async function silhueta(id, W, H, cap, nome) {
  const s = (await le())[id]; if (!s) return ''; const dec = a => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x / 100, y / 100]); } return o; };
  let ps = s.map(p => { const r = dec(p[0]); let a = 0, x0 = 999, x1 = -999, y0 = 99, y1 = -99; r.forEach(([x, y], i) => { const [u, v] = r[(i + 1) % r.length]; a += x * v - u * y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); return { r, a: Math.abs(a / 2), x0, x1, y0, y1 }; }).sort((a, b) => b.a - a.a);
  if (ps.reduce((n, p) => n + p.r.length, 0) < 14) return ''; const m = ps[0], mx = (m.x0 + m.x1) / 2, my = (m.y0 + m.y1) / 2; ps = ps.map(p => { const d = Math.round((mx - (p.x0 + p.x1) / 2) / 360) * 360; return { ...p, r: p.r.map(([x, y]) => [x + d, y]), x0: p.x0 + d, x1: p.x1 + d }; }).filter(p => p === ps[0] || p.a > m.a * .1 || Math.hypot((p.x0 + p.x1) / 2 - mx, (p.y0 + p.y1) / 2 - my) < Math.max(9, (m.x1 - m.x0) * .7));
  const k = Math.cos(my * R), x0 = Math.min(...ps.map(p => p.x0)), x1 = Math.max(...ps.map(p => p.x1)), y0 = Math.min(...ps.map(p => p.y0)), y1 = Math.max(...ps.map(p => p.y1)), z = Math.min((W - 8) / ((x1 - x0) * k), (H - 8) / (y1 - y0)), ox = (W - (x1 - x0) * k * z) / 2, oy = (H - (y1 - y0) * z) / 2, pt = ([x, y]) => [((x - x0) * k * z + ox).toFixed(1), ((y1 - y) * z + oy).toFixed(1)];
  const c = cap && pt(cap[0] < x0 - 1 ? [cap[0] + 360, cap[1]] : cap); return `<path d="${ps.map(p => 'M' + p.r.map(q => pt(q).join(' ')).join('L') + 'Z').join('')}"/>${c ? `<circle cx="${c[0]}" cy="${c[1]}" r="2.6"><title>${nome || ''}</title></circle>` : ''}`;
}
/** Mapa-múndi plano. de(id) devolve { cor, dica } ou null para o país sem dado; ato é a ação do toque. */
export async function mundo(de, ato, nome) {
  const s = await le(), L = 2.4, X = x => (x + 180) * L, Y = y => (80 - y) * L; let com = '', sem = '';
  for (const id in s) { if (id === 'AQ') continue; let d = ''; for (const p of s[id]) { const a = p[0], o = []; let x = 0, y = 0, u = null; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; if (!u || Math.abs(x - u[0]) + Math.abs(y - u[1]) > 45) { u = [x, y]; o.push(X(x / 100).toFixed(1) + ' ' + Y(y / 100).toFixed(1)); } } if (o.length > 2) d += 'M' + o.join('L') + 'Z'; } if (!d) continue; const q = de(id); if (q) com += `<path d="${d}" style="fill:${q.cor}" data-act="${ato}" data-id="${id}" data-tip="${q.dica}"/>`; else sem += d; }
  return `<svg class="mundi" viewBox="0 0 ${360 * L} ${136 * L}" role="img" aria-label="${nome}"><path class="vz" d="${sem}"/>${com}</svg>`;
}

let T; const todos = async () => { if (T) return T; const s = await le(), o = {}; for (const id in s) o[id] = s[id].map(p => { const a = p[0], r = []; let x = 0, y = 0, x0 = 999, x1 = -999, y0 = 99, y1 = -99, ar = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; const u = x / 100, v = y / 100; r.push([u, v]); x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); } r.forEach(([u, v], i) => { const q = r[(i + 1) % r.length]; ar += u * q[1] - q[0] * v; }); return { r, x0, x1, y0, y1, a: Math.abs(ar / 2) }; }); return T = o; };
/** Mapa da região: o primeiro país no centro, os outros citados em tom mais leve, os vizinhos em cinza e a capital com nome. */
export async function regiao(ids, W, H) {
  const s = await todos(), id = ids[0], c = D.byId[id]; if (!s[id]) return ''; const g = [...s[id]].sort((a, b) => b.a - a.a), m = g[0], mx = (m.x0 + m.x1) / 2, my = (m.y0 + m.y1) / 2, perto = g.filter(p => p === m || (p.a > m.a * .1 && Math.abs((p.x0 + p.x1) / 2 - mx) < 90));
  let x0 = Math.min(...perto.map(p => p.x0)), x1 = Math.max(...perto.map(p => p.x1)), y0 = Math.min(...perto.map(p => p.y0)), y1 = Math.max(...perto.map(p => p.y1)); const cx = (x0 + x1) / 2, cy = Math.max(-66, Math.min(70, (y0 + y1) / 2)), k = Math.max(.3, Math.cos(cy * R)), z = Math.min(W * .74 / ((x1 - x0) * k), H * .74 / (y1 - y0), W / (9 * k)), dx = W / 2 / z / k, dy = H / 2 / z, X = x => (x - cx) * k * z + W / 2, Y = y => (cy - y) * z + H / 2;
  const traco = q => { let d = ''; for (const p of s[q]) { const v = Math.round((cx - (p.x0 + p.x1) / 2) / 360) * 360; if (p.x1 + v < cx - dx || p.x0 + v > cx + dx || p.y1 < cy - dy || p.y0 > cy + dy) continue; const o = []; let u = null; for (const [x, y] of p.r) { const a = X(x + v), b = Y(y); if (!u || Math.abs(a - u[0]) + Math.abs(b - u[1]) > 1.6) { u = [a, b]; o.push(a.toFixed(1) + ' ' + b.toFixed(1)); } } if (o.length > 2) d += 'M' + o.join('L') + 'Z'; } return d; };
  let viz = ''; for (const q in s) if (!ids.includes(q)) viz += traco(q); const passo = [1, 2, 5, 10, 15, 30].find(p => dx * 2 / p <= 7) || 30, gr = []; for (let x = Math.ceil((cx - dx) / passo) * passo; x <= cx + dx; x += passo) gr.push(`M${X(x).toFixed(1)} 0V${H}`); for (let y = Math.ceil((cy - dy) / passo) * passo; y <= cy + dy; y += passo) gr.push(`M0 ${Y(y).toFixed(1)}H${W}`);
  const cap = c?.cap && c.cll && [X(c.cll[0] + Math.round((cx - c.cll[0]) / 360) * 360), Y(c.cll[1])], ve = cap && cap[0] > 8 && cap[0] < W - 8 && cap[1] > 14 && cap[1] < H - 8, dir = ve && cap[0] > W * .62;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><path class="gr" d="${gr.join('')}"/><path class="vz" d="${viz}"/>${ids.slice(1).filter(q => s[q]).map(q => `<path class="ot" d="${traco(q)}"/>`).join('')}<path class="alvo" d="${traco(id)}"/>${ve ? `<circle cx="${cap[0].toFixed(1)}" cy="${cap[1].toFixed(1)}" r="4.5"/><text x="${(cap[0] + (dir ? -11 : 11)).toFixed(1)}" y="${(cap[1] + 7).toFixed(1)}" ${dir ? 'text-anchor="end"' : ''}>${esc(c.cap)}</text>` : ''}</svg>`;
}
const feitos = new Map(), desenha = (c, grande) => { const ids = c.split(','), k = grande ? c : ids[0]; if (!feitos.has(k + !!grande)) feitos.set(k + !!grande, (grande ? regiao(ids, 640, 360) : silhueta(ids[0], 124, 88).then(p => p && `<svg viewBox="0 0 124 88">${p}</svg>`)).then(s => s || flag(ids[0])).catch(() => { feitos.delete(k + !!grande); return flag(ids[0]); })); return feitos.get(k + !!grande); };
// só desenha quando chega perto da tela, para as listas longas não pesarem
const olho = 'IntersectionObserver' in self ? new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); e.target.pinta(); } }, { rootMargin: '300px' }) : null;
if ('customElements' in self) customElements.define('mapa-pais', class extends HTMLElement {
  connectedCallback() { if (!this.firstChild) olho ? olho.observe(this) : this.pinta(); }
  disconnectedCallback() { olho?.unobserve(this); }
  async pinta() { const h = await desenha(this.dataset.c, this.classList.contains('grande')); if (!this.firstChild) this.innerHTML = h; }
});
