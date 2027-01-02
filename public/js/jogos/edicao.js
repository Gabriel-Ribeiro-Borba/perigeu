// Quais jogos existem na edição de agora. A primeira página e a central leem daqui; é leve, sem carregar os jogos.
import { DOBRO, I, M, daEdicao, edicao, hoje, material, proxima, sorte } from './nucleo.js'; import { propria } from '../i18n.js'; import { fold } from '../util.js';
export { hoje };
export const temPalavra = () => propria('jogo.palavras'), temLacuna = l => !['ja', 'zh', 'ar', 'hi'].includes(l);
/** Jogos que esta edição não conseguiu montar, por falta de material. Vale só para a edição e o idioma em que faltou. */
const SEM = new Set(), ch = k => `${edicao()}|${I.l}|${k}`;
const serve = k => (k !== 'palavra' || temPalavra()) && (k !== 'lacuna' || temLacuna(I.l)) && (!M.cfg('lista') || !['orbita', 'onde'].includes(k));
export const edicaoDeHoje = () => { const e = daEdicao(serve, k => !SEM.has(ch(k))); DOBRO.k = e.destaque; return e; };
/** O jogo não teve material: sai da lista desta edição e outro entra no lugar. Sem internet não conta. */
export function faltou(ctx, k) { if (navigator.onLine !== false) SEM.add(ch(k)); ctx.vai('jogos'); }
/** Cinco manchetes com mais de cinco dias entre elas, para a Linha do tempo. */
export function datadas(j, r = sorte('ordem')) { const meu = j.lin.filter(a => a.l === I.l), l = []; for (const a of r.mix(meu.length > 4 ? meu : j.lin.filter(a => a.l === 'en' || a.l === I.l))) { if (l.every(b => Math.abs(a.d - b.d) > 5 * 86400)) l.push(a); if (l.length === 5) break; } return l; }
/** Palavra que vale esconder: minúscula, longa e que apareça uma vez só na manchete. */
const candidatas = s => (s.match(/(?<=^|[\s“"'(])[\p{Ll}]{6,}(?=$|[\s,.;:!?”"')])/gu) || []).filter(w => s.split(w).length === 2);
/** Manchetes com uma palavra escondida e três falsas parecidas, para a Manchete incompleta. */
export function lacunas(j, N = 6) {
  const r = sorte('lacuna'), v = new Set(), h = r.mix(j.meus).filter(a => a.t.length > 40 && a.t.length < 130 && candidatas(a.t).length && !v.has(fold(a.t).slice(0, 30)) && v.add(fold(a.t).slice(0, 30))), lingua = a => h.filter(b => b.l === a.l), l = [];
  for (const a of h) { if (l.length === N) break; const w = r.um(candidatas(a.t)), falsas = [...new Set(r.mix(lingua(a).filter(b => b !== a).flatMap(b => candidatas(b.t))).filter(x => !a.t.includes(x) && x.slice(0, 4) !== w.slice(0, 4) && x.slice(-1) === w.slice(-1) && Math.abs(x.length - w.length) < 4))].slice(0, 3); if (falsas.length < 3) continue; l.push({ a, w, o: r.mix([w, ...falsas]) }); } return l;
}
/** Confere o material da edição antes de a pessoa tocar em um jogo. Devolve true se a lista mudou. */
export async function verifica() { const antes = edicaoDeHoje().lista.join(); try { const j = await material(); for (const [k, ok] of [['ordem', datadas(j).length > 4], ['lacuna', !temLacuna(I.l) || lacunas(j).length > 2], ['onde', new Set(j.meus.map(a => a.c)).size > 5]]) if (!ok) SEM.add(ch(k)); } catch {} return edicaoDeHoje().lista.join() !== antes; }
/** Chama f quando entrar a próxima edição (9h e 21h de Brasília), com a página aberta. */
let virada; export function aoVirar(f) { clearTimeout(virada); virada = setTimeout(f, proxima() + 500); }
