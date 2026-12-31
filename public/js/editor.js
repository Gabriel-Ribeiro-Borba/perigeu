// Mesa do dono (#boletim/editor): monta, com os dados do momento, o e-mail do dia e as postagens, prontos para copiar.
// Só em português e sem link no site. Nada é enviado daqui: a pessoa confere, copia e cola.
import { D, country } from './data.js';
import { acoes, app } from './folha.js';
import { destaques } from './capa.js';
import { cotas } from './mercados.js';
import { textos } from './boletim.js';
import { postX, tamX } from './core/partilha.js';
import { $, C, esc, fonte, inn, legivel, link, num, tag, title, the } from './util.js';
import { t } from './i18n.js';
const SITE = 'https://gabriel-ribeiro-borba.github.io/perigeu/', url = x => `${SITE}#${x.c[0].toLowerCase()}/${encodeURIComponent(x.i)}`;
/** Países em alta por motivo de geopolítica, política ou economia. */
const emAlta = () => Object.entries(D.world.stats).filter(([i, s]) => D.byId[i] && s.n >= 45 && s.r >= 1.3 && (s.g + s.p + s.e) / s.n > .5).sort((a, b) => b[1].r * Math.log10(b[1].n) - a[1].r * Math.log10(a[1].n)).slice(0, 4).map(x => x[0]);
async function doPais(id) { const d = await country(id), v = [], l = [...d.stories, ...d.items].filter(x => x.c[0] === id && 'gpe'.includes(x.k) && legivel(x) && Date.now() / 1000 - (x.d1 || x.d) < 129600); for (const x of l) { const m = title(x).trim(), p = new Set(m.toLowerCase().split(/\W+/).filter(w => w.length > 4)); if (m.length > 95 || /[\uFFFD]/.test(m) || v.some(y => [...y.p].filter(w => p.has(w)).length > 1)) continue; v.push({ m, p, x }); if (v.length === 3) break; } return v; }
const caixa = (id, tit, nota, txt) => `<section><h3>${tit}</h3><p class="small">${nota}</p><textarea class="mesat" id="${id}" rows="${Math.min(16, txt.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 62), 1))}" aria-label="${tit}">${esc(txt)}</textarea><button class="bt" data-act="mesac" data-x="${id}">Copiar</button></section>`;
const ECO = ['commodities', 'energia', 'comercio', 'mineracao', 'agro', 'inflacao', 'juros', 'sancoes', 'contas']; let carta = ''; const FALTA = '[abra a notícia e conte em uma frase o que aconteceu]';
export async function mesa(box, l) {
  if (!box) return; const hoje = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }), alta = emAlta(), eco = destaques().filter(x => !x.ed && legivel(x) && x.g.some(g => ECO.includes(g))).slice(0, 3), [E, cot] = await Promise.all([textos(eco), cotas().catch(() => null)]);
  carta = `<p>As três maiores tensões geopolíticas de ${hoje}, em um minuto de leitura.</p>${l.map(({ x, o, i }, n) => `<h3>${n + 1}. ${esc(C(x.c[0]).n)}: ${esc(tag(x.g[0]))}</h3><p>${esc(o || FALTA)}</p>${i ? `<p><strong>E daí?</strong> ${esc(i)}</p>` : ''}<p><a href="${esc(link(x))}">Ler em ${esc(fonte(x) || 'fonte')}</a> | <a href="${esc(url(x))}">Ver no globo</a></p>`).join('')}<p>Veja o mundo ao vivo no <a href="${SITE}">Perigeu</a>. Os resumos têm apoio de IA e partem das manchetes. Achou um erro? Responda este e-mail.</p>`;
  const assunto = `${l.map(({ x }) => C(x.c[0]).n).join(', ')}: as 3 tensões de ${hoje}`, um = l[0];
  box.innerHTML = `<section><h2>Mesa do editor</h2><p class="txt"><b>Confira antes de publicar.</b> As frases saem de manchetes e de IA, que pode errar ou misturar fatos. Abra a notícia, veja se bate e corrija no próprio quadro.</p></section>
  ${caixa('m-as', 'E-mail: assunto', 'Cole no campo de título do Substack.', assunto)}
  <section><h3>E-mail: texto</h3><p class="small">Clique no texto para corrigir. Depois copie e cole no corpo do Substack: títulos e links vão junto.</p><div class="mesah" id="m-tx" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto do e-mail">${carta}</div><button class="bt" data-act="mesah">Copiar</button></section>
  <section><h3>X: postagem do dia</h3><p class="small">Escolha o país. A conta compara as últimas 24 horas com a média dos 30 dias anteriores.</p><div class="filtro">${alta.map((i, n) => `<button data-act="mesap" data-id="${i}" aria-pressed="${!n}">${esc(C(i).n)} ${num(D.world.stats[i].r, 1)}×</button>`).join('') || 'Nenhum país está bem acima da média agora.'}</div><div id="m-x"></div></section>
  ${um ? caixa('m-vi', 'Vídeo de 30 segundos', 'Reels, TikTok e Shorts: grave a tela em pé e leia por cima.', `[0 a 3 s] Globo girando.\nO que está acontecendo ${inn(C(um.x.c[0]))} hoje?\n\n[3 a 8 s] Toque no país e deixe o globo aproximar.\n${um.o || FALTA}\n\n[8 a 18 s] Abra o Shot no cartão dessa notícia.\n[conte com as suas palavras quem está envolvido]\n\n[18 a 26 s] Mostre o quadro "E daí?".\n${um.i || '[diga em uma frase o que isso muda para quem assiste]'}\n\n[26 a 30 s] Volte ao globo.\nO mapa é grátis e está no link da bio.`) : ''}
  ${E.length ? caixa('m-li', 'LinkedIn: uma vez por semana', 'Troque o trecho entre colchetes pela sua leitura. É ela que faz alguém seguir você.', `O que o mapa de notícias mostrou para quem acompanha commodities, dólar e cadeias de suprimento:\n\n${E.map(({ x, o, i }, n) => `${n + 1}. ${o || FALTA}${i ? ` ${i}` : ''} (fonte: ${fonte(x)})`).join('\n\n')}${cot?.length ? `\n\nNo momento: ${cot.map(c => `${t(c.k)} ${c.v}`).join('; ')}.` : ''}\n\n[Sua leitura em duas frases: o que você acompanharia na próxima semana e por quê.]\n\nIsto é informação, não recomendação de investimento.`) + `<p class="small">No primeiro comentário: ${SITE}#mercados</p>` : ''}`;
  if (alta[0]) poeX(alta[0]);
}
async function poeX(id) { const b = $('#m-x'); if (!b) return; b.dataset.id = id; const v = await doPais(id).catch(() => []); if (!b.isConnected || b.dataset.id !== id) return; const s = postX(the(C(id)), num(D.world.stats[id].r, 1), v.map(y => `${y.m} (${fonte(y.x)})`)); b.innerHTML = caixa('m-xp', 'Postagem', `${tamX(s)} de 280 caracteres. São manchetes dos jornais: reescreva com as suas palavras. Junte um print ou 10 segundos do globo, nunca foto de jornal.`, s) + caixa('m-xc', 'Primeiro comentário', 'O link vai aqui, não na postagem.', `Mapa ao vivo, grátis: ${SITE}#${id.toLowerCase()}${v.length ? `\nFontes: ${[...new Set(v.map(y => fonte(y.x)))].join(', ')}` : ''}`); }
Object.assign(acoes, {
  mesac: b => app.copia($('#' + b.dataset.x).value, 'Copiado.'), mesap: b => { for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); poeX(b.dataset.id); },
  mesah: async () => { const e = $('#m-tx'); try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([e.innerHTML], { type: 'text/html' }), 'text/plain': new Blob([e.innerText], { type: 'text/plain' }) })]); app.aviso('Copiado.'); } catch { app.copia(e.innerText, 'Copiado.'); } },
});
