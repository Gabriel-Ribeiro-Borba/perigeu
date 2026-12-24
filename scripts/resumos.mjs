// Resumos escritos por um modelo de linguagem aberto (Gemma, licença Apache 2.0), rodando na própria máquina do robô, sem chave e sem custo.
// Entram só manchetes; sai um resumo de duas frases em português e inglês (as histórias principais também em espanhol). Nada é publicado sem passar por três conferências:
// números e nomes próprios precisam estar nas manchetes, e o próprio modelo relê se cada afirmação tem apoio nelas.
// Uso: node scripts/resumos.mjs <segundos> <modelo.gguf>   (guarda em data/ia/resumos.json)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Store, rank } from '../server/store.mjs';
import { COUNTRIES } from '../server/geo.mjs';
import { confere, misturado, vencido } from '../server/confere.mjs';
const raiz = new URL('..', import.meta.url).pathname, [seg = 420, modelo] = process.argv.slice(2), fim = Date.now() + seg * 1000, ARQ = raiz + 'data/ia/resumos.json';
mkdirSync(raiz + 'data/ia', { recursive: true });
const G = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ)) : {}, s = new Store(raiz + 'data/store.json.gz'), now = Date.now() / 1000, idx = s.index();
for (const k in G) if (vencido(k, G[k]) || ['pt', 'en', 'es'].some(l => typeof G[k][l] === 'string' && misturado(G[k][l], l))) delete G[k];
const blocos = JSON.parse(readFileSync(raiz + 'public/data/countries.json')).blocs, LE = new Set(['pt', 'en', 'es', 'fr', 'it', 'de']);
const fold = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), nome = (i, l) => COUNTRIES[i]?.[{ pt: 'n', en: 'en', es: 'es' }[l]] || COUNTRIES[i]?.n;

// ---------- o que resumir ----------
const pedidos = [], pede = (k, peso, arts, tema, validade) => {
  const v = new Set(), l = arts.filter(a => a && LE.has(a.l) && !v.has(fold(a.t).slice(0, 45)) && v.add(fold(a.t).slice(0, 45))).slice(0, 7); if (l.length < 3) return;
  const ids = l.map(a => a.i), g = G[k], novos = g ? ids.filter(i => !g.src.includes(i)).length : 9, idade = g ? now - g.at : 1e9; if (g) g.uso = now;
  if (g && (idade < validade || novos < 3)) return; pedidos.push({ k, peso: peso + Math.min(novos, 6) * .3, l, ids, tema });
};
const hist = s.worldStories(now, 48);
hist.forEach((h, n) => {
  const k = 'h:' + h.i; if (!G[k]) { const ids = new Set(h.a.map(a => a.i)), irma = Object.entries(G).find(([q, g]) => q.startsWith('h:') && now - g.at < 7 * 3600 && g.src.filter(i => ids.has(i)).length > 1); if (irma) { G[k] = { ...irma[1], uso: now }; return; } }
  pede(k, 12 - n * .16, h.a, l => ({ pt: 'este acontecimento', en: 'this event', es: 'este hecho' })[l], 5 * 3600);
});
// shot: duas frases, uma para o que aconteceu e outra para o que isso muda na vida de quem lê
hist.slice(0, 16).forEach((h, n) => pede('s:' + h.i, 13 - n * .3, h.a, () => h.g[0], 9 * 3600));
const al = s.aliancas(blocos, now); for (const b of blocos) { const g = G['b:' + b.id], ids = new Set(al[b.id].a.map(a => a.i)); if (g && !g.src.some(i => ids.has(i))) delete G['b:' + b.id]; } blocos.forEach((b, n) => pede('b:' + b.id, 7 - n * .08, al[b.id].a, l => b.n, 4 * 3600));
const [rel, man] = s.conexoes(now, idx, 420); rel.forEach((r, n) => { const junto = man[r.a + r.b].filter(a => a.c.slice(0, 3).includes(r.a) && a.c.slice(0, 3).includes(r.b)); pede(`r:${r.a}${r.b}`, 8.5 - n * .022, junto, l => `${nome(r.a, l)} / ${nome(r.b, l)}`, 7 * 3600); });
const st = s.stats(now); Object.entries(st).filter(([c]) => COUNTRIES[c]).sort((a, b) => b[1].n - a[1].n).slice(0, 110).forEach(([c], n) => pede('p:' + c, 6.6 - n * .05, (idx.get(c) || []).filter(a => now - a.d < 1.3 * 86400 && a.c[0] === c && 'gpec'.includes(a.k)).sort((a, b) => rank(b) - rank(a)).slice(0, 14), l => nome(c, l), 6 * 3600));
pedidos.sort((a, b) => b.peso - a.peso);
// rodízio: cada rodada só dá conta de uns 15 resumos, então histórias, alianças, conexões e países se revezam (quem é mais importante vem antes em cada grupo)
const filas = {}; for (const p of pedidos) (filas[p.k[0]] ||= []).push(p); pedidos.length = 0;
while (Object.values(filas).some(f => f.length)) for (const g of 'shsrbshp') if (filas[g]?.length) pedidos.push(filas[g].shift());
console.log(pedidos.length, 'pedidos na fila;', Object.keys(G).length, 'resumos guardados');

// ---------- modelo ----------
if (modelo && pedidos.length) {
  const { getLlama, LlamaChatSession } = await import('node-llama-cpp'), llama = await getLlama({ gpu: false, logLevel: 'error' }), m = await llama.loadModel({ modelPath: modelo }), ctx = await m.createContext({ contextSize: 2560, threads: 4 }), seq = ctx.getSequence();
  const texto = { type: 'string' }, formas = { 2: await llama.createGrammarForJsonSchema({ type: 'object', properties: { pt: texto, en: texto } }), 3: await llama.createGrammarForJsonSchema({ type: 'object', properties: { pt: texto, en: texto, es: texto } }) }, veredito = await llama.createGrammarForJsonSchema({ enum: ['sim', 'não'] });
  const SIS = 'Você é redator de uma agência de notícias. Resume só o que está escrito nas manchetes recebidas. Nunca acrescenta fatos, datas, cargos, causas ou opiniões que não estejam nelas. Atribui falas e acusações a quem as fez. Se as manchetes tratam de assuntos diferentes, fica com o que mais se repete e ignora o resto. Traduz tudo para o idioma pedido, sem deixar palavra estrangeira. Se uma manchete não estiver clara, não a usa. Escreve frases curtas, neutras e claras.';
  // por que cada assunto importa, já escrito e conferido (public/i18n/pt.txt): é a base do "e daí?"
  const IMPORTA = Object.fromEntries(readFileSync(raiz + 'public/i18n/pt.txt', 'utf8').split('\n').map(l => l.match(/^tag\.(\w+)\.q=(.+)$/)).filter(Boolean).map(m => [m[1], m[2]]));
  const formaS = await llama.createGrammarForJsonSchema({ type: 'object', properties: Object.fromEntries(['pt', 'en', 'es'].flatMap(l => [[l + '_fato', texto], [l + '_efeito', texto]])) }), abreS = r => Object.fromEntries(['pt', 'en', 'es'].map(l => [l, { o: (r[l + '_fato'] || '').trim(), i: (r[l + '_efeito'] || '').trim() }]));
  let ok = 0, fora = 0; const t0 = Date.now(); for (const p of pedidos) {
    if (Date.now() > fim - 45000) break; const mt = p.l.map(a => a.t), lista = mt.map(x => '- ' + x).join('\n'), ls = p.k[0] === 'h' ? ['pt', 'en', 'es'] : ['pt', 'en'], c = new LlamaChatSession({ contextSequence: seq, systemPrompt: SIS }), forma = formas[ls.length];
    if (p.k[0] === 's') { try { const T = p.tema(), ctxTema = IMPORTA[T] || '', M2 = [...mt, ctxTema]; let r, motivo; for (const temperature of [.2, .6]) {
      r = abreS(formaS.parse(await c.prompt(temperature < .5 ? `Manchetes sobre um mesmo fato:\n${lista}\n\nPor que esse assunto importa em geral: ${ctxTema}\n\nExplique para um amigo com preguiça de ler jornal, em português simples do Brasil. "fato": o que aconteceu, uma frase de até 22 palavras, só com o que está nas manchetes. "efeito": o que isso pode mudar para as pessoas, uma frase de até 24 palavras, sobre o efeito DESTE fato (preço, emprego, viagem, segurança, direitos ou o próximo passo provável), sem repetir a explicação geral, concreta e cautelosa, usando "pode" ou "tende a", sem inventar número, data nem nome. Sem gíria, sem exagero. Escreva o mesmo em português (pt_fato, pt_efeito), inglês (en_) e espanhol (es_).` : `Refaça tudo. O problema foi: ${motivo}. Use só nomes e números das manchetes, frases curtas e cada texto em um único idioma.`, { grammar: formaS, temperature, maxTokens: 460 })));
      motivo = ['pt', 'en', 'es'].flatMap(l => ['o', 'i'].map(k => { const x = r[l]?.[k] || ''; return x.length < 25 || x.length > 260 ? 'tamanho' : confere(x, M2, l); })).find(Boolean) || ''; if (!motivo || Date.now() > fim - 30000) break; }
      if (!motivo && veredito.parse(await c.prompt('Releia as manchetes. O que você escreveu em "fato" contradiz alguma manchete ou troca quem fez o quê? Ou "efeito" afirma como certo algo que é só possível?', { grammar: veredito, temperature: 0, maxTokens: 4 })) !== 'não') motivo = 'releitura';
      if (motivo) { fora++; console.log('descartado', p.k, motivo.slice(0, 90), '|', r.pt?.o, '|', r.pt?.i); } else { G[p.k] = { pt: r.pt, en: r.en, es: r.es, at: Math.round(Date.now() / 1000), uso: now, src: p.ids }; ok++; if (process.env.VERBOSO) console.log(`\n${p.k} ${((Date.now() - t0) / 1000).toFixed(0)}s\n${lista}\n=> ${r.pt.o}\n=> ${r.pt.i}\n   ${r.en.o} ${r.en.i}`); }
    } catch (e) { console.log('erro', p.k, e.message); } finally { c.dispose({ disposeSequence: false }); await seq.clearHistory(); } continue; }
    try {
      let r, motivo; for (const temperature of [.15, .7]) {
        r = forma.parse(await c.prompt(temperature < .5 ? `Manchetes recentes sobre ${p.tema('pt')}:\n${lista}\n\nEscreva um resumo de 2 frases curtas (no máximo 36 palavras no total) explicando o que está acontecendo. Responda em JSON com o mesmo resumo em português do Brasil ("pt")${ls[2] ? ', inglês ("en") e espanhol ("es")' : ' e inglês ("en")'}.` : `Refaça usando só palavras, nomes e números que aparecem nas manchetes. O problema foi: ${motivo}.`, { grammar: forma, temperature, maxTokens: 330 }));
        motivo = ls.map(l => (r[l]?.length > 40 && r[l].length < 420 ? confere(r[l], mt, l) : 'tamanho')).find(Boolean) || ''; if (!motivo || Date.now() > fim - 30000) break; }
      if (!motivo && veredito.parse(await c.prompt('Releia as manchetes e o resumo em português. Alguma frase do resumo contradiz uma manchete, troca quem fez o quê ou afirma algo que não está nelas?', { grammar: veredito, temperature: 0, maxTokens: 4 })) !== 'não') motivo = 'releitura';
      if (motivo) { fora++; console.log('descartado', p.k, motivo.slice(0, 90), '|', r.pt); if (G[p.k]) G[p.k].at = Math.round(now - 5 * 3600); continue; }
      G[p.k] = { ...Object.fromEntries(ls.map(l => [l, r[l].trim()])), at: Math.round(Date.now() / 1000), uso: now, src: p.ids }; ok++; if (process.env.VERBOSO) console.log(`\n${p.k} (${((Date.now() - t0) / 1000).toFixed(0)}s)\n${lista}\n=> ${r.pt}\n   ${r.en}`);
    } catch (e) { console.log('erro', p.k, e.message); } finally { c.dispose({ disposeSequence: false }); await seq.clearHistory(); }
  }
  console.log(ok, 'resumos novos,', fora, 'descartados');
}
for (const k in G) if (now - G[k].at > 3 * 86400 || now - (G[k].uso || G[k].at) > 86400) delete G[k];
writeFileSync(ARQ, JSON.stringify(G));
// ---------- roteiro da voz: tudo o que o site lê em voz alta, em todos os idiomas em que a voz sabe falar ----------
const VOZ = ['pt', 'en', 'es', 'fr', 'de', 'it', 'ru', 'ar', 'hi', 'ja', 'zh'], ler = f => existsSync(raiz + f) ? readFileSync(raiz + f, 'utf8') : '', TXT = Object.fromEntries(VOZ.map(l => [l, Object.fromEntries(ler(`public/i18n/${l}.txt`).split('\n').filter(x => x.includes('=')).map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]))])), TRAD = Object.fromEntries(VOZ.map(l => [l, JSON.parse(ler(`data/trad/${l}.json`) || '{}')]));
const ponto = t => t && t.trim().replace(/[.…]*$/, '') + (/[?!。？！।؟]$/.test(t.trim()) ? '' : '.'), paisDe = (c, l) => /^(pt|en|es)$/.test(l) ? nome(c, l) : new Intl.DisplayNames([l], { type: 'region' }).of(c), titulo = (h, l) => h.l === l ? h.t : h.a.find(a => a.l === l)?.t || TRAD[l][h.i];
const resumoL = (h, l) => { const g = G['h:' + h.i]; return g && (g[l] || (g.en && TRAD[l][`ia${g.at}${g.en.length}`])); }, frase = (h, l) => { const x = resumoL(h, l) || titulo(h, l); return x && `${paisDe(h.c[0], l)}. ${ponto(x)}`; };
/** O cartão do Shot: manchete, o que aconteceu e o que isso muda. */
const cartao = (h, l) => { const g = G['s:' + h.i], t = titulo(h, l), p = k => g && (g[l]?.[k] || TRAD[l][`s${k}${g.at}${h.i}`]), o = p('o'), q = p('i'); return t && o && q ? [ponto(t), ponto(o), ponto(TXT[l]['sh.i']), ponto(q)].join(' ') : undefined; };
const emTodos = (id, f, ls = VOZ) => ({ id, ...Object.fromEntries(ls.map(l => [l, f(l)]).filter(x => x[1])) }), TRES = VOZ.slice(0, 3);
writeFileSync(raiz + 'data/ia/roteiro.json', JSON.stringify({ clipes: [emTodos('abre', l => TXT[l]['vz.abre']), emTodos('fecha', l => TXT[l]['vz.fecha']), ...hist.slice(0, 24).flatMap((h, n) => [emTodos(h.i, l => frase(h, l), n < 12 ? VOZ : TRES), emTodos('s:' + h.i, l => cartao(h, l), n < 10 ? VOZ : TRES)]).filter(x => Object.keys(x).length > 1)] }));
if (modelo) process.exit(0);
