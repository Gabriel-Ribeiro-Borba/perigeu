// Baixar uma tabela (CSV, que abre no Excel e no Google Planilhas) ou outro arquivo de texto, feito aqui no navegador.
import { I } from './i18n.js'; import { csv } from './core/planilha.js';
export function baixa(nome, texto, tipo) { const u = URL.createObjectURL(new Blob([texto], { type: tipo + ';charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
export const tabela = (nome, linhas) => baixa(`perigeu-${nome}.csv`, csv(linhas, (1.5).toLocaleString(I.loc)[1]), 'text/csv');
