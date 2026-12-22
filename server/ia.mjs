// Explicações e traduções com o Claude (opcional). Só liga se houver ANTHROPIC_API_KEY.
import { PROMPTS } from '../public/js/ai.js';
import { D } from '../public/js/data.js';
import { COUNTRIES } from './geo.mjs';
D.byId = COUNTRIES;

const MODEL = process.env.PERIGEU_MODELO || 'claude-opus-5-6', LIMITE = +(process.env.PERIGEU_IA_LIMITE_DIA || 150);
let client = null; export let ligada = false;
export async function iniciar() { if (!process.env.ANTHROPIC_API_KEY) return false; try { const { default: Anthropic } = await import('@anthropic-ai/sdk'); client = new Anthropic({ timeout: 180000 }); ligada = true; } catch (e) { console.error('IA desligada:', e.message); } return ligada; }

const str = { type: 'string' }, obj = (p, r = Object.keys(p)) => ({ type: 'object', properties: p, required: r, additionalProperties: false });
const SCHEMA = {
  agora: obj({ panorama: str, noticias: { type: 'array', items: obj({ titulo: str, quando: str, topico: { type: 'string', enum: ['g', 'p', 'e'] }, o_que: str, por_que: str, conexao: str, fonte: str, url: str }) } }),
  explicar: obj({ o_que: str, contexto: str, por_que: str, olho: str }),
  traduzir: obj({ textos: { type: 'array', items: str } }),
};
const TTL = { agora: 15 * 6e4, explicar: 12 * 36e5, traduzir: 36e5 }, cache = new Map(), voo = new Map(); let dia = '', usados = 0;
export const erro = (status, m) => Object.assign(Error(m), { status });

async function chamar(mode, arg) {
  const hoje = new Date().toISOString().slice(0, 10); if (hoje !== dia) { dia = hoje; usados = 0; } if (usados >= LIMITE) throw erro(429, 'O limite de explicações de hoje foi atingido. Volte amanhã.'); usados++;
  const web = mode !== 'traduzir', messages = [{ role: 'user', content: PROMPTS[mode](arg) }];
  const req = { model: MODEL, max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA[mode] } }, ...(web && { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 4 }] }) };
  let r = await client.beta.messages.create({ ...req, messages }), box;
  for (let i = 0; i < 3 && r.stop_reason === 'pause_turn'; i++) { messages.push({ role: 'assistant', content: r.content }); box = r.container?.id || box; r = await client.beta.messages.create({ ...req, messages, ...(box && { container: box }) }); }
  if (r.stop_reason !== 'end_turn') throw erro(502, 'A explicação não ficou pronta. Tente de novo em um minuto.');
  const out = JSON.parse(r.content.filter(b => b.type === 'text').at(-1).text); return mode === 'traduzir' ? out.textos : out;
}
export async function responder(mode, key, arg) {
  if (!ligada) throw erro(503, 'As explicações com IA não estão ligadas neste site.'); const k = mode + key, c = cache.get(k); if (c && Date.now() - c.at < TTL[mode]) return c.v; if (voo.has(k)) return voo.get(k);
  const p = chamar(mode, arg).then(v => { cache.set(k, { v, at: Date.now() }); if (cache.size > 800) cache.delete(cache.keys().next().value); return v; }).finally(() => voo.delete(k)); voo.set(k, p); return p;
}
