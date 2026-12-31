// Veículos que pediram para não aparecer no Perigeu. Escreva o endereço do site (exemplo: 'jornal.com.br') e envie: vale para as notícias novas,
// para as que já estavam guardadas e para o fio ao vivo, com todos os endereços do mesmo site (www, blogs, seções).
export const FORA = [];
export const saiu = (s, lista = FORA) => lista.some(f => s === f || s.endsWith('.' + f) || s.startsWith(f + '/'));
