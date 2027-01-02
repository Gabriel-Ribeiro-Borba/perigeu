// A imagem de cada notícia: a foto do veículo ou, quando a notícia veio sem foto (ou a foto não abre), um mapa do lugar citado, desenhado aqui.
// O HTML sai de figura() em util.js; este elemento cuida do resto: foto quebrada, fotos do arquivo de 60 dias e desenho do mapa.
import { D, extra } from './data.js';
import { t } from './i18n.js';
import { FT, flag, retrato } from './util.js';
import { regiao } from './mapa.js';
const feitos = new Map();
/** A mesma notícia recebe sempre o mesmo enquadramento; notícias seguidas do mesmo país recebem enquadramentos diferentes. */
const sorte = s => { let n = 0; for (const c of s) n = n * 31 + c.charCodeAt(0) >>> 0; return n; };
function mapa(c, i, grande) {
  const v = grande ? 0 : sorte(i) % 4, k = `${c}${v}${grande}`; if (feitos.has(k)) return feitos.get(k); if (feitos.size > 400) feitos.clear();
  const ids = c.split(',').filter(Boolean), m = regiao(ids, grande ? 640 : 128, grande ? 360 : 96, v, grande).then(s => s || flag(ids[0])).catch(() => { feitos.delete(k); return flag(ids[0]); }); feitos.set(k, m); return m;
}
// só trabalha quando chega perto da tela, para as listas longas não pesarem
const olho = 'IntersectionObserver' in self ? new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); e.target.completa(); } }, { rootMargin: '300px' }) : null;
if ('customElements' in self && !customElements.get('noti-foto')) customElements.define('noti-foto', class extends HTMLElement {
  connectedCallback() { const m = this.querySelector('img'); if (m) this.vigia(m); else if (!this.firstChild) olho ? olho.observe(this) : this.completa(); }
  disconnectedCallback() { olho?.unobserve(this); }
  get grande() { return this.classList.contains('foto'); }
  /** Foto que não abre, ou que é só um pontinho de contagem de visitas, dá lugar ao mapa. */
  vigia(m) { const cai = () => { this.textContent = ''; this.desenha(); }, ve = () => { if (m.naturalWidth < 40) cai(); }; if (m.complete && m.src) ve(); else { m.onload = ve; m.onerror = cai; } }
  async completa() {
    const { d, i, s, u } = this.dataset;
    if (d) { try { const p = await extra('f/' + d); if (p[i] && !this.firstChild) { const [m, ms] = [].concat(p[i]); FT.set(i, [m, ms]); this.innerHTML = retrato({ i, m, ms, s, u }, this.grande); return this.vigia(this.querySelector('img')); } } catch {} }
    this.desenha();
  }
  async desenha() { const h = await mapa(this.dataset.c, this.dataset.i, this.grande); if (!this.firstChild) this.innerHTML = this.grande ? `${h}<p class="cred">${t('foto.mapa')}</p>` : h; }
});
