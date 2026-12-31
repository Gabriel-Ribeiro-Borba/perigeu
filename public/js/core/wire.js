// Transforma uma postagem de jornal no Bluesky em notícia do Perigeu. Devolve null se não servir.
import { classify, cleanTitle } from './classify.js';
import { saiu } from './fora.js';
// a manchete da reportagem entra inteira; quando só há o texto da postagem, mostramos no máximo este tanto
const MAXIMO = 140;
const URL_NO_TEXTO = /\s*(https?:\/\/\S+|\b[\w-]+(\.[\w-]+)+\/\S*)…?/g, COMECO = /^([\p{Extended_Pictographic}\u200d\ufe0f\s|:•-]+|(BREAKING|EXCLUSIVE|URGENTE|ÚLTIMA HORA|DERNIÈRE MINUTE|EILMELDUNG|AO VIVO|EN DIRECTO|DIRECT|LIVE|WATCH|VIDEO|VÍDEO|OPINION|OPINIÓN|ANALYSIS)\s*[:|•-]\s*)+/iu;
const FORA = /\b(crossword|podcast|newsletter|wordle|quiz|horoscope|recipe|best (books|movies|gifts)|gift guide|what to watch|obituar\w*|subscribe|assine|suscr[ií]bete|abonnez|la portada|bom dia|good morning|buenos d[ií]as)\b/i;
export function toItem(rec, did, rkey, src, countriesIn) {
  if (!rec || rec.reply || !src || saiu(src.s)) return null; const x = rec.embed?.external || rec.embed?.media?.external, texto = (rec.text || '').replace(URL_NO_TEXTO, '').replace(/\s+/g, ' ').trim();
  let doTexto = !x?.title; let t = cleanTitle((x?.title?.replace(URL_NO_TEXTO, '').trim() || texto.split(/(?<=[.!?])\s/)[0] || '').replace(COMECO, ''), src.s); if (t.length < 24) { t = cleanTitle(texto.replace(COMECO, ''), src.s); doTexto = true; } if (t.length < 24) return null; const mx = doTexto ? MAXIMO : 200; if (t.length > mx) t = t.slice(0, mx - 3).replace(/\s+\S*$/, '') + '…';
  const link = [x?.uri, ...(rec.facets || []).flatMap(f => f.features || []).map(f => f.uri)].find(u => /^https?:\/\//.test(u || '')), desc = `${x?.description || ''} ${x?.title ? texto : ''}`.slice(0, 500), l = rec.langs?.[0]?.slice(0, 2) && src.l === 'en' && !/^(en|pt|es)$/.test(rec.langs[0].slice(0, 2)) ? src.l : src.l;
  if (FORA.test(t)) return null; const c1 = classify(t, link || ''), c2 = c1 || classify(`${t}. ${desc}`, link || ''); if (!c2) return null;
  let c = countriesIn(t, l); if (!c.length) c = countriesIn(desc, l).slice(0, 2); if (src.h) { if (!c.length && c1) c = [src.h]; } if (!c.length) return null;
  return { i: 'b' + rkey, u: link || `https://bsky.app/profile/${did}/post/${rkey}`, t, s: src.s, l, d: Math.round(Math.min(Date.now(), Date.parse(rec.createdAt) || Date.now()) / 1000), k: c2.k, g: c2.tags, w: c2.score, c: c.slice(0, 4), o: 0, vivo: 1, top: 1 };
}
