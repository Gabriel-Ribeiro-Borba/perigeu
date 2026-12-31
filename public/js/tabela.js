// Baixar uma tabela (CSV, que abre no Excel e no Google Planilhas) ou outro arquivo de texto, feito aqui no navegador.
import { I } from './i18n.js';
export function baixa(nome, texto, tipo) { const u = URL.createObjectURL(new Blob([texto], { type: tipo + ';charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
/** linhas: listas de valores, a primeira é o cabeçalho. Texto que começa com sinal de conta ganha um apóstrofo, para a planilha não o executar. */
export function csv(linhas, decimal = (1.5).toLocaleString(I.loc)[1] || '.') { const sep = decimal === ',' ? ';' : ',', q = v => { if (v == null) return ''; let s = typeof v === 'number' ? String(v).replace('.', decimal) : String(v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /["\n\r;,]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }; return '\ufeff' + linhas.map(l => l.map(q).join(sep)).join('\r\n'); }
export const tabela = (nome, linhas) => baixa(`perigeu-${nome}.csv`, csv(linhas), 'text/csv');
