// Conferência automática dos resumos: número ou nome próprio que não esteja nas manchetes derruba o texto.
import { COUNTRIES } from './geo.mjs';
const fold = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const PAISES = new Set(Object.values(COUNTRIES).flatMap(c => [c.n, c.en, c.es, c.cap, ...(c.dem || '').split(',')]).filter(Boolean).flatMap(x => fold(x).split(/[^\p{L}]+/u)).filter(x => x.length > 2).map(x => x.slice(0, 5)));
const LIVRES = new Set('chamb house court justi feder gener white casa branc blanc speak attor repub democ union asian asiat afric europ conte congr gover presi minis parla senad camar tribu supre estad unido unite state union europ onu un nacao nacio natio conse segur secur secre bank banco centr exerc army ejerc orien medio middl east africa ameri asia latin sul norte north south este oeste west otan nato brics g20 fmi imf unesc copa mundo mundi world cup inteli artif natal chris navid ano novo janei dezem decem dicie enero janua'.split(' '));
// palavras de ligação que só existem no outro idioma: acusam texto misturado
const FORA = { pt: /(^|[^\p{L}])(las|los|el|del|y|una|the|of|and|with|bn|mn|its|after)(?=$|[^\p{L}])/iu, es: /(^|[^\p{L}])(os|das|dos|não|uma|the|of|and|with|bn|its)(?=$|[^\p{L}])/iu, en: /(^|[^\p{L}])(las|los|del|não|uma|dos|das|para|com|que)(?=$|[^\p{L}])/iu };
// confusões que o modelo já cometeu: a União Europeia não tem Congresso (é o dos EUA)
const TROCA = /congresso d[ae] (ue|uni[aã]o europeia)|(eu|european union)('s)? congress|congreso de la (ue|uni[oó]n europea)/i;
export const misturado = (txt, l) => TROCA.test(txt) || !!FORA[l]?.test(txt.replace(/(?<=\p{L} )(El|Los|Las|The|Del) \p{Lu}/gu, ' '));
/** Quantas palavras seguidas o texto repete, iguais, de uma manchete. */
const pal = t => fold(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export function repete(txt, manchetes) { const w = pal(txt); let m = 0; for (const h of manchetes) { const s = ` ${pal(h).join(' ')} `; for (let i = 0; i + m < w.length; i++) while (i + m < w.length && s.includes(` ${w.slice(i, i + m + 1).join(' ')} `)) m++; } return m; }
export function confere(txt, manchetes, l) {
  if (l && misturado(txt, l)) return 'idioma misturado';
  if (repete(txt, manchetes) >= 10) return 'cópia de uma manchete, diga com outras palavras';
  const M = fold(manchetes.join(' \n ')), numeros = x => (x.match(/\d+(?:[.,]\d+)*/g) || []).map(n => n.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')), tem = new Set(numeros(M));
  for (const n of numeros(txt)) if (!tem.has(n) && !(+n > 1900 && +n < 2100 && M.includes(n))) return `número ${n}`;
  const toks = new Set(M.split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 1).map(x => x.slice(0, 5)));
  for (const f of txt.split(/(?<=[.!?:;"“”])\s+/)) for (const w of f.split(/[^\p{L}\p{N}’'-]+/u).slice(1)) { if (!/^\p{Lu}[\p{L}]{2,}/u.test(w)) continue; const q = fold(w).replace(/[^\p{L}]/gu, '').slice(0, 5); if (!toks.has(q) && !PAISES.has(q) && !LIVRES.has(q)) return `nome ${w}`; }
  return '';
}
/** Resumos de alianças feitos antes desta hora usavam notícias que não eram sobre o grupo: não valem mais. */
export const vencido = (k, g) => k.startsWith('b:') && g.at < 1798027800;
