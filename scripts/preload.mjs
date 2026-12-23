// Escreve em public/index.html a lista de módulos que o site usa ao abrir, para o navegador baixar todos de uma vez
// em vez de descobrir um a um. Rode depois de criar, apagar ou renomear arquivos em public/js; npm test acusa se a lista ficar velha.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../public/', import.meta.url);
export function modulos(entrada = 'js/main.js') {
  const v = new Set(), anda = f => {
    if (v.has(f)) return; v.add(f); const s = readFileSync(new URL(f, P), 'utf8');
    for (const m of s.matchAll(/(?:^|[;\n])\s*(?:import|export)\s*(?:[^'";]*?from\s*)?['"](\.[^'"]+)['"]/g)) anda(new URL(m[1], new URL(f, 'http://x/')).pathname.slice(1));
  }; anda(entrada); return [...v].filter(f => f !== entrada).sort();
}
export const linhas = () => modulos().map(f => `<link rel="modulepreload" href="${f}">`).join('');
if (process.argv[1]?.endsWith('preload.mjs')) {
  const f = new URL('index.html', P); let s = readFileSync(f, 'utf8'); const bloco = `<!--modulos-->${linhas()}<!--/modulos-->`;
  s = s.includes('<!--modulos-->') ? s.replace(/<!--modulos-->.*?<!--\/modulos-->/s, () => bloco) : s.replace('</head>', () => bloco + '\n</head>'); writeFileSync(f, s); console.log(modulos().length, 'módulos');
}
