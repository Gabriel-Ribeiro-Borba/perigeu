// Tradutor do robô: os modelos abertos do Firefox (Bergamot, MPL-2.0), que rodam em processador comum. Tudo passa pelo inglês.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { homedir } from 'node:os';
const BASE = 'https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/', DIR = process.env.MODELOS_TRAD || homedir() + '/modelos/trad/'; let reg;
/** Códigos de idioma do acervo que têm outro nome nos modelos. */
export const COD = { sr: 'hbs', hr: 'hbs', bs: 'hbs', 'sr-latn': 'hbs', me: 'hbs', iw: 'he', nn: 'no', nb: 'no', mk: 'bg' };
async function pega(caminho) { const arq = DIR + caminho.replace(/\//g, '_').replace(/\.gz$/, ''); if (existsSync(arq)) return readFileSync(arq); const r = await fetch(BASE + caminho, { signal: AbortSignal.timeout(90000) }); if (!r.ok) throw Error(`${r.status} ${caminho}`); const b = gunzipSync(Buffer.from(await r.arrayBuffer())); mkdirSync(DIR, { recursive: true }); writeFileSync(arq, b); return b; }
async function modelo(par) {
  reg ||= (async () => { const arq = DIR + 'modelos.json'; try { const r = await fetch(BASE + 'db/models.json', { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Error(r.status); const t = await r.text(); mkdirSync(DIR, { recursive: true }); writeFileSync(arq, t); return JSON.parse(t).models; } catch (e) { if (existsSync(arq)) return JSON.parse(readFileSync(arq)).models; throw e; } })();
  const l = ((await reg)[par] || []).filter(m => m.releaseStatus); if (!l.length) return null; const m = l.find(m => m.architecture === 'base-memory') || l[0], f = m.files, ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const [mod, lex, ...voc] = (await Promise.all([f.model, f.lexicalShortlist, ...(f.vocab ? [f.vocab] : [f.srcVocab, f.trgVocab])].map(x => pega(x.path)))).map(ab); return { model: mod, shortlist: lex, vocabs: voc, qualityModel: null, config: { 'gemm-precision': f.model.path.includes('alphas') ? 'int8shiftAlphaAll' : 'int8shiftAll' } };
}
export async function abre() {
  // o pacote diz que tudo nele é módulo ES, mas a pasta worker não é: sem este aviso o Node não a carrega
  const pasta = new URL('./worker/package.json', import.meta.resolve('@browsermt/bergamot-translator')); if (!existsSync(pasta)) writeFileSync(pasta, '{"type":"commonjs"}');
  const { TranslatorBacking } = await import('@browsermt/bergamot-translator'); class B extends TranslatorBacking { async loadModelRegistery() { return []; } }
  const w = await new B({ cacheSize: 0, useNativeIntGemm: false }).loadWorker(); let atual = '';
  return {
    /** Traduz uma lista de um idioma para outro; um dos dois tem de ser o inglês. Devolve null se não houver modelo. */
    async traduz(de, para, textos) {
      const par = `${COD[de] || de}-${para}`; if (atual !== par) { const b = await modelo(par); if (!b) return null; if (atual) { const [f, t] = atual.split('-'); await w.exports.freeTranslationModel({ from: f, to: t }); } await w.exports.loadTranslationModel({ from: par.split('-')[0], to: para }, b); atual = par; }
      return (await w.exports.translate({ models: [{ from: par.split('-')[0], to: para }], texts: textos.map(text => ({ text, html: false, qualityScores: false })) })).map(r => r.target.text.trim());
    },
    fecha: () => w.worker.terminate(),
  };
}
