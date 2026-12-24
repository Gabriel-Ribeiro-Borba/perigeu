// Tradução das manchetes dentro do próprio navegador (Translator, no Chrome e no Edge de computador). Grátis e sem enviar nada para fora.
import { M } from './meu.js';
import { I } from './i18n.js';
/** Traduz uma manchete que acabou de chegar; falso se não der. */
export const passa = async (l, s) => { if (!T.on) return ''; const tr = await pega(l); try { return tr ? await tr.translate(s) : ''; } catch { return ''; } };
export const T = { pode: 'Translator' in self && !I.google, on: false, feito: new Map() }; const trs = new Map(), fila = new Map(); let rodando = false;
const pega = l => { if (!trs.has(l)) trs.set(l, (async () => { const o = { sourceLanguage: l, targetLanguage: I.l }; if (await self.Translator.availability(o) === 'unavailable') return null; return self.Translator.create(o); })().catch(() => null)); return trs.get(l); };
/** Liga ou desliga; devolve falso se este navegador não souber traduzir. */
export async function liga(v) { if (v && T.pode) { const a = await self.Translator.availability({ sourceLanguage: I.l === 'en' ? 'es' : 'en', targetLanguage: I.l }).catch(() => 'unavailable'); if (a === 'unavailable') T.pode = false; } T.on = v && T.pode; if (T.on) { varre(); T.ligou?.(); } return T.on || !v; }
/** Procura manchetes estrangeiras na tela e troca pelo texto no idioma de quem lê quando fica pronto. */
export function varre(raiz = document) { if (!T.on) return; for (const e of raiz.querySelectorAll('[data-tt]')) { const [l, i] = [e.dataset.tl, e.dataset.tt]; if (!l || l === I.l || e.dataset.ok) continue; if (T.feito.has(i)) aplica(e, T.feito.get(i)); else fila.set(i, [l, e.dataset.o || e.textContent]); } roda(); }
const aplica = (e, t) => { if (e.dataset.ok) return; e.title = e.textContent; e.lang = I.l; e.textContent = t; e.dataset.ok = 1; };
async function roda() { if (rodando) return; rodando = true; for (const [i, [l, t]] of fila) { fila.delete(i); const tr = await pega(l); if (!tr) continue; try { const r = await tr.translate(t); T.feito.set(i, r); document.querySelectorAll(`[data-tt="${CSS.escape(i)}"]`).forEach(e => aplica(e, r)); } catch {} } rodando = false; if (fila.size) roda(); }
// Tudo no idioma de quem lê: onde o navegador sabe traduzir, começa sozinha. Baixar o idioma exige um toque na página, e quem economiza dados fica sem.
export function comeca() { if (!T.pode || M.cfg('orig') || M.cfg('dados') || navigator.connection?.saveData) return; (async () => { const a = await self.Translator.availability({ sourceLanguage: I.l === 'en' ? 'es' : 'en', targetLanguage: I.l }).catch(() => ''); if (a === 'available') await liga(true); else if (a) addEventListener('pointerdown', () => liga(true), { once: true }); })(); }
