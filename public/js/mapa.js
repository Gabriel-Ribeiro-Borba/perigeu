// Silhueta de um país para o cabeçalho, desenhada a partir das mesmas fronteiras do globo.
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
