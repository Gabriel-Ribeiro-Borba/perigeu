// Leitura em voz alta: uma só voz no site inteiro, gravada pelo robô (scripts/voz.py). O que ainda não foi gravado não é lido; a voz do aparelho não entra nunca.
import { extra } from './data.js'; import { I } from './i18n.js'; import { M } from './meu.js';
export const V = { toca: false }; let audio = null, vez = 0, indice = { clipes: {}, em: 0 }, ac;
/** Busca a lista do que está gravado; chame antes de usar temVoz(). */
export const prepara = async () => { if (Date.now() - indice.em < 3e5) return; try { indice = { ...await extra('voz/indice'), em: Date.now() }; } catch { indice.em = Date.now() - 24e4; } };
export const temVoz = id => !!indice.clipes?.[id]?.[I.l];
/** Há alguma gravação neste idioma? */
export const pode = () => temVoz('abre');
// Um único elemento de áudio, liberado no toque da pessoa: o iPhone só deixa tocar sem novo toque o elemento que já tocou uma vez.
const MUDO = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==', libera = () => { audio ||= new Audio(); audio.onended = audio.onerror = null; audio.src = MUDO; audio.play().catch(() => {}); };
export function para() { vez++; V.toca = false; if (audio) { audio.onended = audio.onerror = null; audio.pause(); } }
const som = src => new Promise((ok, no) => { audio ||= new Audio(); audio.src = src; audio.playbackRate = M.cfg('ritmo') || 1; audio.preservesPitch = true; audio.onended = ok; audio.onerror = no; audio.play().catch(no); });
/** Vinheta curta de abertura, feita na hora. */
export function vinheta() { try { ac ||= new AudioContext(); const z = ac.currentTime + .03; for (const [f, q, d, v] of [[293.7, 0, .5, .05], [440, .13, .5, .05], [587.3, .26, .9, .06], [880, .4, 1.1, .025]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, z + q); g.gain.exponentialRampToValueAtTime(v, z + q + .03); g.gain.exponentialRampToValueAtTime(.0001, z + q + d); o.connect(g).connect(ac.destination); o.start(z + q); o.stop(z + q + d + .05); } } catch {} return new Promise(r => setTimeout(r, 950)); }
/** Toca uma sequência de gravações pelos códigos delas, pulando o que não tem gravação. aoMudar(i) avisa qual está no ar. Devolve true se chegou ao fim. */
export async function le(ids, { aoMudar, abre } = {}) {
  para(); const me = ++vez; V.toca = true; libera(); if (abre) await vinheta(); await prepara(); for (let i = 0; i < ids.length; i++) { if (me !== vez) return false; if (!temVoz(ids[i])) continue; aoMudar?.(i); try { await som(`data/voz/${indice.clipes[ids[i]][I.l]}`); } catch {} if (me !== vez) return false; await new Promise(r => setTimeout(r, 260)); } if (me === vez) V.toca = false; return me === vez;
}
