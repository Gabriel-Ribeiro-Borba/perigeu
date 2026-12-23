// Gera os arquivos do globo a partir do Natural Earth, World Bank, flag-icons e d3-celestial.
// Uso: node scripts/build-geo.mjs <pasta com ne50.json, gdp.csv, inflation.csv, population.csv, texturas e npm/>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import blocos from '../content/blocos.mjs';
const A = process.argv[2], req = createRequire(A + '/npm/x.js');
const { topology } = req('topojson-server'), tc = req('topojson-client'), sharp = req('sharp');
const OUT = new URL('../public/', import.meta.url).pathname, R = f => readFileSync(`${A}/${f}`, 'utf8');
const ne = JSON.parse(R('ne50.json')).features;
const iso = p => ({ 'N. Cyprus':'CY', 'Somaliland':'SO', 'Åland':'FI', 'Indian Ocean Ter.':null, 'Ashmore and Cartier Is.':null, 'Siachen Glacier':null })[p.NAME] !== undefined || ['Indian Ocean Ter.','Ashmore and Cartier Is.','Siachen Glacier'].includes(p.NAME) ? ({ 'N. Cyprus':'CY','Somaliland':'SO','Åland':'FI' })[p.NAME] || null : p.ISO_A2_EH;
const geoms = [], label = {}, meta = {};
for (const f of ne) {
  const id = iso(f.properties); if (!id || id === '-99') continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) {
    let to = id; const c = p[0].reduce((s, q) => [s[0] + q[0] / p[0].length, s[1] + q[1] / p[0].length], [0, 0]);
    if (id === 'RU' && c[0] > 32 && c[0] < 37 && c[1] > 44 && c[1] < 46.3) to = 'UA'; // Crimeia, conforme a ONU
    geoms.push({ type: 'Feature', properties: { id: to }, geometry: { type: 'Polygon', coordinates: p } });
  }
  if (!label[id] || f.properties.ISO_A2_EH === f.properties.ISO_A2) label[id] = [f.properties.LABEL_X, f.properties.LABEL_Y];
  meta[id] ||= f.properties;
}
let topo = topology({ c: { type: 'FeatureCollection', features: geoms } }, 2e5);
const ids = [...new Set(geoms.map(g => g.properties.id))].sort();
const merged = ids.map(id => ({ type: 'Feature', properties: { id }, geometry: tc.merge(topo, topo.objects.c.geometries.filter(g => g.properties.id === id)) }));
topo = topology({ c: { type: 'FeatureCollection', features: merged } }, 2e5);
const feats = tc.feature(topo, topo.objects.c).features;
const Q = 100, enc = line => { const o = []; let x = 0, y = 0; for (const [a, b] of line) { const X = Math.round(a * Q), Y = Math.round(b * Q); if (o.length && X === x && Y === y) continue; o.push(o.length ? X - x : X, o.length ? Y - y : Y); x = X; y = Y; } return o; };
const shapes = {}; for (const f of feats) shapes[f.properties.id] = f.geometry.coordinates.map(poly => poly.map(enc).filter(r => r.length >= 8)).filter(p => p.length);
const lines = g => tc.mesh(topo, topo.objects.c, g).coordinates.map(enc).filter(l => l.length >= 4);
writeFileSync(OUT + 'data/shapes.json', JSON.stringify(shapes));
writeFileSync(OUT + 'data/lines.json', JSON.stringify({ coast: lines((a, b) => a === b), border: lines((a, b) => a !== b) }));

// mapa de identidade: cada pixel guarda o número do país
const W = 4096, HH = 2048, px = Buffer.alloc(W * HH);
feats.forEach((f, k) => { for (const poly of f.geometry.coordinates) {
  let y0 = HH, y1 = 0; for (const [, la] of poly[0]) { const y = (90 - la) / 180 * HH; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(HH - 1, Math.ceil(y1)); y++) { const la = 90 - (y + .5) / HH * 180, xs = [];
    for (const ring of poly) for (let i = 1; i < ring.length; i++) { const [ax, ay] = ring[i - 1], [bx, by] = ring[i]; if ((ay > la) !== (by > la)) xs.push(ax + (la - ay) / (by - ay) * (bx - ax)); }
    xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.ceil((xs[i] + 180) / 360 * W - .5), b = Math.floor((xs[i + 1] + 180) / 360 * W - .5); for (let x = Math.max(0, a); x <= Math.min(W - 1, b); x++) px[y * W + x] = k + 1; } } } });
await sharp(px, { raw: { width: W, height: HH, channels: 1 } }).toColourspace('b-w').png({ compressionLevel: 9 }).toFile(OUT + 'assets/idmap.png');
await sharp(px, { raw: { width: W, height: HH, channels: 1 } }).resize(2048, 1024, { kernel: 'nearest' }).toColourspace('b-w').png({ compressionLevel: 9 }).toFile(OUT + 'assets/idmap-2k.png');

// países
const WC = JSON.parse(readFileSync(A + '/npm/node_modules/world-countries/countries.json')), wc = Object.fromEntries(WC.map(c => [c.cca2, c]));
const csv = f => { const o = {}; for (const l of R(f).trim().split(/\r?\n/).slice(1)) { const m = l.match(/^(?:"[^"]*"|[^,]*),([^,]*),(\d{4}),(.+)$/); if (m && m[3] !== '') (o[m[1]] ||= []).push([+m[2], +m[3]]); } for (const k in o) o[k].sort((a, b) => a[0] - b[0]); return o; };
const gdp = csv('gdp.csv'), inf = csv('inflation.csv'), pop = csv('population.csv');
const dn = { pt: new Intl.DisplayNames(['pt-BR'], { type: 'region' }), en: new Intl.DisplayNames(['en'], { type: 'region' }), es: new Intl.DisplayNames(['es'], { type: 'region' }), fr: new Intl.DisplayNames(['fr'], { type: 'region' }) }, cur = new Intl.DisplayNames(['pt-BR'], { type: 'currency' });
const fix = { BY:'Belarus', CD:'República Democrática do Congo', CG:'Congo', CZ:'República Tcheca', PS:'Palestina', HK:'Hong Kong', MO:'Macau', MM:'Mianmar', KP:'Coreia do Norte', VA:'Vaticano', FK:'Ilhas Malvinas', RU:'Rússia', US:'Estados Unidos', AE:'Emirados Árabes Unidos', CI:'Costa do Marfim', KN:'São Cristóvão e Névis', FM:'Micronésia', EH:'Saara Ocidental', SG:'Singapura' };
const REG = { Africa:'África', Americas:'Américas', Asia:'Ásia', Europe:'Europa', Oceania:'Oceania', Antarctic:'Antártida' };
const CAPS = JSON.parse(readFileSync(new URL('../content/capitais.json', import.meta.url)));
const FX = {}; for (const [k, d] of [['now', 'fx-now'], ['m1', 'fx-m1'], ['y1', 'fx-y1']]) if (existsSync(`${A}/${d}.json`)) { const j = JSON.parse(R(d + '.json')); FX[k] = j.usd; FX[k + 'd'] = j.date; }
const list = [];
for (const line of readFileSync(new URL('../content/paises.txt', import.meta.url), 'utf8').trim().split('\n')) {
  const f = line.split('|'), [id, art, cap] = f, nota = f.at(-1), dem = f.slice(3, -1).join('|'), w = wc[id], i3 = w?.cca3 === 'UNK' ? 'XKX' : w?.cca3, last = (o, k) => o[k]?.at(-1);
  const G = last(gdp, i3), P = last(pop, i3), I = last(inf, i3), cc = w ? Object.keys(w.currencies || {})[0] : null, lc = cc?.toLowerCase();
  const L = label[id] || (w ? [w.latlng[1], w.latlng[0]] : null); if (!L) { console.log('sem coordenada', id); continue; }
  const o = { id, n: fix[id] || dn.pt.of(id), en: dn.en.of(id), es: dn.es.of(id), art, cap, dem, nota, ll: [+L[0].toFixed(2), +L[1].toFixed(2)], reg: w ? REG[w.region] : '', area: w?.area };
  if (P) o.pop = P; if (G) { o.gdp = [G[0], Math.round(G[1] / 1e6)]; o.gdpH = (gdp[i3] || []).slice(-15).map(x => [x[0], Math.round(x[1] / 1e6)]); } if (I) { o.inf = [I[0], +I[1].toFixed(1)]; o.infH = (inf[i3] || []).slice(-10).map(x => [x[0], +x[1].toFixed(1)]); }
  if (cc) { o.cur = [cc, cur.of(cc), w.currencies[cc].symbol]; if (FX.now?.[lc]) o.fx = [FX.now[lc], FX.m1?.[lc] ?? null, FX.y1?.[lc] ?? null].map(x => x && +x.toPrecision(6)); }
  if (CAPS[id]) { o.cll = CAPS[id].slice(0, 2); o.tz = CAPS[id][2]; }
  { const f = (w?.borders || []).map(x => x === 'UNK' ? 'XK' : Object.keys(wc).find(k => wc[k].cca3 === x)).filter(Boolean); if (f.length) o.bd = f; if (w?.languages) o.lg = Object.keys(w.languages); }
  o.bl = blocos.filter(b => b.c.split(' ').includes(id)).map(b => b.id); list.push(o);
}
const rk = [...list].filter(c => c.gdp).sort((a, b) => b.gdp[1] - a.gdp[1]); rk.forEach((c, i) => c.gr = i + 1);
[...list].filter(c => c.pop).sort((a, b) => b.pop[1] - a.pop[1]).forEach((c, i) => c.pr = i + 1);
const known = new Set(list.map(c => c.id));
const par = { GF:'FR', PM:'FR', WF:'FR', PF:'FR', TF:'FR', BL:'FR', MF:'FR', GU:'US', MP:'US', VI:'US', AS:'US', AW:'NL', CW:'NL', SX:'NL', FO:'DK', GG:'GB', JE:'GB', IM:'GB', BM:'GB', KY:'GB', VG:'GB', TC:'GB', AI:'GB', MS:'GB', SH:'GB', PN:'GB', GS:'GB', IO:'GB', HM:'AU', NF:'AU', NU:'NZ', CK:'NZ', AX:'FI' };
writeFileSync(OUT + 'data/countries.json', JSON.stringify({ ids: ids.map(i => known.has(i) ? i : par[i] || null), fxd: [FX.nowd, FX.m1d, FX.y1d], list, blocs: blocos.map(({ id, re, rc, c }) => ({ id, re, ...(rc && { rc }), c: c.split(' ') })) }));
console.log('sem ficha:', ids.filter(i => !known.has(i) && !par[i]).join(' '), '| blocos sem ficha:', [...new Set(blocos.flatMap(b => b.c.split(' ')))].filter(i => !known.has(i)).join(' '), '| sem PIB:', list.filter(c => !c.gdp).map(c => c.id).join(' '));
for (const c of blocos) console.log(c.id, c.c.split(' ').length);

// bandeiras
const cw = 96, ch = 72, cols = 16, comp = [], pos = {};
let n = 0; for (const c of list) { const file = `${A}/npm/node_modules/flag-icons/flags/4x3/${c.id.toLowerCase()}.svg`; if (!existsSync(file)) { console.log('sem bandeira', c.id); continue; } comp.push({ input: await sharp(file, { density: 60 }).resize(cw, ch, { fit: 'fill' }).png().toBuffer(), left: (n % cols) * cw, top: Math.floor(n / cols) * ch }); pos[c.id] = n++; }
await sharp({ create: { width: cols * cw, height: Math.ceil(n / cols) * ch, channels: 3, background: '#fff' } }).composite(comp).webp({ quality: 86 }).toFile(OUT + 'assets/flags.webp');
writeFileSync(OUT + 'data/flags.json', JSON.stringify({ cols, rows: Math.ceil(n / cols), pos }));

// estrelas reais até magnitude 6
const st = JSON.parse(readFileSync(A + '/npm/node_modules/d3-celestial/data/stars.6.json')).features.map(s => [+s.geometry.coordinates[0].toFixed(2), +s.geometry.coordinates[1].toFixed(2), s.properties.mag, +(+s.properties.bv || 0).toFixed(2)]);
writeFileSync(OUT + 'data/stars.json', JSON.stringify(st)); console.log('estrelas', st.length);

// texturas
for (const [src, out, q] of [['earth_day_4096.jpg', 'day', 84], ['earth_night_4096.jpg', 'night', 80], ['earth_bump_roughness_clouds_4096.jpg', 'relief', 80]]) for (const [w, s] of [[4096, ''], [2048, '-2k']]) await sharp(`${A}/${src}`).resize(w).jpeg({ quality: q, mozjpeg: true, chromaSubsampling: out === 'relief' ? '4:4:4' : '4:2:0' }).toFile(`${OUT}assets/${out}${s}.jpg`);
await sharp(A + '/moon_1024.jpg').resize(1024).jpeg({ quality: 80, mozjpeg: true }).toFile(OUT + 'assets/moon.jpg');
