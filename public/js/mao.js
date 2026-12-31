// Uso com a mão, no celular: puxar a folha para baixo fecha, uma barra perto do polegar volta ao alto e fecha,
// e voltar de uma notícia devolve a pessoa ao ponto exato em que ela estava lendo.
import { t } from './i18n.js'; import { $ } from './util.js';
const el = $('#folha'), calmo = matchMedia('(prefers-reduced-motion:reduce)');
const celular = () => innerWidth < 1000, meia = () => ['pais', 'natureza', 'net', 'bloc'].includes(document.body.dataset.modo) && innerHeight > 500;
export const aoAlto = e => e.scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' });

export function init(fecha) {
  // barra do polegar: aparece quando a pessoa sobe a leitura, some quando desce
  const barra = document.createElement('div'); barra.id = 'mao'; barra.hidden = true; document.body.append(barra);
  barra.innerHTML = `<button data-m="alto">${t('mao.alto')}</button><button data-m="fecha">${t('fechar')}</button>`;
  barra.onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; barra.hidden = true; m === 'alto' ? aoAlto(el) : fecha(); };
  let y0 = 0, soma = 0;
  el.addEventListener('scroll', () => { const y = el.scrollTop, d = y - y0; y0 = y; if (!celular() || el.hidden || y < 500) { barra.hidden = true; soma = 0; return; } soma = Math.sign(d) === Math.sign(soma) ? soma + d : d; if (soma < -36) barra.hidden = false; else if (soma > 24) barra.hidden = true; }, { passive: true });
  new MutationObserver(() => { if (el.hidden) barra.hidden = true; }).observe(el, { attributes: true, attributeFilter: ['hidden'] });

  // puxar para baixo a partir do alto da folha: volta a mostrar o globo ou fecha
  let g = null; const solta = () => { el.style.transform = ''; el.style.transition = calmo.matches ? '' : 'transform .22s'; g = null; };
  const rolaDeLado = e => { for (; e && e !== el; e = e.parentElement) if (e.matches('svg,canvas,iframe,input,textarea,select') || e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
  el.addEventListener('touchstart', e => { g = null; if (e.touches.length === 1 && celular() && innerHeight > 500 && el.scrollTop <= 0 && !rolaDeLado(e.target)) g = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 }; }, { passive: true });
  el.addEventListener('touchmove', e => { if (!g) return; if (e.touches.length > 1 || el.scrollTop > 0) return solta(); const dx = Math.abs(e.touches[0].clientX - g.x), dy = e.touches[0].clientY - g.y; if (!g.vai) { if (dx > 12 || dy < -8) return solta(); if (dy < 12) return; g.vai = true; el.style.transition = 'none'; } g.d = Math.max(0, dy - 12); el.style.transform = `translateY(${(g.d * .7).toFixed(0)}px)`; }, { passive: true });
  el.addEventListener('touchcancel', () => g && solta(), { passive: true });
  el.addEventListener('touchend', () => { if (!g) return; const d = g.d; solta(); if (meia()) { if (d < 80) return; el.classList.contains('alta') ? el.classList.remove('alta') : fecha(); } else if (d > 150) fecha(); }, { passive: true });
}

/** Lugar da leitura em cada passo do histórico. `n` é o passo, `modo` a página em que a pessoa estava. */
const alto = e => e.getBoundingClientRect().top - el.getBoundingClientRect().top;
/** A notícia que está no alto da tela serve de âncora: foto que falha ou texto que muda não tira a pessoa do lugar. */
const MARCAS = '[data-art],h3,h4,button,a', nome = e => e.tagName + (e.dataset.art || e.dataset.i || e.dataset.id || e.textContent), iguais = n => [...el.querySelectorAll(MARCAS)].filter(e => nome(e) === n);
const ancora = () => { if (el.hidden || el.scrollTop < 40) return null; const v = [...el.querySelectorAll(MARCAS)].find(e => { const a = alto(e); return e.offsetHeight && a > -20 && a < el.clientHeight; }); return v && { n: nome(v), a: alto(v), q: iguais(nome(v)).indexOf(v) }; };
const passos = new Map(); let passo = 0, voltando = false;
export const guarda = (modo, ctx) => { if (!voltando) passos.set(passo, { y: el.hidden ? 0 : el.scrollTop, anc: ancora(), modo, ctx: ctx && { aba: ctx.aba, k: ctx.k, range: ctx.range, max: ctx.max, sort: ctx.sort } }); };
export const avanca = () => { passo++; for (const k of passos.keys()) if (k >= passo) passos.delete(k); return passo; };
export const comeca = n => { passo = n || 0; try { history.scrollRestoration = 'manual'; } catch {} };
/** Página de onde a pessoa veio dentro do site (ou nada, se entrou direto por aqui). */
export const veioDe = () => passos.get(passo - 1)?.modo;
export function volta(n, modo, ctx, abre) {
  guarda(modo, ctx); passo = n || 0; voltando = true; try { abre(); } finally { voltando = false; } const p = passos.get(passo); if (!p?.y) return;
  const fim = performance.now() + 4000; let livre = true; const larga = () => { livre = false; }; for (const e of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(e, larga, { once: true, passive: true, capture: true });
  let achou = 0; const tenta = () => {
    if (!livre || el.hidden) return; const agora = performance.now(), v = p.anc && iguais(p.anc.n)[p.anc.q], cabe = el.scrollHeight - el.clientHeight;
    if (v) { const d = alto(v) - p.anc.a; if (Math.abs(d) > 1) el.scrollTop += d; achou ||= agora; } else if (cabe >= p.y || agora > fim) { if (!achou && cabe > 0) el.scrollTop = p.y; achou ||= agora; }
    if (agora < (achou ? achou + 1500 : fim + 100)) setTimeout(tenta, 70);
  }; requestAnimationFrame(() => requestAnimationFrame(tenta)); // depois do navegador, que ao voltar também mexe na rolagem
 
}
export const lembrado = () => voltando ? passos.get(passo)?.ctx : null;
