import { TAGS, TAG_IDS } from './themes.mjs';

const BAD_URL = /\/(sports?|esportes?|deportes?|sport-|football|futebol|soccer|cricket|tennis|entertainment|entretenimento|celebrit\w*|famosos|gente|lifestyle|horoscop\w*|recipes?|receitas|travel|viagem|obituar\w*|movies?|music|tv|television|cultura|culture|moda|fashion|beauty|games?|gaming|weather|auto(s|motive)?|food|arts?|kultur|unterhaltung|calcio|magazin|life|style|novelas?|loterias?|lottery)[\/\-.]/i;
const BAD_TITLE = /\b(horoscop\w*|hor[oó]scopo|futebol|football|soccer|cricket|nba|nfl|nhl|mlb|ufc|premier league|champions league|la liga|serie a|bundesliga|gol(s|es)?|goals?|striker|coach|t[eé]cnico do|treinador|quarterback|touchdown|playoffs?|box office|trailer|celebrity|red carpet|recipe|receita de|k-pop|taylor swift|netflix|loteria|mega-sena|lottery|powerball|crossword|wordle|obituary|bbb|novela|christmas (gifts?|recipes?|movies?|lights|tree)|best deals|black friday|murder(ed)?|stabb\w*|rap(e|ist)|child (abuse|porn\w*)|indecent|sex(ual)? (abuse|assault|offend\w*)|car crash|road accident|drunk driv\w*|robbery|homic[ií]dio|feminic[ií]dio|estupr\w*|crimes? sexua\w*|previs[aã]o do tempo|weather forecast|trading halt|pron[oó]stico del tiempo|malha fina|concurso p[uú]blico|vagas de emprego|obituaries|podcast|quiz|live updates: nf|procurados|tr[aá]fico de drogas|drug (bust|dealer|trafficking arrest)|preso por|presos em|es detenido|detenido por|man (jailed|arrested|charged|sentenced)|woman (arrested|charged|sentenced)|pleads guilty|wedding|casamento de|zod[ií]aco|santoral|efem[eé]rides|cotiza el d[oó]lar|d[oó]lar hoy|a cu[aá]nto (cotiza|cierra)|gold rate today|petrol price today|acidente de (carro|tr[aâ]nsito))\b/i;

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
  if (r === undefined) { r = TAG_IDS.filter(id => TAGS[id].gkg.test(theme)); themeCache.set(theme, r); }
  return r;
}

/** Classifica por título e (se houver) temas do GDELT. Devolve null se não for das três editorias. */
export function classify(title, url = '', v2themes = '', words = 300) {
  if (BAD_TITLE.test(title) || BAD_URL.test(url)) return null;
  const s = {}; let titleHits = 0;
  for (const id of TAG_IDS) if (TAGS[id].re.test(title)) { s[id] = 7; titleHits++; }
  if (v2themes) {
    const norm = Math.max(150, Math.min(words, 1500)) / 300;
    for (const part of v2themes.split(';')) {
      const i = part.lastIndexOf(','); if (i < 0) continue;
      const off = +part.slice(i + 1);
      for (const id of tagOf(part.slice(0, i))) s[id] = (s[id] || 0) + TAGS[id].w * (off < 700 ? 1.8 : 1) / norm;
    }
  }
  const k = { g: 0, p: 0, e: 0 };
  for (const id in s) k[TAGS[id].k] += Math.min(s[id], 14);
  const top = Object.entries(k).sort((a, b) => b[1] - a[1]);
  const score = top[0][1];
  if (score < (titleHits ? 7 : 13)) return null;
  const tags = Object.entries(s).filter(([, v]) => v >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  if (!tags.length) return null;
  return { k: top[0][0], hit: TAG_IDS.some(id => TAGS[id].k === top[0][0] && TAGS[id].re.test(title)), tags, score: Math.round((score + top[1][1] * .35 + titleHits * 2) * 10) / 10 };
}
