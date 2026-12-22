import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify, cleanTitle, decode } from '../server/classify.mjs';
import { countriesIn, COUNTRIES } from '../server/geo.mjs';
import { parseRss } from '../server/rss.mjs';
import { Store } from '../server/store.mjs';
import { plan } from '../server/ingest.mjs';
import { GLOSSARY, termsIn } from '../public/js/glossary.js';
import { TAGS } from '../public/js/topics.js';
import { TAGS as ST } from '../server/themes.mjs';
import { of, inn, the } from '../public/js/util.js';
import { toItem } from '../public/js/core/wire.js';

test('decodifica entidades e tira o nome do site', () => {
  assert.equal(decode('S&#xE3;o &amp; &quot;x&quot;'), 'São & "x"');
  assert.equal(cleanTitle('Congresso aprova reforma tributária em segundo turno | Portal X', 'portalx.com'), 'Congresso aprova reforma tributária em segundo turno');
  assert.equal(cleanTitle('Economia da China deve penar em 2027 - 21/12/2026 - Economia', 'uol.com.br'), 'Economia da China deve penar em 2027');
  assert.equal(cleanTitle('Reino Unido - França: acordo sobre pesca sai do papel', 'x.com'), 'Reino Unido - França: acordo sobre pesca sai do papel');
});
test('separa as três editorias e descarta o resto', () => {
  assert.equal(classify('Banco Central sobe juros para conter inflação').k, 'e');
  assert.equal(classify('Senado aprova projeto de lei e envia ao presidente').k, 'p');
  assert.equal(classify('Ceasefire talks collapse as airstrikes resume').k, 'g');
  assert.equal(classify('Flamengo vence no futebol com gol no fim'), null);
  assert.equal(classify('Confira dez receitas fáceis para a ceia'), null);
});
test('reconhece países em português, inglês e espanhol', () => {
  assert.deepEqual(countriesIn('Brasil e Argentina fecham acordo com a China'), ['BR', 'AR', 'CN']);
  assert.ok(countriesIn('Ukrainian drones hit Russian refinery').includes('UA') && countriesIn('Ukrainian drones hit Russian refinery').includes('RU'));
  assert.deepEqual(countriesIn('Níger expulsa embaixador'), ['NE']); assert.deepEqual(countriesIn('Nigéria reage'), ['NG']);
  assert.deepEqual(countriesIn('Ceia de Natal com peru assado sai mais cara'), []);
});
test('lê RSS e Atom', () => {
  const r = parseRss(`<rss><item><title><![CDATA[Título & cia - G1]]></title><link>https://a.com/1</link><pubDate>Tue, 22 Dec 2026 12:00:00 GMT</pubDate><source url="https://g1.globo.com">G1</source></item></rss>`);
  assert.equal(r.length, 1); assert.equal(r[0].link, 'https://a.com/1'); assert.equal(r[0].source, 'https://g1.globo.com'); assert.ok(r[0].date > 0);
  assert.equal(parseRss('<feed><entry><title>Oi</title><link href="https://b.com/2"/><updated>2026-12-22T00:00:00Z</updated></entry></feed>')[0].link, 'https://b.com/2');
});
const mk = (i, t, l, c, e, s) => ({ i, u: 'https://' + s + '/' + i, t, s, l, d: 1797950000, k: 'g', g: ['guerra'], w: 20, c, o: -2, e });
test('junta o mesmo fato em idiomas diferentes e separa fatos distintos', () => {
  const st = new Store(null), noise = Array.from({ length: 40 }, (_, i) => mk('n' + i, `Assunto número${i} totalmente avulso${i} palavra${i}`, 'pt', ['BR'], ['pessoa fulano' + i], 's' + i));
  const list = [mk('a', 'Zelensky afirma que míssil Neptuno atingiu Kerch', 'pt', ['UA', 'RU'], ['volodymyr zelensky'], 'x.com'), mk('b', 'Zelensky claims Neptune missile hit Kerch', 'en', ['UA', 'RU'], ['volodymyr zelensky'], 'y.com'), mk('c', 'Milei anuncia plano para Mendoza', 'es', ['AR'], ['javier milei'], 'z.com'), ...noise];
  const cl = st.cluster(list), of = i => cl.find(c => c.some(a => a.i === i)); assert.equal(of('a'), of('b')); assert.notEqual(of('a'), of('c'));
});
test('manchete repetida vira contagem de portais', () => { const st = new Store(null); st.add(mk('1', 'Mesmo título em dois portais diferentes', 'pt', ['BR'], [], 'a.com')); assert.equal(st.add(mk('2', 'Mesmo título em dois portais diferentes', 'pt', ['BR'], [], 'b.com')), null); assert.equal([...st.items.values()][0].n, 2); });
test('histórico cobre 30 dias sem repetir arquivo', () => { const p = plan(Date.UTC(2026, 11, 22, 15, 0)); assert.equal(new Set(p).size, p.length); assert.ok((Math.max(...p) - Math.min(...p)) / 864e5 > 27); });
test('dados do globo estão completos', () => {
  const g = JSON.parse(readFileSync(new URL('../public/data/countries.json', import.meta.url))), sh = JSON.parse(readFileSync(new URL('../public/data/shapes.json', import.meta.url)));
  assert.ok(g.list.length >= 200); for (const c of g.list) { assert.ok(c.nota.length > 60, c.id); assert.ok(Math.abs(c.ll[1]) <= 90); } for (const b of g.blocs) for (const c of b.c) assert.ok(COUNTRIES[c], b.id + c);
  assert.ok(sh.UA && sh.RU && !sh['-99']); assert.deepEqual(Object.keys(TAGS).sort(), Object.keys(ST).sort());
});
test('artigos em português', () => { const c = id => COUNTRIES[id]; assert.equal(of(c('BR')), 'do Brasil'); assert.equal(inn(c('US')), 'nos Estados Unidos'); assert.equal(the(c('CU')), 'Cuba'); assert.equal(of(c('CU')), 'de Cuba'); });
test('glossário encontra termos nas manchetes', () => { assert.ok(GLOSSARY.length >= 40); assert.equal(termsIn('Copom mantém Selic')[0].t, 'Selic'); assert.equal(termsIn('Trump imposes tariffs')[0].t, 'Tarifas'); });

test('postagem de jornal vira notícia, e o que não é notícia fica de fora', () => {
  const src = { s: 'reuters.com', l: 'en' }, post = (title, extra = {}) => ({ text: title, createdAt: new Date().toISOString(), embed: { external: { uri: 'https://reut.rs/x', title, description: '', thumb: { ref: { $link: 'bafy' } } } }, ...extra });
  const a = toItem(post('BREAKING: Ukraine and Russia agree to ceasefire talks in Geneva'), 'did:plc:x', 'r1', src, countriesIn);
  assert.equal(a.k, 'g'); assert.deepEqual(a.c.slice(0, 2), ['UA', 'RU']); assert.ok(!a.t.startsWith('BREAKING')); assert.ok(a.m.includes('did:plc:x/bafy')); assert.equal(a.vivo, 1);
  assert.equal(toItem(post('Ten best Christmas recipes from Italy to try at home'), 'd', 'r', src, countriesIn), null);
  assert.equal(toItem(post('Ukraine and Russia agree to ceasefire talks', { reply: {} }), 'd', 'r', src, countriesIn), null);
  assert.deepEqual(toItem(post('Parliament passes budget bill after long debate on taxes'), 'd', 'r', { ...src, h: 'CA' }, countriesIn).c, ['CA']);
});
test('nomes de países em outros idiomas', () => { assert.deepEqual(countriesIn('Deutschland und Frankreich', 'de'), ['DE', 'FR']); assert.deepEqual(countriesIn('日本とロシア', 'ja'), ['JP', 'RU']); assert.deepEqual(countriesIn('Albanese visits Tokyo'), ['JP']); assert.deepEqual(countriesIn('Victoria Villarruel fala'), []); });
test('assuntos, máquina do tempo e busca', () => {
  const st = new Store(null), now = 1797950000, f = (n, c, g, d = now - 3000) => ({ i: n, u: 'https://x.com/' + n, t: 'Notícia de teste número ' + n, s: n + '.com', l: 'pt', d, k: 'g', g: [g], w: 20, c: [c], o: 0, e: [] });
  for (let k = 0; k < 20; k++) { const t = now - k * 86400; st.ingest('s' + k, 'a', t * 1000, { items: [f('a' + k, 'BR', 'guerra', t - 60), ...(k === 3 ? Array.from({ length: 9 }, (_, i) => f('c' + i, 'CU', 'militar', t - 60)) : [f('c' + (20 + k), 'CU', 'militar', t - 60)])] }); }
  const s = st.subjects(now); assert.ok(s.guerra.n >= 1 && s.guerra.a.length >= 1); const t = st.timeline(now); assert.equal(t.days.length, 20); assert.equal(t.days.find(d => d.top.some(x => x.c === 'CU'))?.d, Math.floor((now - 3 * 86400) / 86400)); assert.ok(st.search(now).length >= 2);
});
test('fontes do fio ao vivo têm endereço e idioma', () => { const f = JSON.parse(readFileSync(new URL('../public/data/fontes.json', import.meta.url))); assert.ok(Object.keys(f).length >= 60); for (const [d, x] of Object.entries(f)) { assert.match(d, /^did:/); assert.ok(x.s && x.l); } });
