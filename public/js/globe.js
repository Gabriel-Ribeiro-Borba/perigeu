import { chao } from './chao.js';
import * as T from '../vendor/three.module.min.js';

const RAD = Math.PI / 180;
export const vec = (lon, lat, r = 1, o = new T.Vector3()) => { const a = lon * RAD, b = lat * RAD, c = Math.cos(b); return o.set(c * Math.sin(a) * r, Math.sin(b) * r, c * Math.cos(a) * r); };
const toLL = v => { const n = v.clone().normalize(); return [Math.atan2(n.x, n.z) / RAD, Math.asin(n.y) / RAD]; };
const wrap = x => ((x + 540) % 360 + 360) % 360 - 180;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const decode = (arr, q = 100) => { const o = []; let x = 0, y = 0; for (let i = 0; i < arr.length; i += 2) { x += arr[i]; y += arr[i + 1]; o.push([x / q, y / q]); } return o; };

/** Posição real do Sol: ponto da Terra onde ele está a pino agora. */
export function subsolar(ms) {
  const d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * RAD, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD, dec = Math.asin(Math.sin(e) * Math.sin(L)) / RAD;
  return [wrap(ra - gmst(ms)), dec];
}
const gmst = ms => ((280.46061837 + 360.98564736629 * (ms / 864e5 - 10957.5)) % 360 + 360) % 360;
function sublunar(ms) {
  const d = ms / 864e5 - 10957.5, L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD, l = (L + 6.289 * Math.sin(M)) * RAD, b = 5.128 * Math.sin(F) * RAD, e = 23.439 * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / RAD, dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / RAD;
  return [wrap(ra - gmst(ms)), dec];
}

const EARTH_V = `varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv=uv; vN=normalize(position); vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const SURFACE = `
uniform sampler2D uDay,uNight,uRelief; uniform vec3 uSun; uniform vec2 uTexel;
vec3 surface(vec2 uv, vec3 n, vec3 view, float boost, float mar){
  vec3 day=texture2D(uDay,uv).rgb; vec3 rel=texture2D(uRelief,uv).rgb; vec3 night=texture2D(uNight,uv).rgb;
  vec3 e=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-5,0.,0.)); vec3 no=cross(n,e);
  float hx=texture2D(uRelief,uv+vec2(uTexel.x,0.)).r-texture2D(uRelief,uv-vec2(uTexel.x,0.)).r;
  float hy=texture2D(uRelief,uv+vec2(0.,uTexel.y)).r-texture2D(uRelief,uv-vec2(0.,uTexel.y)).r;
  vec3 bn=normalize(n-(e*hx+no*hy)*2.6);
  float ndl=dot(n,uSun), nd=dot(bn,uSun);
  float lit=smoothstep(-.16,.28,ndl);
  float water=smoothstep(.45,.12,rel.g);
  day=pow(day,vec3(.92)); day=mix(vec3(dot(day,vec3(.3,.59,.11))),day,.98);
  day=mix(day,dot(day,vec3(.3,.59,.11))*vec3(.5,1.12,1.62)+vec3(.0,.008,.014),water*.8*(1.-smoothstep(.22,.5,dot(day,vec3(.3,.59,.11)))));
  vec3 c=day*(max(nd,0.)*1.18+.12)*lit;
  vec3 h=normalize(uSun+view);
  c+=vec3(1.,.96,.88)*pow(max(dot(bn,h),0.),140.)*water*.42*lit*mar;
  float relief=.75+.5*clamp(dot(bn,normalize(view+e*.6+no*.5)),0.,1.);
  vec3 dark=day*vec3(.25,.3,.4)*(boost)*relief+vec3(1.,.72,.4)*pow(night.r,1.5)*(boost>2.?.14:1.7);
  c+=dark*(1.-lit);
  c+=vec3(.95,.36,.12)*.11*(1.-water*.65)*exp(-pow((ndl-.01)*14.,2.));
  return c; }`;

export async function createGlobe({ canvas, labelsEl, onHover, onPick, onReady, onProgress, lowPower, calma, leve, credito, regua }) {
  // nível de economia: 0 completo; de 1 a 3, menos pontos na tela. Sobe sozinho se o aparelho engasgar e fica lembrado; a cada visita tenta um nível melhor.
  let nivel = leve ? 3 : 0; try { if (!leve) nivel = Math.max(0, Math.min(3, +localStorage.getItem('perigeu:nivel') || 0) - 1); } catch {} 
  // sem placa de vídeo, o processador desenha tudo: já começa no nível mais leve, em vez de descobrir travando
  const semPlaca = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), q = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(q); } catch { return false; } })();
  if (semPlaca) nivel = 3; if (nivel > 1) lowPower = true;
  const renderer = new T.WebGLRenderer({ canvas, antialias: nivel < 2, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.setClearColor(0x060708, 1);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .01, 200);
  const still = calma ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = lowPower || renderer.capabilities.maxTextureSize < 4096, sfx = small ? '-2k' : '';
  const sun = vec(...subsolar(Date.now()));

  // carregamento com progresso real
  let done = 0; const total = 7, step = () => onProgress?.(++done / total);
  const loader = new T.TextureLoader();
  const tex = (u, srgb) => new Promise((ok, no) => loader.load(u, t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.wrapS = T.RepeatWrapping; step(); ok(t); }, undefined, no));
  const json = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); }).then(j => (step(), j));
  const [day, night, relief, ids, shapesRaw, lines, stars] = await Promise.all([tex(`assets/day${sfx}.webp`, 1), tex(`assets/night${sfx}.webp`, 1), tex(`assets/relief${sfx}.webp`), tex(`assets/idmap${sfx}.png`), json('data/shapes.json'), json('data/lines.json'), json('data/stars.json')]);
  Object.assign(ids, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, anisotropy: 1 });

  // esfera com UV em longitude/latitude
  const sphere = (r, w, h) => { const g = new T.BufferGeometry(), p = [], u = [], x = [], v = new T.Vector3(); for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { vec(-180 + 360 * i / w, -90 + 180 * j / h, r, v); p.push(v.x, v.y, v.z); u.push(i / w, j / h); if (i < w && j < h) { const a = j * (w + 1) + i, b = a + w + 1; x.push(a, a + 1, b, a + 1, b + 1, b); } } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x); return g; };

  const lut = new Uint8Array(256 * 4), lutT = new T.DataTexture(lut, 256, 1, T.RGBAFormat); lutT.needsUpdate = true;
  const idSize = new T.Vector2(ids.image.width, ids.image.height);
  const shared = { uDay: { value: day }, uNight: { value: night }, uRelief: { value: relief }, uSun: { value: sun }, uTexel: { value: new T.Vector2(1.4 / day.image.width, 1.4 / day.image.height) } };
  const earthMat = new T.ShaderMaterial({ uniforms: { ...shared, uIds: { value: ids }, uLut: { value: lutT }, uIdS: { value: idSize }, uDim: { value: 0 } }, vertexShader: EARTH_V,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform sampler2D uIds,uLut; uniform vec2 uIdS; uniform float uDim; ${SURFACE}
    vec4 pick(vec2 t){ float k=texture2D(uIds,(t+.5)/uIdS).r; return texture2D(uLut,vec2((k*255.+.5)/256.,.5)); }
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP);
      vec3 c=surface(vUv,n,v,1.25,1.);
      vec2 t=vUv*uIdS-.5, f=fract(t); t=floor(t);
      vec4 o=mix(mix(pick(t),pick(t+vec2(1,0)),f.x),mix(pick(t+vec2(0,1)),pick(t+vec2(1,1)),f.x),f.y);
      float lum=dot(c,vec3(.3,.59,.11));
      c=mix(c,o.rgb*(.5+lum*1.5),o.a);
      c*=1.-uDim;
      float fr=pow(1.-max(dot(n,v),0.),3.2); float s=smoothstep(-.35,.5,dot(n,uSun));
      c+=mix(vec3(.03,.06,.14),vec3(.34,.56,.86),s)*fr*(.25+.7*s);
      gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
    }` });
  const earth = new T.Mesh(sphere(1, small ? 96 : 160, small ? 64 : 96), earthMat); scene.add(earth);

  // Terra pronta: a mistura de dia, noite, relevo e luz é pesada e quase não muda, então é pintada uma vez numa textura do tamanho das originais
  // e refeita, em fatias, conforme o Sol anda. A cada quadro sobra ler essa textura e pôr por cima as cores dos países, o brilho do mar e o ar.
  const pronta = new T.WebGLRenderTarget(day.image.width, day.image.height, { depthBuffer: false, generateMipmaps: false, minFilter: semPlaca ? T.LinearMipmapNearestFilter : T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, colorSpace: T.SRGBColorSpace, anisotropy: semPlaca ? 1 : small ? 2 : 4 });
  const cozinha = new T.Scene(), mira = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), FATIAS = small ? 12 : 32, solP = { value: sun.clone() }; let fatia = 0, assada = false, assadaEm = 0;
  cozinha.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...shared, uSun: solP }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `varying vec2 vUv; ${SURFACE} void main(){ float lo=(vUv.x*2.-1.)*3.14159265, la=(vUv.y-.5)*3.14159265; vec3 n=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo)); gl_FragColor=vec4(surface(vUv,n,n,1.25,0.),smoothstep(.45,.12,texture2D(uRelief,vUv).g)*smoothstep(-.16,.28,dot(n,uSun))); }` })));
  /** Pinta a fatia seguinte; na última, a Terra pronta passa a valer. */
  function assa() {
    if (!fatia) solP.value.copy(sun); const h = Math.ceil(pronta.height / FATIAS); pronta.scissorTest = true; pronta.scissor.set(0, fatia * h, pronta.width, h); pronta.texture.generateMipmaps = ++fatia === FATIAS;
    const v = renderer.getScissorTest(); renderer.setRenderTarget(pronta); renderer.render(cozinha, mira); renderer.setRenderTarget(null); renderer.setScissorTest(v);
    if (fatia === FATIAS) { fatia = 0; assadaEm = performance.now(); if (!assada) { assada = true; earth.material = leveMat; } }
  }
  canvas.addEventListener('webglcontextrestored', () => { assada = false; fatia = 0; assadaEm = 0; earth.material = earthMat; });
  const leveMat = new T.ShaderMaterial({ uniforms: { uSun: shared.uSun, uTerra: { value: pronta.texture }, uIds: { value: ids }, uLut: { value: lutT }, uIdS: { value: idSize }, uDim: earthMat.uniforms.uDim, uTem: { value: false }, uRelief: shared.uRelief, uNuv: { value: 0 }, uShift: { value: 0 } }, vertexShader: EARTH_V,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform sampler2D uTerra,uIds,uLut; uniform vec2 uIdS; uniform vec3 uSun; uniform float uDim,uNuv,uShift; uniform sampler2D uRelief; uniform bool uTem;
    float id(vec2 t){ return texture2D(uIds,(t+.5)/uIdS).r; } vec4 cor(float k){ return texture2D(uLut,vec2((k*255.+.5)/256.,.5)); }
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); vec4 terra=texture2D(uTerra,vUv); vec3 c=terra.rgb;
      if(terra.a>.01){ float h=max(dot(n,normalize(uSun+v)),0.); if(h>.95) c+=vec3(1.,.96,.88)*pow(h,140.)*terra.a*.3; }
      if(uTem){ vec2 t=vUv*uIdS-.5, f=fract(t); t=floor(t); float a=id(t),b=id(t+vec2(1,0)),d=id(t+vec2(0,1)),e=id(t+vec2(1,1)); vec4 o=cor(a);
        if(a!=b||a!=d||a!=e) o=mix(mix(o,cor(b),f.x),mix(cor(d),cor(e),f.x),f.y);
        c=mix(c,o.rgb*(.5+dot(c,vec3(.3,.59,.11))*1.5),o.a); }
      c*=1.-uDim; float d=dot(n,uSun), w=max(dot(n,v),0.);
      float fr=pow(1.-w,3.2), s=smoothstep(-.35,.5,d);
      c+=mix(vec3(.03,.06,.14),vec3(.34,.56,.86),s)*fr*(.25+.7*s);
      if(uNuv>.02){ float l=smoothstep(-.2,.35,d); vec3 q=mix(mix(vec3(.1,.14,.26),vec3(1.),l),vec3(1.,.55,.3),.4*exp(-pow((d-.02)*8.,2.))); c=mix(c,q,smoothstep(.28,1.,texture2D(uRelief,vUv+vec2(uShift,0.)).b)*uNuv*smoothstep(0.,.3,w)*(.22+.6*l)); }
      gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
    }` });

  // nuvens
  const cloudMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uShift: { value: 0 }, uOp: { value: .9 } }, vertexShader: EARTH_V,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform sampler2D uRelief; uniform vec3 uSun; uniform float uShift,uOp;
    void main(){ float a=texture2D(uRelief,vUv+vec2(uShift,0.)).b; float b=texture2D(uRelief,vUv+vec2(uShift,0.)+vec2(.0012,.0012)).b; vec3 n=normalize(vN); float d=dot(n,uSun); float l=smoothstep(-.2,.35,d);
      vec3 c=mix(vec3(.1,.14,.26),vec3(1.),l)*(1.-.35*clamp(b-a,0.,1.)); c=mix(c,vec3(1.,.55,.3),.4*exp(-pow((d-.02)*8.,2.)));
      float e=smoothstep(0.,.3,dot(n,normalize(cameraPosition-vP))); gl_FragColor=vec4(c,smoothstep(.28,1.,a)*uOp*e*(.22+.6*l));
#include <colorspace_fragment>
    }` });
  const clouds = new T.Mesh(sphere(1.011, 96, 64), cloudMat); clouds.renderOrder = 3; scene.add(clouds);

  // atmosfera: brilho calculado pela altura do raio de visão sobre o horizonte
  const air = new T.Mesh(new T.SphereGeometry(1.35, 64, 48), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uSun: { value: sun } },
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 uSun; void main(){ vec3 d=normalize(vP-cameraPosition); vec3 c=cameraPosition-d*dot(cameraPosition,d); float r=length(c), h=max(r-1.,0.); if(h>.35) discard; vec3 n=c/r; float s=dot(n,uSun);
      float g=exp(-h*52.)*.7+exp(-h*14.)*.15; float day=smoothstep(-.3,.45,s); vec3 col=mix(vec3(.05,.08,.18),vec3(.42,.66,.95),day); col=mix(col,vec3(1.,.46,.2),.55*exp(-pow((s+.02)*5.,2.))*exp(-h*30.));
      gl_FragColor=vec4(col*g*(.28+.9*day)*smoothstep(.35,.18,h),1.); }` })); scene.add(air);

  // fronteiras
  const seg = (list, r) => { const p = [], a = new T.Vector3(), b = new T.Vector3(); for (const l of list) { let c = decode(l); if (nivel > 2) { let u = c[0]; c = c.filter((q, i) => !i || i === c.length - 1 || Math.abs(q[0] - u[0]) + Math.abs(q[1] - u[1]) > .3 ? (u = q, 1) : 0); } for (let i = 1; i < c.length; i++) { vec(...c[i - 1], r, a); vec(...c[i], r, b); p.push(a.x, a.y, a.z, b.x, b.y, b.z); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g; };
  const coastM = new T.LineBasicMaterial({ color: 0xf0ead9, transparent: true, opacity: .34, depthWrite: false }), borderM = new T.LineBasicMaterial({ color: 0xf4efe2, transparent: true, opacity: .42, depthWrite: false });
  const coast = new T.LineSegments(seg(lines.coast, 1.0012), coastM), border = new T.LineSegments(seg(lines.border, 1.0012), borderM); coast.renderOrder = border.renderOrder = 1; scene.add(coast, border);

  // grade de atlas: linhas a cada 15 graus, com equador, trópicos e círculos polares em destaque
  { const fina = [], forte = [], lin = (o, f, n) => { for (let i = 0; i < n; i++) { const a = f(i / n), b = f((i + 1) / n); o.push(a.x, a.y, a.z, b.x, b.y, b.z); } }, R = 1.0009;
    for (let lo = -180; lo < 180; lo += 15) lin(fina, k => vec(lo, -75 + 150 * k, R), 60); for (let la = -75; la <= 75; la += 15) if (la) lin(fina, k => vec(-180 + 360 * k, la, R), 144); for (const la of [0, 23.44, -23.44, 66.56, -66.56]) lin(forte, k => vec(-180 + 360 * k, la, R), 180);
    for (const [p, op] of [[fina, .085], [forte, .2]]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xf4efe2, transparent: true, opacity: op, depthWrite: false })); m.renderOrder = 1; scene.add(m); } }

  // céu: estrelas reais (posição, brilho e cor do catálogo) + Via Láctea
  const sky = new T.Group(); scene.add(sky);
  { const p = [], c = [], s = [], v = new T.Vector3(), col = new T.Color(); const put = (ra, de, size, bv, k) => { vec(ra, de, 80, v); p.push(v.x, v.y, v.z); const t = Math.max(-.3, Math.min(1.8, bv)); col.setRGB(t < .4 ? .72 + t * .5 : 1, t < .4 ? .82 + t * .3 : 1.02 - t * .26, t < .4 ? 1 : 1.18 - t * .5); c.push(col.r * k, col.g * k, col.b * k); s.push(size); };
    for (const [ra, de, m, bv] of stars) put(ra, de, Math.max(2, 7.4 - m * .95), bv, Math.min(1.1, 1.3 - m * .11));
    const gp = vec(192.86, 27.13), gc = vec(266.4, -28.94), gy = gp.clone().cross(gc); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 12000; i++) { const l = rnd() * 6.2832, b = (rnd() + rnd() + rnd() - 1.5) * (rnd() < .35 ? 2.1 : .42); const q = gc.clone().multiplyScalar(Math.cos(l) * Math.cos(b)).addScaledVector(gy, Math.sin(l) * Math.cos(b)).addScaledVector(gp, Math.sin(b)); const [ra, de] = toLL(q); put(ra, de, 1.5 + rnd() * .8, rnd() * 1.4 - .2, .25 + rnd() * .5); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('size', new T.Float32BufferAttribute(s, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 1 } }, vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uPx; void main(){ vC=color; gl_PointSize=size*uPx; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*pow(max(1.-d,0.),1.6)*1.5,1.); }` });
    const pts = new T.Points(g, m); pts.frustumCulled = false; sky.add(pts); sky.userData.px = m.uniforms.uPx;
    // Via Láctea pintada uma única vez numa textura
    const rt = new T.WebGLRenderTarget(small ? 1024 : 2048, small ? 512 : 1024, { depthBuffer: false, colorSpace: T.SRGBColorSpace }), bs = new T.Scene(), bc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    bs.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { gp: { value: gp }, gc: { value: gc }, gy: { value: gy } }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 vUv; uniform vec3 gp,gc,gy; float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); } float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ float lo=(vUv.x*2.-1.)*3.14159265, la=(vUv.y-.5)*3.14159265; vec3 d=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo)); float b=dot(d,gp), c=dot(d,gc), y=dot(d,gy);
        float w=fb(d*3.+2.), w2=fb(d*8.+w*2.5); float core=exp(-b*b*(26.-14.*smoothstep(.2,1.,c)))*(.32+.85*smoothstep(-.6,1.,c)); float dust=smoothstep(.42,.72,fb(d*6.+9.)+.32*exp(-b*b*240.)-.02);
        vec3 col=mix(vec3(.2,.22,.27),vec3(.55,.49,.42),smoothstep(-.1,1.,c))*core*(.35+1.1*w2)*(1.-.86*dust); gl_FragColor=vec4(col*.05,1.); }` })));
    renderer.setRenderTarget(rt); renderer.render(bs, bc); renderer.setRenderTarget(null);
    const mw = new T.Mesh(sphere(90, 48, 32), new T.MeshBasicMaterial({ map: rt.texture, side: T.BackSide, depthWrite: false, toneMapped: false, dithering: true })); mw.renderOrder = 1; /* depois da Terra: o que ela cobre não é pintado */ sky.add(mw); }

  const near = { value: 1 };
  // auroras: cortinas de luz em volta dos polos magnéticos, só no lado da noite
  const auroraU = { uT: { value: 0 }, uSun: { value: sun } };
  for (const [plon, plat] of [[-72.7, 80.7], [107.3, -80.7]]) { const pole = vec(plon, plat), a = new T.Vector3(0, 1, 0).cross(pole).normalize(), b = pole.clone().cross(a), p = [], u = [], x = [], N = 260; for (let i = 0; i <= N; i++) { const th = i / N * Math.PI * 2, r = (21 + 2.2 * Math.sin(th * 3) + 1.3 * Math.sin(th * 7 + 1)) * RAD, d = pole.clone().multiplyScalar(Math.cos(r)).addScaledVector(a, Math.sin(r) * Math.cos(th)).addScaledVector(b, Math.sin(r) * Math.sin(th)); for (const h of [1.006, 1.075]) p.push(d.x * h, d.y * h, d.z * h); u.push(i / N, 0, i / N, 1); if (i < N) { const q = i * 2; x.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x);
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: auroraU, vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vN; uniform float uT; uniform vec3 uSun; float h(float n){return fract(sin(n)*43758.5453);} float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);} void main(){ float x=vUv.x*90.; float r=n1(x+uT*.35)*.6+n1(x*3.1-uT*.6)*.4; float ray=.45+.55*n1(x*9.+uT*1.4); float y=vUv.y; float a=smoothstep(0.,.08,y)*pow(1.-y,1.7)*smoothstep(.3,.8,r)*ray; vec3 c=mix(vec3(.3,.9,.55),vec3(.62,.32,.42),smoothstep(.3,.95,y)); gl_FragColor=vec4(c*a*.6*smoothstep(.18,-.2,dot(vN,uSun)),1.); }` })); m.renderOrder = 4; scene.add(m); }

  // estrela cadente de vez em quando, ao fundo
  const meteor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vUv; uniform float uA; void main(){ float w=1.-abs(vUv.y-.5)*2.; gl_FragColor=vec4(vec3(.85,.93,1.)*pow(vUv.x,3.)*w*w*uA,1.); }` })); meteor.visible = false; scene.add(meteor); let mNext = 6, mT = -1; const mA = new T.Vector3(), mB = new T.Vector3();
  function meteors(dt) { if (still) return; if (mT < 0) { if ((mNext -= dt) > 0) return; const f = cam.position.clone().negate().normalize(), r = f.clone().cross(cam.up).normalize(), u = r.clone().cross(f), sx = Math.random() < .5 ? -1 : 1; mA.copy(cam.position).addScaledVector(f, 26).addScaledVector(r, sx * (5 + Math.random() * 7)).addScaledVector(u, 3 + Math.random() * 5); mB.copy(r).multiplyScalar(-sx * (.5 + Math.random() * .5)).addScaledVector(u, -.55).normalize(); mT = 0; mNext = 9 + Math.random() * 16; meteor.visible = true; }
    mT += dt / .9; const k = Math.min(1, mT); meteor.position.copy(mA).addScaledVector(mB, k * 7); const z = cam.position.clone().sub(meteor.position).normalize(), y = z.clone().cross(mB).normalize(); meteor.matrixAutoUpdate = false; meteor.matrix.makeBasis(mB.clone().multiplyScalar(2.6), y.multiplyScalar(.035), z).setPosition(meteor.position); meteor.material.uniforms.uA.value = Math.sin(Math.PI * k) * 1.3; if (k >= 1) { mT = -1; meteor.visible = false; } }

  // pulso: anel que se abre e feixe que sobe onde chegou uma notícia
  const pulses = Array.from({ length: 16 }, () => { const U = { uK: { value: 0 }, uC: { value: new T.Color() }, uW: { value: 1 } }, ring = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U, vertexShader: `varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vUv; uniform float uK; uniform vec3 uC; void main(){ float d=length(vUv), a=0.; for(int i=0;i<3;i++){ float k=uK*1.5-float(i)*.22; if(k>0.&&k<1.) a+=smoothstep(.05,0.,abs(d-k))*(1.-k); } a+=smoothstep(.16,0.,d)*(1.-uK); if(a<.004) discard; gl_FragColor=vec4(mix(uC,vec3(1.),.25),min(1.,a)); }` })), beam = new T.Mesh(new T.CylinderGeometry(.16, 1, 1, 8, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: U, vertexShader: `varying float vH; void main(){ vH=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying float vH; uniform float uK; uniform vec3 uC; void main(){ gl_FragColor=vec4(mix(uC,vec3(1.),.4)*pow(1.-vH,1.6)*smoothstep(1.,.35,uK)*smoothstep(0.,.05,uK),1.); }` })); ring.visible = beam.visible = false; ring.renderOrder = 6; beam.renderOrder = 6; scene.add(ring, beam); return { U, ring, beam, t: 2, ms: 5 }; });
  function pulse(ll, color, size = 1) { const p = pulses.reduce((a, b) => a.t > b.t ? a : b); p.t = 0; p.size = size; p.U.uC.value.set(color).convertLinearToSRGB(); for (const m of [p.ring, p.beam]) { vec(ll[0], ll[1], 1.004, m.position); m.lookAt(m.position.x * 2, m.position.y * 2, m.position.z * 2); m.visible = true; } }
  function drawPulses(dt) { for (const p of pulses) { if (p.t >= 1) continue; p.t += dt / (still ? 3 : 4.5); const k = Math.min(1, p.t); p.U.uK.value = k; const w = Math.max(.3, near.value); p.ring.scale.setScalar(.34 * p.size * w); p.beam.scale.set(.006 * w, .006 * w, .3 * p.size * w * Math.min(1, k * 5)); if (k >= 1) p.ring.visible = p.beam.visible = false; } }

  // Sol e Lua nas posições reais
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(.07, '#fff'); g.addColorStop(.12, 'rgba(255,240,214,.75)'); g.addColorStop(.3, 'rgba(255,214,160,.2)'); g.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); })();
  const sunS = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false })); sunS.scale.setScalar(19); scene.add(sunS);
  const moonU = { map: { value: null }, uSun: { value: sun } }; setTimeout(() => loader.load('assets/moon.webp', t => { t.colorSpace = T.SRGBColorSpace; moonU.map.value = t; moon.visible = true; }), 3500);
  const moon = new T.Mesh(new T.SphereGeometry(.27, 40, 28), new T.ShaderMaterial({ uniforms: moonU, vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vUv; varying vec3 vN; uniform sampler2D map; uniform vec3 uSun; void main(){ float l=smoothstep(-.08,.5,dot(normalize(vN),uSun)); gl_FragColor=vec4(texture2D(map,vUv).rgb*(l*1.25+.03),1.);
#include <colorspace_fragment>
  }` })); moon.visible = false; scene.add(moon);
  function heavens() { const t = Date.now(); vec(...subsolar(t), 1, sun); sunS.position.copy(sun).multiplyScalar(70); vec(...sublunar(t), 9, moon.position); moon.lookAt(0, 0, 0); sky.rotation.y = -gmst(t) * RAD; }
  heavens();

  // formas dos países, para clique e destaque
  const S = {}; for (const id in shapesRaw) { const polys = shapesRaw[id].map(p => p.map(r => decode(r))); S[id] = { polys: polys.map(p => { let x0 = 999, x1 = -999, y0 = 99, y1 = -99, area = 0; const un = []; let px = null; for (const ring of p) { const o = []; px = null; for (const [x, y] of ring) { const X = px === null ? (un[0] ? un[0][0][0] + wrap(x - un[0][0][0]) : x) : px + wrap(x - px); o.push([X, y]); px = X; } un.push(o); } const r = un[0]; for (let i = 0; i < r.length; i++) { const [x, y] = r[i], [a, b] = r[(i + 1) % r.length]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); area += x * b - a * y; } return { rings: un, x0, x1, y0, y1, area: Math.abs(area / 2) * Math.cos((y0 + y1) / 2 * RAD) }; }) }; }
  const inPoly = (p, x, y) => { if (y < p.y0 || y > p.y1) return false; for (const X of [x, x + 360, x - 360]) { if (X < p.x0 || X > p.x1) continue; let c = false; for (const r of p.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[i], [bx, by] = r[j]; if ((ay > y) !== (by > y) && X < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c; } if (c) return true; } return false; };
  let alias = id => id, centers = {};
  function countryAt(lon, lat) {
    if (lat < -72) return 'AQ';
    for (const id in S) for (const p of S[id].polys) if (inPoly(p, lon, lat)) return alias(id);
    let best = null, bd = Math.max(.012, .011 * (view.d - 1) + .006); const q = vec(lon, lat); for (const id in centers) { const a = q.angleTo(vec(...centers[id].ll)); if (a < bd && centers[id].small) { bd = a; best = id; } } return best;
  }

  /** O ponto está no território? Vale qualquer pedaço dele, ilhas e regiões afastadas também. */
  const dentro = (id, lon, lat) => { for (const k in S) if ((k === id || alias(k) === id) && S[k].polys.some(p => inPoly(p, lon, lat))) return true; return false; };
  /** O caminho de a até b passou a menos de `raio` graus de algum pedaço do território? Mede até a linha da fronteira, com ilhas pequenas também. */
  function toca(id, a, b, raio) {
    const c = Math.max(.15, Math.cos((a[1] + b[1]) / 2 * RAD)), bx = wrap(b[0] - a[0]) * c, by = b[1] - a[1], L = bx * bx + by * by || 1e-9, mx = raio / c, lo0 = a[0] + Math.min(0, bx / c) - mx, lo1 = a[0] + Math.max(0, bx / c) + mx, la0 = Math.min(a[1], b[1]) - raio, la1 = Math.max(a[1], b[1]) + raio, r2 = raio * raio;
    const ate = (px, py, qx, qy, ux, uy, l) => { const k = Math.max(0, Math.min(1, ((px - qx) * ux + (py - qy) * uy) / l)), x = px - qx - ux * k, y = py - qy - uy * k; return x * x + y * y; };
    for (const k in S) { if (k !== id && alias(k) !== id) continue; for (const p of S[k].polys) { if (p.y1 < la0 || p.y0 > la1) continue; if (inPoly(p, b[0], b[1])) return true;
      for (const g of [0, 360, -360]) { if (p.x1 + g < lo0 || p.x0 + g > lo1) continue; for (const r of p.rings) { let q = r[r.length - 1], x0 = (q[0] + g - a[0]) * c, y0 = q[1] - a[1]; for (const q of r) { const x1 = (q[0] + g - a[0]) * c, y1 = q[1] - a[1], ux = x1 - x0, uy = y1 - y0, l = ux * ux + uy * uy || 1e-9;
        if (ate(x1, y1, 0, 0, bx, by, L) < r2 || ate(0, 0, x0, y0, ux, uy, l) < r2 || ate(bx, by, x0, y0, ux, uy, l) < r2) return true;
        const d = bx * uy - by * ux; if (d) { const s = (x0 * uy - y0 * ux) / d, t = (x0 * by - y0 * bx) / d; if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return true; } x0 = x1; y0 = y1; } } } } }
    return false;
  }
  /** Quantos graus de terra cabem em tantos pontos da tela, no meio do globo. */
  const graus = px => px * 2 * (view.d - 1) * Math.tan(cam.fov / 2 * RAD) / HH / RAD;
  const bordas = {};
  /** Ponto mais próximo da fronteira: [graus, lon, lat]. Ignora ilhotas, para a seta não apontar para um rochedo. */
  function fronteira(id, lon, lat) {
    const ps = S[id]?.polys; if (!ps) return null; const b = bordas[id] ||= (() => { const mx = Math.max(...ps.map(p => p.area)), r = ps.filter(p => p.area >= mx * .04).map(p => p.rings[0]), v = []; for (const o of r) for (const [x, y] of o) { const c = Math.cos(y * RAD); v.push(c * Math.cos(x * RAD), c * Math.sin(x * RAD), Math.sin(y * RAD)); } return { r, v: Float32Array.from(v), p: r.flat() }; })();
    const c = Math.cos(lat * RAD), X = c * Math.cos(lon * RAD), Y = c * Math.sin(lon * RAD), Z = Math.sin(lat * RAD); let m = -2, k = 0; for (let i = 0; i < b.v.length; i += 3) { const d = b.v[i] * X + b.v[i + 1] * Y + b.v[i + 2] * Z; if (d > m) { m = d; k = i / 3; } }
    let o = [Math.acos(Math.min(1, m)) / RAD, b.p[k][0], b.p[k][1]];
    // de perto, mede até a linha entre dois pontos: há fronteiras retas com centenas de quilômetros sem nenhum ponto no meio
    if (o[0] < 20) for (const r of b.r) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const ax = wrap(r[j][0] - lon) * c, ay = r[j][1] - lat, bx = wrap(r[i][0] - lon) * c, by = r[i][1] - lat, dx = bx - ax, dy = by - ay; if (Math.abs(dx) > 90 * c) continue; const u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), x = ax + dx * u, y = ay + dy * u, d = Math.hypot(x, y); if (d < o[0]) o = [d, lon + x / c, lat + y]; }
    return o;
  }

  // país selecionado, levantado do globo como uma peça
  let lifted = null; const capU = { ...shared, uMask: { value: null }, uBox: { value: new T.Vector4() }, uLift: { value: 0 }, uTint: { value: new T.Color() }, uFade: { value: 1 } };
  function buildLift(id) {
    const all = Object.keys(S).filter(k => k === id).flatMap(k => S[k].polys); if (!all.length || id === 'AQ') return null;
    const main = all.reduce((a, b) => a.area > b.area ? a : b), mx = (main.x0 + main.x1) / 2, my = (main.y0 + main.y1) / 2;
    const polys = all.map(p => { const c = (p.x0 + p.x1) / 2, sh = Math.round((mx - c) / 360) * 360; return { ...p, sh }; }).filter(p => p === main || p.area > main.area * .12 || Math.hypot(((p.x0 + p.x1) / 2 + p.sh - mx) * Math.cos(my * RAD), (p.y0 + p.y1) / 2 - my) < Math.max(14, (main.x1 - main.x0) * .75));
    let x0 = 999, x1 = -999, y0 = 99, y1 = -99; for (const p of polys) { x0 = Math.min(x0, p.x0 + p.sh); x1 = Math.max(x1, p.x1 + p.sh); y0 = Math.min(y0, p.y0); y1 = Math.max(y1, p.y1); }
    const pad = Math.max(x1 - x0, y1 - y0) * .03 + .05; x0 -= pad; x1 += pad; y0 = Math.max(-89.9, y0 - pad); y1 = Math.min(89.9, y1 + pad);
    const w = x1 - x0, h = y1 - y0, kx = Math.cos((y0 + y1) / 2 * RAD), sc = (small ? 1024 : 2048) / Math.max(w * kx, h), cw = Math.max(64, Math.round(w * kx * sc)), ch = Math.max(64, Math.round(h * sc));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#f00'; c.lineJoin = 'round';
    const path = new Path2D(); for (const p of polys) for (const r of p.rings) { r.forEach(([x, y], i) => path[i ? 'lineTo' : 'moveTo']((x + p.sh - x0) / w * cw, (y1 - y) / h * ch)); path.closePath(); }
    c.fill(path, 'evenodd'); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#0f0'; c.lineWidth = Math.max(cw, ch) / 250; c.stroke(path);
    const mask = new T.CanvasTexture(cv); mask.anisotropy = 4;
    const N = 72, pos = [], uv = [], ix = [], v = new T.Vector3(); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { vec(x0 + w * i / N, y0 + h * j / N, 1, v); pos.push(v.x, v.y, v.z); uv.push(i / N, j / N); if (i < N && j < N) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); cg.setIndex(ix);
    const wp = [], wt = []; for (const p of polys) for (const r of p.rings) for (let i = 1; i <= r.length; i++) { const a = vec(...r[i - 1]), b = vec(...r[i % r.length]); for (const [q, t] of [[a, 0], [b, 0], [a, 1], [b, 0], [b, 1], [a, 1]]) { wp.push(q.x, q.y, q.z); wt.push(t); } }
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); wg.setAttribute('top', new T.Float32BufferAttribute(wt, 1));
    const g = new T.Group(), U = { ...capU, uMask: { value: mask }, uBox: { value: new T.Vector4(x0, y0, w, h) }, uLift: { value: 0 }, uTint: { value: new T.Color() } };
    g.add(new T.Mesh(wg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: `attribute float top; varying float vT; uniform float uLift; void main(){ vT=top; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*(1.+uLift*top),1.); }`, fragmentShader: `varying float vT; uniform vec3 uTint; void main(){ gl_FragColor=vec4(uTint*(.22+.85*vT*vT),1.);
#include <colorspace_fragment>
    }` })));
    const cap = new T.Mesh(cg, new T.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: `varying vec2 vM; varying vec3 vP; uniform float uLift; void main(){ vM=uv; vP=position*(1.+uLift); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }`,
      fragmentShader: `varying vec2 vM; varying vec3 vP; uniform sampler2D uMask; uniform vec4 uBox; uniform vec3 uTint; ${SURFACE}
      void main(){ vec4 m=texture2D(uMask,vM); float a=max(smoothstep(.35,.65,m.r),smoothstep(.3,.7,m.g)); if(a<.02) discard; vec2 ll=uBox.xy+vM*uBox.zw; vec2 uv=vec2((ll.x+180.)/360.,(ll.y+90.)/180.); vec3 n=normalize(vP);
        vec3 c=surface(uv,n,normalize(cameraPosition-vP),2.6,1.); c=mix(vec3(dot(c,vec3(.33))),c,1.12)*1.3+.01; c=mix(c,uTint*(.3+dot(c,vec3(.33))*1.5),.1); c=mix(c,mix(uTint,vec3(1.),.72),smoothstep(.3,.8,m.g)); gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
      }` })); cap.renderOrder = 2; g.add(cap);
    g.userData = { U, mask, size: Math.max(w * kx, h), c: [mx, my], h: .012 + Math.min(.05, Math.max(w * kx, h) * .0016), t: 0, dir: 1 }; return g;
  }
  const dying = [];
  function select(id, color) {
    if (lifted) { lifted.userData.dir = -1; dying.push(lifted); lifted = null; } api.selected = id || null;
    if (id) { lifted = buildLift(id); if (lifted) { lifted.userData.U.uTint.value.set(color || '#ffffff'); scene.add(lifted); } }
  }

  // agulhas de luz: cada uma é um lugar citado nas notícias; a altura é a quantidade
  const NMAX = 900, needleG = new T.CylinderGeometry(.35, 1, 1, 5, 1, true); needleG.translate(0, .5, 0); needleG.rotateX(Math.PI / 2);
  const needles = new T.InstancedMesh(needleG, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uOp: { value: 1 }, uTime: { value: 0 }, uW: near }, vertexShader: `varying float vH; varying vec3 vC; attribute float fresh; varying float vF; uniform float uW; void main(){ vH=position.z; vF=fresh; vC=instanceColor; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*vec3(uW,uW,.35+.65*uW),1.); }`, fragmentShader: `varying float vH,vF; varying vec3 vC; uniform float uOp,uTime; void main(){ float p=vF>0.?.75+.5*sin(uTime*3.+vF*40.):.8; gl_FragColor=vec4(mix(vC,vec3(1.),.42*exp(-vH*9.)),(1.-vH*.9)*p*uOp); }` }), NMAX);
  needles.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NMAX * 3), 3); needleG.setAttribute('fresh', new T.InstancedBufferAttribute(new Float32Array(NMAX), 1)); needles.frustumCulled = false; needles.count = 0; needles.renderOrder = 4; scene.add(needles);
  function setPoints(list) { // [{ll,n,color,fresh}]
    const o = new T.Object3D(), c = new T.Color(); needles.count = Math.min(NMAX, list.length);
    list.slice(0, NMAX).forEach((p, i) => { vec(p.ll[0], p.ll[1], 1.001, o.position); o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2); const h = .012 + Math.log2(1 + p.n) * .021, w = .0026 + Math.min(.0026, p.n * .0002); o.scale.set(w, w, h); o.updateMatrix(); needles.setMatrixAt(i, o.matrix); c.set(p.color).convertLinearToSRGB(); needles.instanceColor.setXYZ(i, c.r, c.g, c.b); needleG.attributes.fresh.setX(i, p.fresh ? (i % 97 + 1) / 98 : 0); });
    needles.instanceMatrix.needsUpdate = needles.instanceColor.needsUpdate = needleG.attributes.fresh.needsUpdate = true;
  }

  // arcos de conexão entre países
  const arcs = new T.Group(); scene.add(arcs); const arcTime = { value: 0 };
  function setArcs(list) { // [{a:[lon,lat], b, w:0..1, color}]
    arcs.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); arcs.clear();
    for (const x of list) { if (!x.a || !x.b) continue; const a = vec(...x.a), b = vec(...x.b), ang = a.angleTo(b); if (ang < .01) continue; const R = .0012 + .0022 * x.w, pts = [], n = 40, axis = a.clone().cross(b).normalize(), H = .05 + ang * .2; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(a.clone().applyAxisAngle(axis, ang * t).multiplyScalar(1.004 + H * Math.sin(Math.PI * t) ** .85)); }
      const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 56, R, 6), col = new T.Color(x.color).convertLinearToSRGB();
      const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: arcTime, uC: { value: col }, uB: { value: performance.now() / 1000 }, uR: { value: R }, uW: near }, vertexShader: `varying float vU; uniform float uR,uW; void main(){ vU=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position-normal*uR*(1.-uW),1.); }`, fragmentShader: `varying float vU; uniform float uT,uB; uniform vec3 uC; void main(){ float g=clamp((uT-uB)*1.1,0.,1.); if(vU>g) discard; float f=fract(vU*2.2-uT*.32); float p=smoothstep(.0,.9,f)*smoothstep(1.,.93,f); gl_FragColor=vec4(mix(uC,vec3(1.),p*.35),.62+.38*p); }` })); m.renderOrder = 5; arcs.add(m); }
  }

  // câmera: orbita, aproxima, inclina
  const view = { lon: -30, lat: 8, d: still ? 3.35 : 9, tilt: 0, ox: 0, oy: 0 }, vel = { x: 0, y: 0 }; let fly = null, idle = 0, spin = !still, W = 1, HH = 1, oxT = 0, oyT = 0; const T0 = new T.Vector3(), N0 = new T.Vector3(), E0 = new T.Vector3(), D0 = new T.Vector3();
  function place() {
    vec(view.lon, view.lat, 1, N0); E0.set(N0.z, 0, -N0.x).normalize(); const no = N0.clone().cross(E0); T0.copy(N0); D0.copy(N0).multiplyScalar(Math.cos(view.tilt)).addScaledVector(no, -Math.sin(view.tilt)); cam.position.copy(T0).addScaledVector(D0, view.d - 1); cam.up.copy(no); cam.lookAt(T0);
    cam.near = Math.min(Math.max(.004, (view.d - 1) * .08), (view.d - 1) * .3); cam.setViewOffset(W, HH, -view.ox * W, -view.oy * HH, W, HH);
  }
  function flyTo(ll, d, { tilt = 0, ms = 1500 } = {}) {
    const to = { lon: view.lon + wrap(ll[0] - view.lon), lat: Math.max(-80, Math.min(80, ll[1])), d, tilt }, from = { ...view }; const dist = Math.hypot(to.lon - from.lon, to.lat - from.lat); vel.x = vel.y = 0;
    if (still) { Object.assign(view, to); view.ox = oxT; view.oy = oyT; return; } fly = { from, to, t: 0, ms: Math.max(ms, Math.min(2600, ms * .7 + dist * 13)), hop: Math.min(.9, dist / 110) * Math.max(0, 2.7 - Math.max(from.d, d)) };
  }
  const minD = 1.00004, maxD = 9; // de fora do planeta até a rua
  const solo = chao({ scene, cam, vec, toLL, credito, max: small ? 0 : Math.min(1, (devicePixelRatio || 1) - 1) });
  const ptr = new Map(); let moved = 0, pinch = 0, lastHover = 0, hoverId = null;
  const ray = (x, y) => { const r = canvas.getBoundingClientRect(), n = new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), rc = new T.Raycaster(); rc.setFromCamera(n, cam); const h = rc.ray.intersectSphere(new T.Sphere(new T.Vector3(), 1), new T.Vector3()); return h && toLL(h); };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; vel.x = vel.y = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse' && performance.now() - lastHover > 45) { lastHover = performance.now(); const ll = ray(e.clientX, e.clientY), id = ll && countryAt(...ll); if (id !== hoverId) { hoverId = id; canvas.style.cursor = id ? 'pointer' : 'grab'; } onHover?.(id, e.clientX, e.clientY); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); idle = 0;
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) perto(pinch / s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = s; return; }
    if (moved < (e.pointerType === 'touch' ? 14 : 6)) return; fly = null; const k = (view.d - 1) * 2 * Math.tan(17.5 * RAD) / HH / RAD; const kx = k / Math.max(.3, Math.cos(view.lat * RAD)); vel.x = -dx * kx; vel.y = dy * k; view.lon += vel.x; view.lat = Math.max(-82, Math.min(82, view.lat + vel.y)); onHover?.(null);
  });
  /** Aproxima ou afasta mantendo sob o cursor (ou entre os dedos) o mesmo lugar. */
  function perto(f, x, y) { fly = null; idle = 0; const a = view.d < 3 && ray(x, y); view.d = Math.max(minD, Math.min(maxD, 1 + (view.d - 1) * f)); if (!a) return; place(); cam.updateMatrixWorld(); const b = ray(x, y); if (b) { view.lon += wrap(a[0] - b[0]); view.lat = Math.max(-82, Math.min(82, view.lat + a[1] - b[1])); } }
  const up = e => { const had = ptr.delete(e.pointerId); if (had && !ptr.size && moved < (e.pointerType === 'touch' ? 14 : 6) && e.type === 'pointerup') { const ll = ray(e.clientX, e.clientY); if (view.d > 1.12) onPick?.(ll && countryAt(...ll), ll); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hoverId = null; onHover?.(null); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); perto(Math.exp(Math.max(-90, Math.min(90, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * .0032), e.clientX, e.clientY); }, { passive: false });
  canvas.addEventListener('keydown', e => { const s = (view.d - 1) * 9, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (k) { e.preventDefault(); fly = null; idle = 0; view.lon += k[0]; view.lat = Math.max(-82, Math.min(82, view.lat + k[1])); } else if (e.key === '+' || e.key === '=') zoom(.75); else if (e.key === '-') zoom(1.33); });
  function zoom(f) { idle = 0; flyTo([view.lon, view.lat], Math.max(minD, Math.min(maxD, 1 + (view.d - 1) * f)), { ms: 420, tilt: view.tilt }); }

  // nomes sobre o globo
  let labels = []; const tmp = new T.Vector3();
  function setLabels(list) { labelsEl.textContent = ''; labels = list.map(l => { const el = document.createElement('span'); el.textContent = l.t; el.className = l.cls || (l.hot ? 'hot' : ''); labelsEl.append(el); return { ...l, el, v: vec(...l.ll, 1.004), w: 0, on: false }; }); const mede = () => labels.forEach(l => { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }); mede(); document.fonts?.ready.then(mede); }
  function drawLabels() {
    if (labelsEl.hidden) return; const boxes = [], cap = view.d > 5 || solo.perto > .5 ? 0 : view.d > 2.8 ? 22 : view.d > 1.8 ? 36 : 60, cd = cam.position; let shown = 0;
    for (const l of labels) { let ok = shown < cap || l.id === api.selected; if (ok) { tmp.copy(cd).sub(l.v).normalize(); ok = tmp.dot(l.v) > .3 && l.id !== api.selected; } let x, y; if (ok) { tmp.copy(l.v).project(cam); x = (tmp.x + 1) / 2 * W; y = (1 - tmp.y) / 2 * HH; ok = x - l.w / 2 > api.margemE && x + l.w / 2 < W - api.margem && y > api.topo + 12 && y < HH * api.piso && !boxes.some(b => Math.abs(b[0] - x) < (b[2] + l.w) / 2 + 8 && Math.abs(b[1] - y) < (b[3] + l.h) / 2 + 3); }
      if (ok) { shown++; boxes.push([x, y, l.w, l.h]); l.el.style.transform = `translate(${(x - l.w / 2).toFixed(1)}px,${(y - l.h / 2).toFixed(1)}px)`; } if (ok !== l.on) { l.on = ok; l.el.classList.toggle('on', ok); } }
  }

  const pins = new Set(); const pin = (el, ll) => { const p = { el, v: vec(ll[0], ll[1], 1.01), m: 0, w: 0, h: 0, on: null }; pins.add(p); const off = () => { pins.delete(p); el.remove(); }; off.vai = q => vec(q[0], q[1], 1.01, p.v); return off; };
  function drawPins() {
    // mede todos antes de mover qualquer um: ler e escrever alternado obriga o navegador a refazer o layout a cada marcador
    const z = performance.now(); for (const p of pins) if (!p.m || z - p.m > 1500) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.m = z; }
    const lim = W - api.margem; for (const p of pins) { tmp.copy(cam.position).sub(p.v).normalize(); const front = tmp.dot(p.v) > .12, w = p.w, h = p.h; let ok = front, x, y; if (front) { tmp.copy(p.v).project(cam); x = (tmp.x + 1) / 2 * W; y = (1 - tmp.y) / 2 * HH; ok = x > api.margemE && x < lim && y > api.topo && y < HH; } if (ok !== p.on) { p.on = ok; p.el.classList.toggle('on', ok); } if (!ok) continue; const px = x + 16 + w > lim - 6 ? x - w - 12 : x + 16; p.el.style.transform = `translate(${Math.max(api.margemE + 8, px).toFixed(1)}px,${(y - h - 14 < api.topo + 4 ? y + 14 : y - h - 14).toFixed(1)}px)`; }
  }

  // peças de jogo desenhadas junto com o globo, numa chamada só: 0 é sinal (anel), 1 é lixo espacial (pedra girando). Como elementos da página, cada uma custava uma camada a mais por quadro.
  let lista = null; const PM = 96, pecaG = new T.BufferGeometry(), pecaP = new T.BufferAttribute(new Float32Array(PM * 3), 3), pecaT = new T.BufferAttribute(new Float32Array(PM * 2), 2); pecaG.setAttribute('position', pecaP); pecaG.setAttribute('tipo', pecaT);
  const pecaU = { uPx: { value: 1 }, uT: { value: 0 } }, pecaM = new T.Points(pecaG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pecaU, vertexShader: `attribute vec2 tipo; varying vec2 vQ; varying float vA; uniform float uPx,uT; void main(){ vQ=vec2(tipo.x,tipo.x>.5?uT*2.1+tipo.y:0.); vec3 n=normalize(position); vA=smoothstep(.06,.2,dot(n,normalize(cameraPosition-position))); gl_PointSize=(tipo.x>.5?34.:22.)*uPx; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vQ; varying float vA; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float w=fwidth(p.x)*1.2, a; vec3 c; if(vQ.x<.5){ float r=length(p); a=1.-smoothstep(.86-w,.86,r); c=mix(vec3(.024,.027,.031),vec3(1.),smoothstep(.55-w,.55,r)); c=mix(vec3(.498,.89,.776),c,smoothstep(.34-w,.34,r)); if(r>.34&&r<.55) a*=.55; }
      else { float s=sin(vQ.y),k=cos(vQ.y); p=mat2(k,-s,s,k)*p; float g=atan(p.y,p.x), m=6.2831853/6., q=length(p)*cos(mod(g+.18*sin(g*2.),m)-m*.5)/.8; a=1.-smoothstep(.92-w,.92,q); c=mix(vec3(.784,.271,.235),vec3(.165,.047,.04),smoothstep(.76-w,.76,q)); c*=1.-.16*step(0.,p.x+p.y*.6); } a*=vA; if(a<.01) discard; gl_FragColor=vec4(c,a); }` })); pecaM.frustumCulled = false; pecaM.renderOrder = 7; pecaM.visible = false; scene.add(pecaM);
  function pecas(l) { lista = l; pecaM.visible = !!l; }
  function drawPecas(now) { if (!lista) return; let n = 0; for (const p of lista) { if (p.fora || n >= PM) continue; vec(p.ll[0], p.ll[1], 1.01, tmp); pecaP.setXYZ(n, tmp.x, tmp.y, tmp.z); pecaT.setXY(n, p.tipo, p.ll[2] || 0); n++; } pecaG.setDrawRange(0, n); pecaP.needsUpdate = pecaT.needsUpdate = true; pecaU.uPx.value = dpr; pecaU.uT.value = still ? 0 : now / 1000 % 1000; }

  // cores por país (mapa de calor, blocos, destaque ao passar o mouse)
  const want = new Float32Array(1024), have = new Float32Array(1024); let idIndex = {};
  function setIds(list) { idIndex = {}; list.forEach((id, i) => { if (id) (idIndex[id] ||= []).push(i + 1); }); }
  function paint(map) { want.fill(0); const c = new T.Color(); for (const id in map) { const [hex, a] = map[id]; c.set(hex); for (const k of idIndex[id] || []) want.set([c.r * 255, c.g * 255, c.b * 255, a * 255], k * 4); } for (let k = 0; k < 256; k++) if (have[k * 4 + 3] < 1 && want[k * 4 + 3]) have.set(want.subarray(k * 4, k * 4 + 3), k * 4); }
  let hov = 0, pintou = true;

  let last = performance.now(), acc = 0, frames = 0, dpr = 1, lentas = 0, boas = 0, ultimo = 0, dimT = 0, cloudT = .9, needleT = 1, paused = false;
  const mexendo = () => aCada || ptr.size || fly || Math.abs(vel.x) + Math.abs(vel.y) > .002 * Math.min(1, view.d - 1) || solo.mexe || idle < .35 || (lifted && lifted.userData.t < 1) || dying.length || Math.abs(oxT - view.ox) + Math.abs(oyT - view.oy) > .002 || pintando;
  let aCada = null, vista = null; // aCada: jogo ligado ao desenho do globo; vista: parte da tela que a folha deixa à mostra
  let pintando = true; const economiza = (n = 1) => { if (nivel >= 3 || leve) return; nivel = Math.min(3, nivel + n); lentas = -8; try { localStorage.setItem('perigeu:nivel', nivel); if (aCada) localStorage.setItem('perigeu:jogo', `${nivel}|${Date.now()}`); } catch {} resize(); };
  function resize() { W = canvas.clientWidth || innerWidth; HH = canvas.clientHeight || innerHeight; { const teto = [2.4e6, 1.6e6, 1.05e6, 7e5][nivel] * (aCada ? .8 : 1); dpr = Math.max(.5, Math.min([2, 1.25, .85, .65][nivel], devicePixelRatio || 1, small ? 1.5 : 2, Math.sqrt(teto / (W * HH)))); } renderer.setPixelRatio(dpr); renderer.setSize(W, HH, false); cam.aspect = W / HH; cam.fov = W < HH ? 35 * Math.min(1.55, HH / W * .78) : 35; cam.updateProjectionMatrix(); sky.userData.px.value = dpr; recorta(); }
  /** Só pinta o pedaço do globo que aparece: atrás da folha de leitura não há o que desenhar. */
  function recorta() { const v = vista; renderer.setScissorTest(!!v); if (v) renderer.setScissor(Math.floor(v[0] * W), Math.floor((1 - v[1] - v[3]) * HH), Math.ceil(v[2] * W), Math.ceil(v[3] * HH)); }
  new ResizeObserver(resize).observe(canvas); resize();
  function frame(now) {
    requestAnimationFrame(frame); if (paused) return;
    // parado, desenha poucas vezes por segundo; girando devagar, 30; quando a pessoa mexe, tudo o que o aparelho der
    const ativo = mexendo(), passo = ativo ? 0 : nivel > 2 ? (spin || pulses.some(p => p.t < 1) ? 80 : 250) : spin || pulses.some(p => p.t < 1) ? (nivel > 1 ? 45 : 30) : 125; if (now - ultimo < passo) return; const intervalo = now - ultimo; ultimo = now;
    if (intervalo < 700) { if (intervalo > (aCada ? 25 : passo + 36)) { boas = 0; lentas += (intervalo > 90 ? 4 : intervalo > 50 ? 2 : 1) * (aCada ? 2 : 1); if (lentas > 30) economiza(intervalo > 90 ? 2 : 1); } else if (++boas > 90) boas = lentas = 0; }
    const real = Math.max(0, Math.min(.3, (now - last) / 1000)), dt = Math.min(.05, real); last = now; acc += dt; frames++; aCada?.(now);
    if (acc > 2.5) { acc = frames = 0; heavens(); }
    if (fly) { fly.t = Math.min(1, fly.t + real * 1000 / fly.ms); const k = ease(fly.t), { from: a, to: b } = fly; view.lon = a.lon + (b.lon - a.lon) * k; view.lat = a.lat + (b.lat - a.lat) * k; view.tilt = a.tilt + (b.tilt - a.tilt) * k; view.d = 1 + Math.exp(Math.log(a.d - 1) + (Math.log(b.d - 1) - Math.log(a.d - 1)) * k) + Math.sin(Math.PI * k) * fly.hop; if (fly.t >= 1) fly = null; }
    else if (!ptr.size) { view.lon += vel.x; view.lat = Math.max(-82, Math.min(82, view.lat + vel.y)); vel.x *= .93; vel.y *= .93; idle += dt; if (spin && idle > 1.2 && view.d > 2.2 && !api.selected) view.lon += dt * 1.5 * Math.min(1, (idle - 1.2) / 2); }
    const s = 1 - Math.exp(-real * 6); view.ox += (oxT - view.ox) * s; view.oy += (oyT - view.oy) * s; earthMat.uniforms.uDim.value += (dimT - earthMat.uniforms.uDim.value) * s; cloudMat.uniforms.uOp.value += (cloudT * (1 - solo.perto) * Math.min(1, Math.max(.12, (view.d - 1.25) * .9)) - cloudMat.uniforms.uOp.value) * s; needles.material.uniforms.uOp.value += (needleT * (1 - solo.perto) - needles.material.uniforms.uOp.value) * s;
    let ch = false; for (let i = 0; i < 1024; i++) { const d = want[i] - have[i]; if (Math.abs(d) > .4) { have[i] += d * s; ch = true; } } pintando = ch; if (hov !== hoverId) ch = true; hov = hoverId;
    if (ch || pintou) { pintou = ch;
    for (let i = 0; i < 1024; i++) lut[i] = have[i]; if (hov && hov !== api.selected) for (const k of idIndex[hov] || []) { const a = lut[k * 4 + 3], q = k * 4; if (a < 60) { lut[q] = 190; lut[q + 1] = 215; lut[q + 2] = 255; lut[q + 3] = 95; } else { lut[q + 3] = Math.min(255, a + 45); } } lutT.needsUpdate = true; let tem = false; for (let i = 3; i < 1024 && !tem; i += 4) tem = lut[i] > 0; leveMat.uniforms.uTem.value = tem; }
    if (lifted && lifted.userData.t < 1) { const u = lifted.userData; u.t = Math.min(1, u.t + real / (still ? .01 : 1.1)); const k = 1 - (1 - u.t) ** 3; u.U.uLift.value = .0016 + u.h * k; }
    for (let i = dying.length; i--;) { const g = dying[i], u = g.userData; u.t -= real * 2.6; u.U.uLift.value = .0016 + u.h * Math.max(0, u.t) ** 2; if (u.t <= 0) { scene.remove(g); g.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); u.mask.dispose(); dying.splice(i, 1); } }
    near.value = Math.max(.14, Math.min(1, (view.d - 1) / 2.1)); arcTime.value = needles.material.uniforms.uTime.value = now / 1000; cloudMat.uniforms.uShift.value = still ? 0 : -now / 1000 * .00016; const z = Math.min(1, 1.6 / view.d); coastM.opacity = (.2 + z * .3) * (1 - solo.perto); borderM.opacity = (.2 + z * .42) * (1 - solo.perto); if (lifted) lifted.visible = solo.perto < .7;
    auroraU.uT.value = still ? 0 : now / 1000; meteors(real); drawPulses(real); drawPecas(now); place(); cam.updateMatrixWorld(); solo.quadro(view, W, HH, real); arcs.visible = solo.perto < .5; regua?.(view.d < 2.6 ? solo.mpx : 0); if (!assada || fatia || (!aCada && now - assadaEm > 18e4)) assa(); { const n = cloudMat.uniforms.uOp.value, junto = nivel > 0 && assada; clouds.visible = !junto && n > .02; /* em aparelho mais fraco, as nuvens entram na própria pintura da Terra */ leveMat.uniforms.uNuv.value = junto ? n : 0; leveMat.uniforms.uShift.value = cloudMat.uniforms.uShift.value; } renderer.render(scene, cam); if (pins.size) drawPins(); if (frames % 2 === 0 || !ativo || real > .04) drawLabels();
  }
  const api = { margem: 0, margemE: 0, piso: 1, topo: 60, view, selected: null, dentro, toca, graus, fronteira, pulse, pin, pecas, showLabels: v => { labelsEl.hidden = !v; }, hoverPaint: id => { hoverId = id; }, setIds, paint, setPoints, setArcs, setLabels, flyTo, zoom, select, setCenters: (c, a) => { centers = c; alias = a; }, offset: (x, y) => { oxT = x; oyT = y; }, spin: v => { spin = v && !still; idle = 0; }, mood: ({ dim = 0, clouds = .9, needles: n = 1 }) => { dimT = dim; cloudT = clouds; needleT = n; }, get nivel() { return nivel; }, vista: v => { if (String(v) === String(vista)) return; vista = v; recorta(); idle = 0; }, jogo: f => { aCada = f || null; /* o jogo já começa no nível que serviu neste aparelho, sem engasgar de novo para descobrir */ if (f) try { const [n, z] = (localStorage.getItem('perigeu:jogo') || '').split('|'); if (Date.now() - z < 2592e5 && +n > nivel) nivel = Math.min(3, +n); } catch {} pins.forEach(p => { p.m = 0; }); resize(); }, pause: v => { if (paused === v) return; paused = v; last = performance.now(); }, liftInfo: () => lifted?.userData, extent: id => { const p = S[id]?.polys; if (!p) return 2; const m = p.reduce((a, b) => a.area > b.area ? a : b); return Math.max((m.x1 - m.x0) * Math.cos((m.y0 + m.y1) / 2 * RAD), m.y1 - m.y0); }, still };
  view.d = still ? 3.35 : 9; onReady?.(api); requestAnimationFrame(frame); return api;
}
