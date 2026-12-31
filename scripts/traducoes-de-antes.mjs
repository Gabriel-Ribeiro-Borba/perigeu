// 31/12/2026: devolve à memória as traduções das notícias que voltaram ao acervo. Usa data/antes/trad, separada em publicar.yml. Pode ser apagado junto com aqueles passos.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const D = new URL('../data/', import.meta.url).pathname, le = f => existsSync(f) ? JSON.parse(readFileSync(f)) : {}; let n = 0;
if (existsSync(D + 'antes/trad')) { mkdirSync(D + 'trad', { recursive: true }); for (const f of readdirSync(D + 'antes/trad').filter(f => f.endsWith('.json'))) { const v = le(D + 'antes/trad/' + f), a = le(D + 'trad/' + f); for (const i in v) if (!(i in a)) { a[i] = v[i]; n++; } writeFileSync(D + 'trad/' + f, JSON.stringify(a)); } }
console.log('traduções de antes devolvidas:', n);
