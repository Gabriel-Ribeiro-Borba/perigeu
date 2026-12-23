// Leitor do GDELT 2.0 (Global Knowledge Graph): portais do mundo todo, a cada 15 minutos.
// Dados abertos: https://www.gdeltproject.org — citar e linkar o projeto ao usar.
import { inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { classify, cleanTitle } from './classify.mjs';

const BASE = process.env.GDELT_BASE || 'https://storage.googleapis.com/data.gdeltproject.org';
const FIPS = JSON.parse(readFileSync(new URL('./fips.json', import.meta.url)));
const LANG = { por:'pt', eng:'en', spa:'es', fra:'fr', deu:'de', ita:'it', rus:'ru', zho:'zh', jpn:'ja', kor:'ko', ara:'ar', tur:'tr', ukr:'uk', pol:'pl', nld:'nl', ell:'el', hin:'hi', ron:'ro', bul:'bg', srp:'sr', hrv:'hr', swe:'sv', dan:'da', fin:'fi', nor:'no', ces:'cs', slk:'sk', slv:'sl', hun:'hu', vie:'vi', ind:'id', fas:'fa', heb:'he', ben:'bn', tha:'th', sqi:'sq', cat:'ca', urd:'ur', msa:'ms', lit:'lt', lav:'lv', est:'et', kat:'ka', hye:'hy', aze:'az', mkd:'mk', bos:'bs', tam:'ta', tel:'te', mar:'mr', guj:'gu', kan:'kn', mal:'ml', pan:'pa', nep:'ne', sin:'si', mon:'mn', isl:'is', glg:'gl', swa:'sw', som:'so', kaz:'kk' };

// lugares que a tradução automática inventa (em espanhol, "sede" vira "Suede")
const BADLOC = /^(Suede$|Se, Sweden)|\b(gulf of mexico|golfo d[eo] m[eé]xico|gulf of america)\b/i;

const LOCAL = /(g1\.globo\.com\/[a-z]{2}\/|\/(local|locais|cidades?|municipios?|regional|regiao|region(es)?|metro|county|crime|police|polic[ií]a|policial|sucesos|judiciales|cotidiano|community|communities|cronaca|seguridad)\b)/i;
export const slotName = ms => new Date(ms).toISOString().replace(/[-:T]/g, '').slice(0, 14);
export const slotTime = s => Date.UTC(+s.slice(0,4), +s.slice(4,6)-1, +s.slice(6,8), +s.slice(8,10), +s.slice(10,12), +s.slice(12,14));
export const urlFor = (slot, tr) => `${BASE}/gdeltv2/${slot}${tr ? '.translation' : ''}.gkg.csv.zip`;

export async function latestSlot(tr) {
  const r = await fetch(`${BASE}/gdeltv2/lastupdate${tr ? '-translation' : ''}.txt`, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('GDELT lastupdate ' + r.status);
  return (await r.text()).match(/(\d{14})[\w.]*\.gkg\.csv/)?.[1];
}

function unzip(buf) { // arquivo .zip com uma única entrada
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  const cd = buf.readUInt32LE(e + 16), size = buf.readUInt32LE(cd + 20), lh = buf.readUInt32LE(cd + 42);
  const start = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28);
  return inflateRawSync(buf.subarray(start, start + size));
}
export function hash(s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return ((a >>> 0).toString(36) + (b >>> 0).toString(36)); }

export async function loadSlot(slot, tr) {
  const r = await fetch(urlFor(slot, tr), { signal: AbortSignal.timeout(90000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GDELT ' + r.status);
  return parse(unzip(Buffer.from(await r.arrayBuffer())), slotTime(slot));
}

function parse(buf, slotMs) {
  const out = []; let total = 0, pos = 0;
  while (pos < buf.length) {
    let nl = buf.indexOf(10, pos); if (nl < 0) nl = buf.length;
    const line = buf.toString('utf8', pos, nl); pos = nl + 1;
    const c = line.split('\t'); if (c.length < 27) continue; total++;
    const url = c[4]; if (!/^https?:\/\//.test(url)) continue;
    const tm = c[26].match(/<PAGE_TITLE>([\s\S]*?)<\/PAGE_TITLE>/); if (!tm) continue;
    const title = cleanTitle(tm[1], c[3]); if (title.length < 24 || title.length > 260) continue;
    const tone = c[15].split(','), words = +tone[6] || 300;
    const cl = classify(title, url, c[8], words); if (!cl) continue;
    // países citados, com peso por posição no texto
    const by = new Map(); let sum = 0;
    for (const l of c[10].split(';')) {
      const f = l.split('#'); if (f.length < 9) continue;
      const iso = FIPS[f[2]]; if (!iso || BADLOC.test(f[1])) continue;
      const off = +f[8] || 0, w = off < 350 ? 3 : off < 1200 ? 1.6 : 1;
      let o = by.get(iso); if (!o) by.set(iso, o = { w: 0, pt: null });
      o.w += w; sum += w;
      if (!o.pt && f[0] !== '1' && f[5]) o.pt = [Math.round(f[5] * 100) / 100, Math.round(f[6] * 100) / 100];
    }
    if (!sum) continue;
    if (cl.k === 'g' && by.size < 2 && !cl.hit) continue; // crime local costuma se disfarçar de "conflito"
    const cs = [...by].sort((a, b) => b[1].w - a[1].w).filter(([, o], i) => i === 0 || (o.w / sum >= .14 && o.w >= 2)).slice(0, 5);
    let d = slotMs - 6e5; const ts = c[26].match(/<PAGE_PRECISEPUBTIMESTAMP>(\d{14})</);
    if (ts) { const p = slotTime(ts[1]); if (p <= slotMs + 6e5) { if (slotMs - p > 5 * 864e5) continue; d = p; } }
    const lm = c[25].match(/srclc:(\w{3})/), lang = lm ? (LANG[lm[1]] || lm[1]) : 'en';
    const ents = new Map();
    for (const n of c[12].split(';')) { const i = n.lastIndexOf(','); const e = n.slice(0, i); if (e.length > 4 && e.length < 40 && e.includes(' ')) ents.set(e, (ents.get(e) || 0) + 1); }
    const en = [...ents].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
    const img = /^https:\/\/[^\s"'<>]+$/.test(c[18]) && c[18].length < 400 && !/logo|default|fb\.png|placeholder|og-?image\.(png|jpg)$/i.test(c[18]) ? c[18] : undefined;
    out.push({ i: hash(url), u: url, t: title, s: c[3].replace(/^www\./, ''), l: lang, d: Math.round(Math.min(d, slotMs, Date.now()) / 1000), k: cl.k, g: cl.tags, w: LOCAL.test(url) ? Math.round(cl.score * 5) / 10 : cl.score,
      c: cs.map(x => x[0]), p: cs[0][1].pt || undefined, o: Math.round(+tone[0] * 10) / 10, m: img, e: en });
  }
  return { items: out, total };
}
