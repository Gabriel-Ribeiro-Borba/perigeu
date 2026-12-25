// Lê as postagens do fio ao vivo numa linha de trabalho separada da página. A primeira mensagem traz os países; as seguintes, uma postagem cada.
import { makeGeo } from './geo.js';
import { toItem } from './wire.js';
let geo = null;
onmessage = e => { if (!geo) { geo = makeGeo(e.data); return; } const [n, ...p] = e.data; let a = null; try { a = toItem(...p, geo); } catch {} postMessage([n, a]); };
