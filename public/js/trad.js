// Tradução das manchetes dentro do próprio navegador (Translator, no Chrome e no Edge de computador). Grátis e sem enviar nada para fora.
import { M } from './meu.js';
export const T = { pode: 'Translator' in self, on: false, feito: new Map() }; const trs = new Map(), fila = new Map(); let rodando = false;
const pega = l => { if (!trs.has(l)) trs.set(l, (async () => { const o = { sourceLanguage: l, targetLanguage: 'pt' }; if (await self.Translator.availability(o) === 'unavailable') return null; return self.Translator.create(o); })().catch(() => null)); return trs.get(l); };
/** Liga ou desliga; devolve falso se este navegador não souber traduzir. */
export async function liga(v) { if (v && T.pode) { const a = await self.Translator.availability({ sourceLanguage: 'en', targetLanguage: 'pt' }).catch(() => 'unavailable'); if (a === 'unavailable') T.pode = false; } T.on = v && T.pode; M.trad = T.on; if (T.on) varre(); return T.on || !v; }
/** Procura manchetes estrangeiras na tela e troca pelo texto em português quando fica pronto. */
export function varre(raiz = document) { if (!T.on) return; for (const e of raiz.querySelectorAll('[data-tt]')) { const [l, i] = [e.dataset.tl, e.dataset.tt]; if (!l || l === 'pt' || e.dataset.ok) continue; if (T.feito.has(i)) aplica(e, T.feito.get(i)); else fila.set(i, [l, e.dataset.o || e.textContent]); } roda(); }
const aplica = (e, t) => { if (e.dataset.ok) return; e.title = 'Original: ' + e.textContent; e.textContent = t; e.dataset.ok = 1; };
async function roda() { if (rodando) return; rodando = true; for (const [i, [l, t]] of fila) { fila.delete(i); const tr = await pega(l); if (!tr) continue; try { const r = await tr.translate(t); T.feito.set(i, r); document.querySelectorAll(`[data-tt="${CSS.escape(i)}"]`).forEach(e => aplica(e, r)); } catch {} } rodando = false; if (fila.size) roda(); }
// Quem já ligou antes continua com ela ligada. Na primeira visita, só começa sozinha se o navegador já tiver o idioma baixado.
if (T.pode) (async () => { if (M.trad) return addEventListener('pointerdown', () => liga(true), { once: true }); if (M.tradEscolhida) return; if (await self.Translator.availability({ sourceLanguage: 'en', targetLanguage: 'pt' }).catch(() => '') === 'available') await liga(true); })();
