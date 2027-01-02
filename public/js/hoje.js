// Trends do dia: a música, o filme, o livro, a notícia e o nome de que mais se fala hoje. Dados do robô em server/hoje.mjs.
import { D, extra } from './data.js'; import { I, t } from './i18n.js'; import { M } from './meu.js'; import { acoes, app, cabecalho, ctx, el, mostra, reg } from './folha.js'; import { varre } from './trad.js';
import { $, $$, C, big, esc, flag, fonte, figura, num, safe, tag, title, tt } from './util.js';
const LOJAS = { pt: ['br', 'pt'], en: ['us', 'gb'], es: ['mx', 'es', 'ar'], fr: ['fr'], de: ['de'], it: ['it'], ru: ['kz'], ar: ['eg', 'sa'], hi: ['in'], zh: ['tw', 'hk'], ja: ['jp'] };
let H = null, som = null, tocando = '', loja = '';
const minha = () => { const p = (navigator.language || '').slice(3).toLowerCase(), v = LOJAS[I.l] || ['us']; return M.cfg('loja') || (v.includes(p) ? p : v[0]); };
export const paraMusica = () => { som?.pause(); tocando = ''; $$('[data-act=hjtoca]', el).forEach(b => pinta(b, false)); };
const pinta = (b, on) => { b.setAttribute('aria-pressed', on); $('span', b).textContent = t(on ? 'hj.pausa' : 'hj.toca'); $('i', b).textContent = on ? '❚❚' : '▶'; };
const capa = (x, k) => x.c ? `<img class="cp-${k}" src="${safe(x.c)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="cp-${k} semcapa" aria-hidden="true">${esc(x.n[0])}</span>`;
const ouve = x => x.p ? `<button class="tocar" data-act="hjtoca" data-u="${safe(x.p)}" aria-pressed="false"><i aria-hidden="true">▶</i><span>${t('hj.toca')}</span></button>` : '';
export async function pagina() {
  const me = { tipo: 'hoje' }; mostra(cabecalho(t('n.hoje'), t('hj.d'), `<span>${new Date().toLocaleDateString(I.loc, { weekday: 'long', day: 'numeric', month: 'long' })}</span>`) + `<div class="pag corpo" id="corpo"><p class="txt">${t('buscando')}</p></div>`, me, true);
  try { H ||= await extra('hoje'); } catch { H = { m: {}, f: {}, l: {}, w: {} }; } if (ctx === me) desenha();
}
function desenha() {
  const b = $('#corpo', el); if (!b) return; som?.pause(); tocando = ''; loja = minha(); const m = H.m[loja] || [], f = (H.f[loja] || [])[0], l = (H.l[loja] || [])[0], w = H.w[I.l] || [], st = D.world.stories.slice().sort((a, z) => z.n - a.n), a = st[0], g = D.world.stories.slice(0).sort((x, y) => (y.nl || 0) - (x.nl || 0)).find(x => x !== a), nome = D.world.nomes?.[0], pais = Object.entries(D.world.stats).filter(([i, s]) => D.byId[i] && s.r && s.n > 40).sort((x, y) => y[1].r - x[1].r)[0];
  [a, g].forEach(x => x && reg.set(x.i, x)); const todas = Object.keys(H.m).filter(k => D.byId[k.toUpperCase()]);
  b.innerHTML = `<div class="hoje">
  ${a ? `<article class="hj noti ${a.k}"><p class="rotulo">${t('hj.noticia')}</p>${figura(a, 'grande')}<button class="h" data-act="historia" data-i="${esc(a.i)}" ${tt(a)}>${esc(title(a))}</button><p class="small">${flag(a.c[0])} ${esc(C(a.c[0]).n)}. ${esc(fonte(a) || '')}, ${t('portais', { n: num(a.n) })}</p></article>` : ''}
  ${m[0] ? `<article class="hj musi"><p class="rotulo">${t('hj.musica')}</p><div class="disco">${capa(m[0], 'm')}<div><strong>${esc(m[0].n)}</strong><p>${esc(m[0].a)}</p>${ouve(m[0])}<a class="lk" href="${safe(m[0].u)}" target="_blank" rel="noopener">Apple Music</a>${m[0].p ? '<p class="small" lang="en">Preview provided courtesy of iTunes</p>' : ''}</div></div><div class="escala fina" id="hjp"><i></i></div><ol class="faixas" start="2">${m.slice(1).map((x, i) => `<li><b>${i + 2}</b><span><strong>${esc(x.n)}</strong><small>${esc(x.a)}</small></span>${ouve(x)}</li>`).join('')}</ol></article>` : ''}
  ${f ? `<article class="hj film"><p class="rotulo">${t('hj.filme')}</p><div class="disco">${capa(f, 'f')}<div><strong>${esc(f.n)}</strong><p>${esc([f.g, f.a].filter(Boolean).join('. '))}</p>${f.r ? `<p class="small">${esc(f.r.length > 170 ? f.r.slice(0, f.r.lastIndexOf(' ', 170)) + '…' : f.r)}</p>` : ''}${f.p ? `<button class="tocar" data-act="hjvideo" data-u="${safe(f.p)}"><i aria-hidden="true">▶</i><span>${t('hj.trailer')}</span></button>` : ''}<a class="lk" href="${safe(f.u)}" target="_blank" rel="noopener">Apple TV</a></div></div><div id="hjv"></div></article>` : ''}
  ${w[0] ? `<article class="hj lido"><p class="rotulo">${t('hj.lido')}</p><ol class="faixas">${w.map((x, i) => `<li><b>${i + 1}</b><a href="${safe(x.u)}" target="_blank" rel="noopener"><strong>${esc(x.n)}</strong><small>${esc(x.d)}</small></a><small>${t('hj.leituras', { n: big(x.v) })}</small></li>`).join('')}</ol></article>` : ''}
  ${l ? `<article class="hj livr"><p class="rotulo">${t('hj.livro')}</p><div class="disco">${capa(l, 'l')}<div><strong>${esc(l.n)}</strong><p>${esc(l.a)}</p><a class="lk" href="${safe(l.u)}" target="_blank" rel="noopener">Apple Books</a></div></div></article>` : ''}
  ${nome ? `<article class="hj nomed"><p class="rotulo">${t('hj.nome')}</p><button class="gigante" data-act="nome" data-x="${esc(nome[2] || nome[0])}">${esc(nome[0])}</button><p class="small">${t('hj.nome.d')}</p></article>` : ''}
  ${pais ? `<article class="hj paisd"><p class="rotulo">${t('hj.pais')}</p><button class="gigante" data-act="pais" data-id="${pais[0]}">${flag(pais[0])} ${esc(C(pais[0]).n)}</button><p class="small">${t('hj.pais.d', { x: num(pais[1].r, 1), t: esc(tag(pais[1].t[0])) })}</p></article>` : ''}
  ${g ? `<article class="hj glob ${g.k}"><p class="rotulo">${t('hj.global')}</p>${figura(g, 'grande')}<button class="h" data-act="historia" data-i="${esc(g.i)}" ${tt(g)}>${esc(title(g))}</button><p class="small">${t('idiomas', { n: g.nl })}</p></article>` : ''}
  </div>${todas.length > 1 ? `<label class="lojas"><span>${t('hj.loja')}</span><select id="hjl">${todas.map(k => `<option value="${k}" ${k === loja ? 'selected' : ''}>${esc(C(k.toUpperCase()).n)}</option>`).join('')}</select></label>` : ''}<p class="small" style="margin-top:14px">${t('hj.fonte')}</p>`;
  const s = $('#hjl', el); if (s) s.onchange = () => { M.set('loja', s.value); desenha(); }; varre(b);
}
Object.assign(acoes, {
  hjtoca: b => { const u = b.dataset.u; if (tocando === u) return paraMusica(); paraMusica(); $('#hjv video', el)?.pause(); som ||= new Audio(); som.src = u; som.volume = .85; tocando = u; pinta(b, true); som.ontimeupdate = () => { const i = $('#hjp i', el); if (i) i.style.width = som.currentTime / (som.duration || 30) * 100 + '%'; else som.pause(); }; som.onended = paraMusica; som.onerror = () => { paraMusica(); app.aviso(t('hj.falha')); }; som.play().catch(() => paraMusica()); },
  hjvideo: b => { paraMusica(); $('#hjv', el).innerHTML = `<video src="${safe(b.dataset.u)}" controls autoplay playsinline></video>`; b.remove(); },
});
