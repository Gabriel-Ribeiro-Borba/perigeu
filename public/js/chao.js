// O chão visto de perto: quando a pessoa aproxima, o globo troca a textura por quadradinhos de satélite e, bem perto, por um mapa de ruas.
// Satélite e nomes: EOX (Sentinel-2 cloudless 2016, CC BY 4.0). Ruas: servidor do OpenStreetMap, que exige crédito à vista e só o que está na tela
// (nada de baixar antes, nada de robô navegando: https://operations.osmfoundation.org/policies/tiles/).
import * as T from '../vendor/three.module.min.js';
const EOX = (n, x) => (z, a, b) => `https://tiles.maps.eox.at/wmts/1.0.0/${n}/default/g/${z}/${b}/${a}.${x}`;
const CAMADAS = { sat: { url: EOX('s2cloudless_3857', 'jpg'), de: 5, ate: 14, ordem: 2, pais: 4 }, nome: { url: EOX('overlay_bright_3857', 'png'), de: 6, ate: 14, ordem: 3.4, pais: 0 }, rua: { url: (z, a, b) => `https://tile.openstreetmap.org/${z}/${a}/${b}.png`, de: 15, ate: 19, ordem: 3, pais: 3 } };
export const RUAS = 14.7, SATELITE = 5.6; const RAD = Math.PI / 180, R = 6371;
const X = (lo, z) => (lo + 180) / 360 * 2 ** z, Y = (la, z) => (1 - Math.asinh(Math.tan(Math.max(-85, Math.min(85, la)) * RAD)) / Math.PI) / 2 * 2 ** z, lonDe = (x, z) => x / 2 ** z * 360 - 180, latDe = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) / RAD;
export function chao({ scene, cam, vec, toLL, credito, max = 1 }) {
  const grupo = new T.Group(); scene.add(grupo); const tem = new Map(), rc = new T.Raycaster(), n = new T.Vector2(), bola = new T.Sphere(new T.Vector3(), 1), p = new T.Vector3(); let indo = 0, fila = [], tique = 0, ligado = '', refazer = 0;
  const pede = () => { while (indo < 8 && fila.length) { const q = fila.shift(); if (q.estado) continue; q.estado = 1; indo++; const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; const fim = ok => { indo--; if (ok && tem.has(q.k)) monta(q, im); else q.estado = ok ? 0 : 3; pede(); }; im.onload = () => fim(1); im.onerror = () => fim(0); im.src = q.c.url(q.z, q.x, q.y); } };
  /** Um quadradinho vira um pedaço curvo do globo; as contas partem do centro dele para não perder precisão perto do chão. */
  function monta(q, im) {
    const tx = new T.Texture(im); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.needsUpdate = true;
    const N = q.z < 8 ? 14 : q.z < 11 ? 6 : 2, c = vec(lonDe(q.x + .5, q.z), latDe(q.y + .5, q.z), 1, new T.Vector3()), pos = [], uv = [], ix = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { vec(lonDe(q.x + i / N, q.z), latDe(q.y + j / N, q.z), 1, p); pos.push(p.x - c.x, p.y - c.y, p.z - c.z); uv.push(i / N, 1 - j / N); if (i < N && j < N) { const a = j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); m.position.copy(c); m.frustumCulled = false; m.renderOrder = q.c.ordem + q.z * .01; m.visible = false; grupo.add(m); q.m = m; q.estado = 2;
  }
  const solta = q => { if (q.m) { grupo.remove(q.m); q.m.geometry.dispose(); q.m.material.map.dispose(); q.m.material.dispose(); } tem.delete(q.k); };
  /** O retângulo de terra que aparece na tela. */
  function janela() { let a = 999, b = -999, c = 999, d = -999, ref = null, acertos = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { n.set(i / 3 - 1, j / 2 - 1); rc.setFromCamera(n, cam); const h = rc.ray.intersectSphere(bola, p); if (!h) continue; acertos++; let [lo, la] = toLL(h); ref ??= lo; lo = ref + ((lo - ref + 540) % 360 + 360) % 360 - 180; a = Math.min(a, lo); b = Math.max(b, lo); c = Math.min(c, la); d = Math.max(d, la); } return acertos ? [a, b, c, d] : null; }
  const api = { zoom: 0, perto: 0, mexe: false,
    quadro(view, W, H, dt) {
      const alt = (view.d - 1) * R * 1000, mpx = 2 * alt * Math.tan(cam.fov / 2 * RAD) / H, z = Math.log2(156543 * Math.max(.1, Math.cos(view.lat * RAD)) / mpx); api.zoom = z; api.mpx = mpx; api.perto = Math.max(0, Math.min(1, (z - SATELITE) / 1.4)); api.mexe = false;
      const q0 = z < SATELITE ? '' : z > RUAS ? 'rua' : 'sat'; if (q0 !== ligado) { ligado = q0; credito?.(q0); } if (!q0) { if (grupo.visible) { grupo.visible = false; fila = []; for (const q of [...tem.values()]) solta(q); } return; } grupo.visible = true;
      if (++tique % 6 === 1 || refazer) { refazer = 0; const j = janela(); if (j) { const quer = new Map(), usa = (c, zq) => { if (zq < c.de) return; let zz = Math.min(c.ate, zq), l; for (;; zz--) { const T2 = 2 ** zz, x0 = Math.floor(X(j[0], zz)), x1 = Math.floor(X(j[1], zz)), y0 = Math.max(0, Math.floor(Y(j[3], zz))), y1 = Math.min(T2 - 1, Math.floor(Y(j[2], zz))); if ((x1 - x0 + 1) * (y1 - y0 + 1) > 60 && zz > c.de) continue; l = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push([((x % T2) + T2) % T2, y]); break; } const cx = X(view.lon, zz), cy = Y(view.lat, zz); l.sort((a, b) => Math.hypot(a[0] + .5 - cx, a[1] + .5 - cy) - Math.hypot(b[0] + .5 - cx, b[1] + .5 - cy)); for (const [x, y] of l.slice(0, 70)) quer.set(`${c.nome}/${zz}/${x}/${y}`, { c, z: zz, x, y, alvo: 1 }); };
          for (const k in CAMADAS) CAMADAS[k].nome = k; if (z > RUAS) { usa(CAMADAS.rua, Math.round(z)); if (z < RUAS + 1) usa(CAMADAS.sat, 14); } else { usa(CAMADAS.sat, Math.ceil(z + max - .6)); usa(CAMADAS.nome, Math.round(z)); }
          const agora = performance.now(); for (const [k, o] of quer) { let q = tem.get(k); if (!q) tem.set(k, q = { ...o, k, estado: 0 }); q.visto = agora; } fila = [...quer.keys()].map(k => tem.get(k)).filter(q => !q.estado); pede();
          // enquanto o nível novo não chega, fica o anterior; sobra demais sai da memória
          for (const q of tem.values()) { const c = q.c, alvo = quer.has(q.k), f = 2 ** -q.z, dentro = !(lonDe(q.x + 1, q.z) < j[0] - 360 * f || lonDe(q.x, q.z) > j[1] + 360 * f); q.mostra = alvo || (c.pais && dentro && q.z < z + 1 && q.z >= Math.min(c.ate, z) - c.pais - 1 && (c.nome === 'sat' || z > RUAS - .3)); }
          if (tem.size > 220) [...tem.values()].filter(q => !q.mostra && q.estado !== 1).sort((a, b) => a.visto - b.visto).slice(0, tem.size - 180).forEach(solta); } }
      for (const q of tem.values()) { if (!q.m) continue; const o = q.m.material, v = q.mostra ? (q.c.nome === 'sat' ? Math.min(1, .25 + api.perto) : 1) : 0; if (Math.abs(o.opacity - v) > .01) { o.opacity += Math.sign(v - o.opacity) * Math.min(Math.abs(v - o.opacity), dt * 4); api.mexe = true; } q.m.visible = o.opacity > .01; } if (indo) api.mexe = true;
    } };
  return api;
}
