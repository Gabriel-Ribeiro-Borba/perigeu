// Entenda: a pessoa escreve qualquer palavra, frase ou tema e recebe um dossiê: o que é (Wikipédia), o que está acontecendo (arquivo de notícias) e por onde seguir.
import { barras, conta, procura } from './arquivo.js';
import { D } from './data.js';
import { I, t } from './i18n.js';
import { sugestoes } from './pesquisa.js';
import { varre } from './trad.js';
import { acoes, app, cabecalho, curta, el, est, mostra, paises, resumoIA, textoIA } from './folha.js';
import { $, C, esc, fold, join, leio, num, safe, tag } from './util.js';
let vez = 0;
const API = 'prop=extracts|pageimages|description|info&inprop=url&exintro=1&explaintext=1&exlimit=max&piprop=thumbnail&pithumbsize=640&format=json&origin=*', pede = async (l, q) => { for (let k = 0; ; k++) { try { const r = await fetch(`https://${l}.wikipedia.org/w/api.php?action=query&${q}&${API}`, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw Error(r.status); return Object.values((await r.json()).query?.pages || {}).filter(p => p.extract?.length > 60 && p.pageid); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 900 * (k + 1))); } } };
/** O verbete serve se o título, ou o começo do texto, tem de fato as palavras pedidas. */
const serve = (p, q) => { const w = fold(q).split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 2), tit = fold(p.title), ini = fold(p.extract.slice(0, 260)); if (!w.length) return true; const n = w.filter(x => tit.includes(x.slice(0, 6)) || ini.includes(x.slice(0, 6))).length; return n / w.length >= .6; };
/** Primeiro o verbete com esse nome; depois a busca. Devolve [verbete, parecidos]. */
async function wiki(q, l) { const T = q.replace(/"/g, '').trim(), [exato, busca] = await Promise.all([pede(l, `titles=${encodeURIComponent(T[0].toUpperCase() + T.slice(1))}&redirects=1`), pede(l, `generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6`)]), ord = busca.sort((a, b) => a.index - b.index), e = exato[0] && !/desambigua|disambigua|refer to:|pode referir-se/i.test((exato[0].description || '') + exato[0].extract.slice(0, 160)) ? exato[0] : ord.find(p => serve(p, q)); return [e, ord.filter(p => p.pageid !== e?.pageid)]; }
const frases = (s, n) => { const f = s.replace(/\s*\([^)]*\)/g, '').replace(/\n+/g, ' ').match(/[^.!?。！？]+[.!?。！？]+(?=\s|$|\p{Lo})/gu) || [s]; let o = ''; for (const x of f) { if (o && (o + x).length > n) break; o += x; } return o.trim(); };
/** Resumo no próprio aparelho (Chrome com modelo já instalado). Nunca baixa nada sozinho. */
async function local(texto, l) { try { if (!('Summarizer' in self) || !['en', 'es', 'ja', 'pt'].includes(l)) return ''; const o = { type: 'tldr', length: 'medium', format: 'plain-text', expectedInputLanguages: [l], outputLanguage: l }; if (await self.Summarizer.availability(o) !== 'available') return ''; const s = await self.Summarizer.create(o); return await s.summarize(texto); } catch { return ''; } }
function frase(q, c, n) { const o = [t('en.n', { q: `<b>${esc(q)}</b>`, n: `<b>${num(n)}</b>`, s: `<b>${num(c.sem)}</b>` })]; if (c.tend !== null) o.push(t(c.tend >= 1.35 ? 'en.sobe' : c.tend <= .7 ? 'en.desce' : 'en.igual')); if (c.c.length) o.push(t('en.paises', { x: join(c.c.slice(0, 3).map(x => `<b>${esc(C(x[0]).n)}</b>`)) })); if (c.g.length) o.push(t('en.foco', { x: join(c.g.slice(0, 2).map(x => `<b>${esc(tag(x[0]))}</b>`)) })); return o.join(' '); }
async function gera(q) {
  const me = ++vez, B = s => $('#en-' + s, el), vivo = () => me === vez && B('oque'); q = q.trim(); if (!q) return; app.rota('entenda/' + encodeURIComponent(q)); $('#eq', el).value = q;
  $('#er', el).innerHTML = `<article class="dossie" aria-live="polite" aria-busy="true"><p class="chapeu">${t('en.dossie')}</p><h3 class="dt">${esc(q)}</h3><div id="en-oque"><p class="small carregando">${t('en.lendo')}</p></div><div id="en-agora"></div><div id="en-mais"></div></article>`; 
  const parteWiki = (async () => {
    const l = I.l; let p, r = [], caiu = false; try { [p, r] = await wiki(q, l); } catch { caiu = true; } if (!vivo()) return; if (!p) { B('oque').innerHTML = `<p class="txt">${t(caiu ? 'en.wikifora' : 'en.semwiki')}</p>`; if (!r.length) return; } else
    B('oque').innerHTML = `${p.thumbnail ? `<img class="ef" src="${safe(p.thumbnail.source)}" alt="" loading="lazy">` : ''}<h4>${t('en.oque')}</h4>${p.description ? `<p class="small">${esc(p.title)}: ${esc(p.description)}</p>` : `<p class="small">${esc(p.title)}</p>`}<p class="txt cap" data-tt="wk${p.pageid}" data-tl="${l}">${esc(frases(p.extract, 620))}</p><p class="small"><a href="${safe(p.fullurl)}" target="_blank" rel="noopener">${t('en.wiki')}</a> CC BY-SA</p>`; varre(B('oque'));
    if (r.length) B('mais').insertAdjacentHTML('beforeend', `<h4>${t('en.relacionados')}</h4><div class="paises">${r.slice(0, 5).map(x => `<button data-act="ens" data-x="${esc(x.title)}">${esc(x.title)}</button>`).join('')}</div>`);
  })();
  const parteNoticias = (async () => {
    const box = () => B('agora'), hs = D.world.stories.filter(h => { const f = fold([h.t, ...(h.a || []).map(a => a.t), textoIA(h.r)?.t || ''].join(' ')); return fold(q).split(/\s+/).filter(w => w.length > 2).every(w => f.includes(w)); }); box().innerHTML = `<p class="small carregando">${t('en.noticias')}</p>`;
    const { l } = await procura(q, { dias: 60, passo: (a, i, n) => { if (!vivo()) return false; const c = $('.carregando', box()); if (c) c.textContent = t('pq.lendo', { n: num(a.length), i, t: n }); } }); if (!vivo()) return; const c = conta(l), top = l.slice().sort((a, b) => (leio(b) * 4 + Math.log2(1 + b.n) * 2 + b.d / 259200) - (leio(a) * 4 + Math.log2(1 + a.n) * 2 + a.d / 259200)), vistos = new Set(), man = top.filter(a => !vistos.has(fold(a.t).slice(0, 34)) && vistos.add(fold(a.t).slice(0, 34))).slice(0, 8).sort((a, b) => b.d - a.d);
    box().innerHTML = l.length ? `<h4>${t('en.agora')}</h4><p class="txt">${frase(q, c, l.length)}</p>${hs[0]?.r ? resumoIA(hs[0].r) : ''}<div id="en-local"></div><div class="pqg">${barras(c.por, I.loc, t('pq.grafico'))}</div><h4>${t('en.manchetes')}</h4><ul class="linhas">${man.map(curta).join('')}</ul><h4>${t('en.onde')}</h4>${paises(c.c.slice(0, 8).map(x => x[0]))}<div class="ac"><button data-act="vai" data-id="pesquisa" data-x="${esc(q)}">${t('en.todas', { n: num(l.length) })}</button></div>` : `<p class="txt">${t('en.semnoticia')}</p>`; varre(box()); if (l.length) app.calor(Object.fromEntries(c.c), 'p');
    if (l.length > 2) { const s = await local(man.map(a => a.t).join('\n'), I.l); if (s && vivo() && $('#en-local', el)) $('#en-local', el).innerHTML = `<div class="ia"><p class="txt">${esc(s)}</p><p class="small">${t('en.local')}</p></div>`; }
  })().catch(() => { if (vivo()) B('agora').innerHTML = `<p class="small">${t('erro.pais')}</p>`; });
  await Promise.allSettled([parteWiki, parteNoticias]); if (vivo()) $('.dossie', el).setAttribute('aria-busy', 'false');
}
export function pagina(x) {
  mostra(cabecalho(t('n.entenda'), t('en.d')) + `<div class="pag corpo"><form class="buscao" id="ef" role="search"><label class="oculto" for="eq">${t('en.rotulo')}</label><input id="eq" type="search" placeholder="${t('en.ex')}" autocomplete="off" enterkeyhint="search"><button class="bt cheio">${t('en.gerar')}</button></form><div id="er"><section><h4>${t('en.sugere')}</h4><div class="paises">${[...t('en.temas').split('|'), ...sugestoes().slice(0, 5)].map(s => `<button data-act="ens" data-x="${esc(s)}">${esc(s)}</button>`).join('')}</div></section></div><p class="small" style="margin-top:26px">${t('en.nota')}</p></div>`, { tipo: 'entenda' });
  $('#ef', el).onsubmit = e => { e.preventDefault(); gera($('#eq', el).value); $('#eq', el).blur(); }; if (x) gera(x); else if (innerWidth > 820) $('#eq', el).focus();
}
Object.assign(acoes, { ens: b => { el.scrollTop = 0; gera(b.dataset.x); } });
