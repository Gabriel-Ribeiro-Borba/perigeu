// Contas de compartilhar, sem tocar na tela: o texto do X e a notícia de um link.
/** Tamanho como o X conta: alfabeto latino vale 1, o resto vale 2. */
export const tamX = s => [...s].reduce((n, c) => { const p = c.codePointAt(0); return n + (p <= 4351 || (p >= 8192 && p <= 8205) || (p >= 8208 && p <= 8223) || (p >= 8242 && p <= 8247) ? 1 : 2); }, 0);
/** Postagem do X: tira manchetes até caber em 280, sem cortar frase no meio. */
export function postX(nome, vezes, manchetes) { const abre = `${nome[0].toUpperCase() + nome.slice(1)} está hoje com ${vezes} vezes a média de notícias dos últimos 30 dias. O que puxa:`; for (let n = Math.min(3, manchetes.length); n; n--) { const s = `${abre}\n\n${manchetes.slice(0, n).map((m, i) => `${i + 1}) ${m}`).join('\n')}`; if (tamX(s) <= 280) return s; } return abre.replace(' O que puxa:', ''); }
/** A notícia de um link compartilhado. O grupo pode ter trocado de manchete principal, então vale qualquer uma das que o formam; se já saiu do ar, a página abre só com o país. */
export const acha = (d, i, mundo = []) => { const l = [...mundo, ...d.stories]; return l.find(x => x.i === i) || l.find(x => x.a?.some(a => a.i === i)) || d.items.find(x => x.i === i) || null; };
