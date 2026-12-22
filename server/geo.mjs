// Descobre de quais países uma manchete fala (para feeds que não trazem localização).
import { readFileSync } from 'node:fs';
const { list } = JSON.parse(readFileSync(new URL('../public/data/countries.json', import.meta.url)));
const q = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const COUNTRIES = Object.fromEntries(list.map(c => [c.id, c]));
const R = list.filter(c => c.id !== 'AQ').map(c => {
  const names = [...new Set([c.n, c.en, c.es])].filter(Boolean).map(q).join('|');
  const dem = (c.dem || '').split(',').filter(Boolean).map(d => d.startsWith('\\b') || d.length < 5 ? `${d}(?!\\p{L})` : d).join('|');
  const cap = c.cap && c.cap.length > 3 && !/[(,]/.test(c.cap) && c.cap !== c.n ? `|${q(c.cap)}` : '';
  return [c.id, new RegExp(`(?<!\\p{L})(?:${names}${cap})(?!\\p{L})`, 'u'), dem ? new RegExp(`(?<!\\p{L})(?:${dem.replace(/\\b/g, '')})`, 'iu') : null];
});
export function countriesIn(text) {
  const hit = []; for (const [id, a, b] of R) { const m = text.match(a) || (b && text.match(b)); if (m) hit.push([id, m.index]); }
  return hit.sort((x, y) => x[1] - y[1]).map(x => x[0]).slice(0, 5);
}
