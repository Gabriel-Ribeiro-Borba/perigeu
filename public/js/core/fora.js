// Pedidos de veículos. Escreva o endereço do site (exemplo: 'jornal.com.br') e envie: vale para as notícias novas, para as que já estavam
// guardadas e para o fio ao vivo, com todos os endereços do mesmo site (www, blogs, seções). As duas listas começam vazias: nada sai sem um pedido.
/** Quem pediu para não aparecer no Perigeu. */
export const FORA = [];
/** Quem aceita aparecer, mas pediu para não mostrarmos as suas fotos. */
export const SEM_FOTO = [];
export const saiu = (s, lista = FORA) => lista.some(f => s === f || s.endsWith('.' + f) || s.startsWith(f + '/'));
// endereços alugados por muitos sites para guardar imagens: não dizem de quem é a foto
const ALUGADO = /(cloudfront\.net|amazonaws\.com|townnews\.com|\bwp\.com|googleusercontent\.com|kreatio\.com|cloudinary\.com|akamai\w*\.net|imgix\.net|fastly\.net|arcpublishing\.com|blogspot\.com|bigcommerce\.com|cdninstagram\.com|b-cdn\.net|azureedge\.net|windows\.net|digitaloceanspaces\.com)$/;
/** Dono de uma foto guardada antes de anotarmos o crédito: o veículo da notícia ou, se houver mais de um, o site onde a foto está. */
export function dono(a, src = {}) {
  if (!a.x?.length) return a.s; const did = a.m.match(/plain\/(did:[^/]+)/)?.[1]; if (did) return src[did]?.s || 'bsky.app';
  let h; try { h = new URL(a.m).hostname; } catch { return a.s; } const curto = s => s.replace(/^www\./, '').split('/')[0], perto = s => { s = curto(s); return h === s || h.endsWith('.' + s) || a.m.includes('/' + s + '/') || a.m.includes('/www.' + s + '/'); };
  return [a.s, ...a.x.map(x => x.s)].find(perto) || (ALUGADO.test(h) ? a.s : h.replace(/^www\./, ''));
}
