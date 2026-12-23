import { TAGS, TAG_IDS } from './themes.js';

const BAD_URL = /\/(horoscop\w*|recipes?|receitas|recetas|obituar\w*|loterias?|lottery|puzzles?|crosswords?|classifieds|coupons?|deals|shopping|advertorial|sponsored|branded-content|press-releases?)[\/\-.]/i;
const BAD_TITLE = /\b(horoscop\w*|hor[oó]scopo|recipe|receita de|loteria|mega-sena|lottery|powerball|crossword|wordle|obituary|obituaries|christmas (gifts?|recipes?|lights|tree)|best deals|black friday|cupom|coupon|rap(e|ist)|child (abuse|porn\w*)|indecent|sex(ual)? (abuse|assault|offend\w*|crimes?)|estupr\w*|crimes? sexua\w*|abuso sexual|abus[oe]s? sexue\w*|previs[aã]o do tempo|weather forecast|trading halt|pron[oó]stico del tiempo|malha fina|concurso p[uú]blico|vagas de emprego|podcast|quiz|live updates: nf|zod[ií]aco|santoral|efem[eé]rides|cotiza el d[oó]lar|d[oó]lar hoy|a cu[aá]nto (cotiza|cierra)|gold rate today|petrol price today|high school|varsity|jv (boys|girls)|(boys|girls)['’]? (basketball|soccer|wrestling|volleyball)|box scores?|injury report|betting odds|palpites?|onde assistir|how to watch|where to watch|d[oó]nde ver|a qu[eé] hora|player ratings|fantasy football|start or sit|power rankings|mock draft|prediction, odds)\b/i;

const NAMED = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', ndash:'–', mdash:'—', rsquo:'’', lsquo:'‘', rdquo:'”', ldquo:'“', hellip:'…', laquo:'«', raquo:'»',
  aacute:'á', eacute:'é', iacute:'í', oacute:'ó', uacute:'ú', atilde:'ã', otilde:'õ', ccedil:'ç', acirc:'â', ecirc:'ê', ocirc:'ô', agrave:'à', ntilde:'ñ', uuml:'ü', ouml:'ö', auml:'ä' };
export function decode(s) {
  for (let i = 0; i < 2 && s.includes('&'); i++)
    s = s.replace(/&#x([0-9a-f]+);/gi, (_, h) => cp(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => cp(+d)).replace(/&([a-z]+);/gi, (m, n) => NAMED[n] ?? NAMED[n.toLowerCase()] ?? m);
  return s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e]+/g, ' ').replace(/\s+/g, ' ').trim();
}
const cp = n => { try { return String.fromCodePoint(n); } catch { return ''; } };

// Tira o nome do site grudado no fim da manchete ("... - Portal X | Economia").
export function cleanTitle(raw, source = '') {
  let t = decode(raw).replace(/<[^>]+>/g, '').replace(/\s[-–|]\s\d{1,2}[\/.]\d{1,2}[\/.]\d{4}\b.*$/, '');
  const root = source.replace(/^www\./, '').split('.')[0].replace(/[^a-z0-9]/gi, '').toLowerCase();
  const lead = t.match(/^([^|]{3,28}?)\s+\|\s+(.{22,})$/u); if (lead && root.length > 3 && root.includes(lead[1].replace(/[^\p{L}\p{N}]/gu, '').toLowerCase())) t = lead[2];
  for (let i = 0; i < 3; i++) {
    const m = t.match(/^(.{22,}?)\s+(?:[|»•·]|[-–—])\s+([^|»•·]{2,48})$/u);
    if (!m) break;
    const tail = m[2], flat = tail.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
    const pipe = /[|»•·]\s+[^|»•·]*$/.test(t);
    if (pipe || (root.length > 2 && (flat.includes(root) || root.includes(flat))) || (tail.split(/\s+/).length <= 3 && /^\p{Lu}/u.test(tail) && !/\d/.test(tail))) t = m[1]; else break;
  }
  return t.trim();
}

const themeCache = new Map();
function tagOf(theme) {
  let r = themeCache.get(theme);
  if (r === undefined) { r = TAG_IDS.filter(id => TAGS[id].gkg?.test(theme)); themeCache.set(theme, r); }
  return r;
}

const bate = (t, title, url) => t.re.test(title) || t.rc?.test(title) || (url && t.url?.test(url));
/** Classifica por título, seção do endereço e (se houver) temas do GDELT. Devolve null se não servir. */
export function classify(title, url = '', v2themes = '', words = 300) {
  if (BAD_TITLE.test(title) || BAD_URL.test(url)) return null;
  const s = {}; let titleHits = 0;
  for (const id of TAG_IDS) { const T = TAGS[id]; if (T.re.test(title) || T.rc?.test(title)) { s[id] = (T.k === 's' ? 9 : 7) + (T.b || 0) * .4; titleHits++; } else if (url && T.url?.test(url)) s[id] = 6 + (T.b || 0) * .2; }
  if (v2themes) {
    const norm = Math.max(150, Math.min(words, 1500)) / 300;
    for (const part of v2themes.split(';')) {
      const i = part.lastIndexOf(','); if (i < 0) continue;
      const off = +part.slice(i + 1);
      for (const id of tagOf(part.slice(0, i))) s[id] = (s[id] || 0) + TAGS[id].w * (off < 700 ? 1.8 : 1) / norm;
    }
  }
  const k = { g: 0, p: 0, e: 0, c: 0, s: 0, v: 0 };
  for (const id in s) k[TAGS[id].k] += Math.min(s[id], 14);
  // tema do corpo do texto pesa menos quando o título ou a seção dizem que é esporte ou cultura
  if (k.s || k.v || k.c) for (const x of 'gpe') if (!TAG_IDS.some(id => TAGS[id].k === x && TAGS[id].re.test(title))) k[x] *= k.s >= 9 ? .25 : .5;
  const top = Object.entries(k).sort((a, b) => b[1] - a[1]), K = top[0][0], score = top[0][1], leve = 'csv'.includes(K);
  if (score < (leve ? 6 : titleHits ? 7 : 13)) return null;
  const tags = Object.entries(s).filter(([, v]) => v >= 3).sort((a, b) => (TAGS[b[0]].k === K) - (TAGS[a[0]].k === K) || b[1] - a[1]).slice(0, 4).map(x => x[0]);
  if (!tags.length || TAGS[tags[0]].k !== K) return null;
  return { k: K, hit: TAG_IDS.some(id => TAGS[id].k === K && bate(TAGS[id], title, url)), tags, score: Math.round((score + top[1][1] * .35 + titleHits * 2) * 10) / 10 };
}
