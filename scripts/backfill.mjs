import { Store } from '../server/store.mjs';
import { backfill } from '../server/ingest.mjs';
const s = new Store(new URL('../data/store.json.gz', import.meta.url).pathname);
console.time('coleta'); const n = await backfill(s, { full: +process.argv[2] || 24 }, console.log); console.timeEnd('coleta');
console.log(n, 'arquivos novos;', s.items.size, 'notícias');
