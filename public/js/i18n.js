// Idiomas da interface. Cada um é um arquivo de texto em i18n/ com linhas "chave=texto".
export const NATIVAS = { pt: 'Português', en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', ru: 'Русский', ar: 'العربية', hi: 'हिन्दी', zh: '中文', ja: '日本語' };
// Demais idiomas atendidos pelo Google Tradutor (a página inteira abre traduzida por ele).
export const OUTRAS = 'ko tr id af ak am as ay az be bg bho bm bn bs ca ceb ckb co cs cy da doi dv ee el en eo et eu fa fi fil fy ga gd gl gn gom gu ha haw he hmn hr ht hu hy ig ilo is jv ka kk km kn kri ku ky la lb lg ln lo lt lus lv mai mg mi mk ml mn mr ms mt my ne nl no nso ny om or pa pl ps qu ro rw sa sd si sk sl sm sn so sq sr st su sv sw ta te tg th ti tk tl ts tt ug uk ur uz vi xh yi yo yue zu ab ace ach aa alz av awa ba bal ban bbc bci bem ber bew bik bts btx bua ce cgg ch chk chm cnh crh crs cv din dov dyu dz fa-AF ff fj fo fon fur gaa gv hil hrx iba jam kac kek kg kha ktu kv li lij lmo ltg luo mad mak mam mfe mh min mwr ndc-ZW new nhe nr nus oc os pag pam pap rn rom sah sat scn se sg shn ss sus szl tcy tet tiv tn to tpi trp tum ty tyv udm ve vec war wo yua zap'.split(' ').filter((x, i, a) => !NATIVAS[x] && a.indexOf(x) === i);
export const I = { l: 'pt', dir: 'ltr', google: typeof location !== 'undefined' && location.hostname.endsWith('.translate.goog') }; let D = {}, B = {};
const le = async l => { const r = await fetch(`i18n/${l}.txt`); if (!r.ok) throw Error(l); const o = {}; for (const x of (await r.text()).split('\n')) { const i = x.indexOf('='); if (i > 0) o[x.slice(0, i)] = x.slice(i + 1); } return o; };
export function escolhe(guardado) { if (NATIVAS[guardado]) return guardado; for (const l of navigator.languages || [navigator.language || 'pt']) { const k = l.slice(0, 2).toLowerCase(); if (NATIVAS[k]) return k; } return 'en'; }
export async function carrega(l) { try { [D, B] = await Promise.all([le(l), l === 'pt' || l === 'en' ? {} : le('en').catch(() => ({}))]); I.l = l; } catch { D = await le('pt'); I.l = 'pt'; } I.dir = I.l === 'ar' ? 'rtl' : 'ltr'; I.loc = I.l === 'pt' ? 'pt-BR' : I.l === 'zh' ? 'zh-CN' : I.l; document.documentElement.lang = I.loc; document.documentElement.dir = I.dir; }
export const t = (k, v) => { let s = D[k] ?? B[k] ?? k; if (v) for (const x in v) s = s.replaceAll(`{${x}}`, v[x]); return s; };
export const tem = k => k in D || k in B;
/** O texto existe neste idioma, e não só no inglês de reserva. */
export const propria = k => k in D;
// Pelo Google Tradutor, bloco com aria-label não recebe: ele deixa de traduzir o que está dentro.
/** Preenche os textos fixos do HTML marcados com data-t (texto) e data-ta (atributo:chave). */
export function aplica(r = document) { r.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t)); r.querySelectorAll(I.google ? 'input[data-ta]' : '[data-ta]').forEach(e => e.dataset.ta.split(',').forEach(p => { const [a, k] = p.split(':'); e.setAttribute(a, t(k)); })); }
