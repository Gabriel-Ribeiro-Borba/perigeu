import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify, cleanTitle, decode } from '../server/classify.mjs';
import { countriesIn, COUNTRIES } from '../server/geo.mjs';
import { parseRss } from '../server/rss.mjs';
import { confere } from '../server/confere.mjs';
import { Store } from '../server/store.mjs';
import { plan } from '../server/ingest.mjs';
import { GLOSSARY, termsIn } from '../public/js/glossary.js';
import { TAGS } from '../public/js/topics.js';
import { NATIVAS, OUTRAS } from '../public/js/i18n.js';
import { TAGS as ST } from '../server/themes.mjs';
import { of, inn, the } from '../public/js/util.js';
import { toItem } from '../public/js/core/wire.js';

test('decodifica entidades e tira o nome do site', () => {
  assert.equal(decode('S&#xE3;o &amp; &quot;x&quot;'), 'São & "x"');
  assert.equal(cleanTitle('Congresso aprova reforma tributária em segundo turno | Portal X', 'portalx.com'), 'Congresso aprova reforma tributária em segundo turno');
  assert.equal(cleanTitle('Economia da China deve penar em 2027 - 21/12/2026 - Economia', 'uol.com.br'), 'Economia da China deve penar em 2027');
  assert.equal(cleanTitle('Reino Unido - França: acordo sobre pesca sai do papel', 'x.com'), 'Reino Unido - França: acordo sobre pesca sai do papel');
});
test('separa as seis editorias e descarta o que não é notícia', () => {
  for (const [k, l] of Object.entries({ s: ['Flamengo vence o Palmeiras e assume a liderança do Brasileirão'], c: ['NASA launches new telescope to study black holes', 'Vacina contra dengue reduz internações, diz estudo', 'OpenAI lança novo modelo de inteligência artificial', 'Earthquake of magnitude 7 hits Chile'], v: ['Filme brasileiro vence prêmio em Cannes', 'Taylor Swift announces world tour'] })) for (const x of l) assert.equal(classify(x)?.k, k, x);
  assert.equal(classify('Horóscopo do dia: veja a previsão para o seu signo'), null);
  assert.equal(classify('Banco Central sobe juros para conter inflação').k, 'e');
  assert.equal(classify('Senado aprova projeto de lei e envia ao presidente').k, 'p');
  assert.equal(classify('Ceasefire talks collapse as airstrikes resume').k, 'g');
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
test('glossário encontra termos nas manchetes', () => { assert.ok(GLOSSARY.length >= 40); assert.equal(termsIn('Copom mantém Selic')[0].id, 'selic'); assert.equal(termsIn('Trump imposes tariffs')[0].id, 'tarifas'); });

test('postagem de jornal vira notícia, e o que não é notícia fica de fora', () => {
  const src = { s: 'reuters.com', l: 'en' }, post = (title, extra = {}) => ({ text: title, createdAt: new Date().toISOString(), embed: { external: { uri: 'https://reut.rs/x', title, description: '', thumb: { ref: { $link: 'bafy' } } } }, ...extra });
  const a = toItem(post('BREAKING: Ukraine and Russia agree to ceasefire talks in Geneva'), 'did:plc:x', 'r1', src, countriesIn);
  assert.equal(a.k, 'g'); assert.deepEqual(a.c.slice(0, 2), ['UA', 'RU']); assert.ok(!a.t.startsWith('BREAKING')); assert.equal(a.m, undefined); // foto de jornal não entra assert.equal(a.vivo, 1);
  assert.equal(toItem(post('Ten best Christmas recipes from Italy to try at home'), 'd', 'r', src, countriesIn), null);
  assert.equal(toItem(post('Ukraine and Russia agree to ceasefire talks', { reply: {} }), 'd', 'r', src, countriesIn), null);
  assert.deepEqual(toItem(post('Parliament passes budget bill after long debate on taxes'), 'd', 'r', { ...src, h: 'CA' }, countriesIn).c, ['CA']);
});
test('nomes de países em outros idiomas', () => { assert.deepEqual(countriesIn('Deutschland und Frankreich', 'de'), ['DE', 'FR']); assert.deepEqual(countriesIn('日本とロシア', 'ja'), ['JP', 'RU']); assert.deepEqual(countriesIn('Albanese visits Tokyo'), ['JP']); assert.deepEqual(countriesIn('Victoria Villarruel fala'), []); });
test('assuntos, máquina do tempo e busca', () => {
  const st = new Store(null), now = 1797950000, f = (n, c, g, d = now - 3000) => ({ i: n, u: 'https://x.com/' + n, t: 'Notícia de teste número ' + n, s: n + '.com', l: 'pt', d, k: 'g', g: [g], w: 20, c: [c], o: 0, e: [] });
  for (let k = 0; k < 20; k++) { const t = now - k * 86400; st.ingest('s' + k, 'a', t * 1000, { items: [f('a' + k, 'BR', 'guerra', t - 60), ...(k === 3 ? Array.from({ length: 9 }, (_, i) => f('c' + i, 'CU', 'militar', t - 60)) : [f('c' + (20 + k), 'CU', 'militar', t - 60)])] }); }
  const s = st.subjects(now); assert.ok(s.guerra.n >= 1 && s.guerra.a.length >= 1); const t = st.timeline(now); assert.equal(t.days.length, 20); assert.equal(t.days.find(d => d.top.some(x => x.c === 'CU'))?.d, Math.floor((now - 3 * 86400) / 86400)); assert.equal(Object.values(st.arquivo(now)).flat().length, st.items.size);
});
test('fontes do fio ao vivo têm endereço e idioma', () => { const f = JSON.parse(readFileSync(new URL('../public/data/fontes.json', import.meta.url))); assert.ok(Object.keys(f).length >= 60); for (const [d, x] of Object.entries(f)) { assert.match(d, /^did:/); assert.ok(x.s && x.l); } });

test('idiomas: mesmas chaves, mesmos marcadores e textos completos', () => {
  const le = l => Object.fromEntries(readFileSync(new URL(`../public/i18n/${l}.txt`, import.meta.url), 'utf8').split('\n').filter(x => x.includes('=')).map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)])), pt = le('pt'), marca = s => (s.match(/\{\w\}/g) || []).sort().join();
  assert.deepEqual(OUTRAS.filter(l => NATIVAS[l]), []);
  for (const l of Object.keys(NATIVAS)) { const o = le(l); for (const k in o) { assert.ok(k in pt, `${l}: ${k} não existe em português`); assert.ok(o[k].trim(), `${l}: ${k} vazio`); assert.equal(marca(o[k]), marca(pt[k]), `${l}: ${k}`); } for (const k in pt) if (!/^(g|ia)\.(?!nota)|^b\..+\.[fd]$|^tag\..+\.[oq]$|^nat\.(como|dica)\.|^jogo\.palavras$|^d\.entender|^lerem|^bo\./.test(k) || l === 'en' || l === 'es') assert.ok(k in o, `${l}: falta ${k}`); assert.equal(o.rumo.split('|').length, 8); }
  for (const k in TAGS) for (const f of ['', '.o', '.q']) assert.ok(pt[`tag.${k}${f}`]); for (const g of GLOSSARY) assert.ok(pt[`g.${g.id}`] && pt[`g.${g.id}.d`]);
});
test('nomes do dia vêm de pessoas, não de lugares', () => { const s = new Store(null); for (let i = 0; i < 8; i++) s.add({ ...mk('n' + i, `Sánchez anuncia medida número ${i} para o país`, 'es', ['ES'], ['Pedro Sanchez', 'New Delhi'], `s${i}.com`), d: Date.now() / 1000 - 60 }); assert.deepEqual(s.names(Date.now() / 1000)[0].slice(0, 1), ['Pedro Sánchez']); });
test('resumo com idioma misturado ou número inventado é descartado', () => { const m = ['Mercosul fecha acordo com 4 países da Europa']; assert.equal(confere('O Mercosul fechou acordo com 4 países da Europa.', m, 'pt'), ''); assert.match(confere('Las bolsas caem no Mercosul.', m, 'pt'), /idioma/); assert.match(confere('O Mercosul fechou acordo com 9 países.', m, 'pt'), /número/); });
test('congresso da UE é troca de sigla', () => { assert.match(confere('O Congresso da UE aprovou a lei.', ['EU Congress'], 'pt'), /idioma/); assert.equal(confere('O Congresso dos EUA aprovou a lei.', ['US Congress EUA'], 'pt'), ''); });
test('notícia entre dois membros não vira notícia da aliança', () => { const s = new Store(null), n = Date.now() / 1000; s.add({ ...mk('z1', 'Brasil e Portugal ampliam voos diretos entre as capitais', 'pt', ['BR', 'PT'], [], 'a.com'), d: n - 60 }); s.add({ ...mk('z2', 'CPLP discute circulação de pessoas em reunião', 'pt', ['PT', 'BR'], [], 'b.com'), d: n - 60 }); const a = s.aliancas([{ id: 'cplp', re: '\\bcplp\\b', c: ['BR', 'PT'] }], n); assert.deepEqual(a.cplp.a.map(x => x.i), ['z2']); });
test('a lista de módulos do index.html está em dia (rode node scripts/preload.mjs)', async () => { const { linhas } = await import('../scripts/preload.mjs'); assert.ok(readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').includes(`<!--modulos-->${linhas()}<!--/modulos-->`)); });
test('país com nome parecido não rouba a notícia do vizinho', () => { for (const [t, c] of [['Ebola in Democratic Republic of the Congo', 'CD'], ['RDC: les rebelles avancent', 'CD'], ['Congo-Brazzaville vota', 'CG'], ['South Sudan talks stall', 'SS'], ['Papua New Guinea quake', 'PG'], ['Golpe na Guiné-Bissau', 'GW'], ['Guinea junta sets date', 'GN']]) assert.deepEqual(countriesIn(t), [c], t); });
test('checagem: veredito lido na manchete da agência', async () => { const { veredito, lingua } = await import('../server/checa.mjs'); for (const [t, v] of [['É falso que Janja comprou casa de luxo', 'f'], ['Lula não disse que vai acabar com o Pix', 'f'], ['No, this photo does not show a real shark', 'f'], ['Vídeo é enganoso ao tirar fala de contexto', 'e'], ['É verdade que o voto é obrigatório no Brasil', 'v'], ['Todas as declarações do debate, checadas', '']]) assert.equal(veredito(t), v, t); assert.equal(lingua('Videos de ejercicios militares en el país y las fotos de la guerra', 'pt'), 'es'); });
test('surtos da OMS: doença e país', async () => { const { surtos } = await import('../server/ceu.mjs'), [x] = surtos({ value: [{ Title: 'Ebola disease caused by Bundibugyo virus- Democratic Republic of the Congo', PublicationDate: '2026-12-18T10:00:00Z', ItemDefaultUrl: '/2026-DON636' }] }); assert.equal(x.z, 'ebola'); assert.deepEqual(x.c, ['CD']); });
test('trends: páginas de serviço e temas adultos ficam fora', async () => { const src = readFileSync(new URL('../server/hoje.mjs', import.meta.url), 'utf8'), r = new RegExp(...src.match(/FORA = \/(.*)\/i;/).slice(1, 2), 'i'); for (const t of ['Wikipédia:Página_principal', 'Especial:Pesquisar', 'Pornografia', '2026']) assert.ok(r.test(t), t); for (const t of ['Katy_Perry', 'Avengers:_Doomsday'.replace(':', '')]) assert.ok(!r.test(t), t); });
test('afina as séries longas sem perder a ponta nem os últimos meses', async () => {
  const { afina } = await import('../server/mercado.mjs'), v = Array.from({ length: 1000 }, (_, i) => [20000 + i, i]), r = afina(v);
  assert.deepEqual(r.at(-1), v.at(-1)); assert.ok(r.filter(p => p[0] >= 20809).length === 191 && r.length < 320); assert.ok(r.every((p, i) => !i || p[0] > r[i - 1][0]));
});
test('compartilhar: postagem cabe no X e o link acha a notícia', async () => {
  const { acha, postX, tamX } = await import('../public/js/core/partilha.js'), m = 'Uma manchete comprida o bastante para que três delas não caibam juntas em uma só postagem', s = postX('a Geórgia', '4,5', [m, m, m]);
  assert.ok(tamX(s) <= 280 && s.startsWith('A Geórgia está') && s.includes('1) ') && !s.includes('3) ')); assert.ok(!postX('Cuba', '3', []).includes('puxa')); assert.equal(tamX('aé日'), 4);
  const g = { i: 'x', a: [{ i: 'x' }, { i: 'y' }] }, d = { stories: [], items: [{ i: 'z' }] }; assert.equal(acha(d, 'y', [g]), g); assert.equal(acha(d, 'z', [g]).i, 'z'); assert.equal(acha(d, 'sumiu', [g]), null);
});
test('direitos: sem foto, sem quem pediu para sair, sem trecho longo e sem cópia nos resumos', async () => {
  const { saiu } = await import('../public/js/core/fora.js'), { limpo } = await import('../server/store.mjs'), { repete } = await import('../server/confere.mjs');
  const r = parseRss('<rss><item><title>Oi</title><link>https://a.com/1</link><media:content url="https://a.com/f.jpg"/></item></rss>')[0]; assert.ok(!JSON.stringify(r).includes('f.jpg'));
  assert.ok(saiu('jornal.com', ['jornal.com']) && saiu('blog.jornal.com', ['jornal.com']) && saiu('jornal.com/brasil', ['jornal.com']) && !saiu('outrojornal.com', ['jornal.com']));
  const g = u => 'https://news.google.com/rss/articles/' + u, a = () => ({ ...mk('1', 'Título qualquer', 'pt', ['BR'], [], 'a.com'), m: 'https://a.com/f.jpg', n: 2, x: [{ s: 'b.com', u: 'https://b.com/1', l: 'pt' }] });
  assert.equal(limpo(a()).m, undefined); assert.equal(limpo(a(), ['a.com']).s, 'b.com'); assert.equal(limpo(a(), ['a.com', 'b.com']), null); assert.equal(limpo({ ...a(), u: g(1) }, [], false).u, 'https://b.com/1'); assert.equal(limpo({ ...a(), u: g(1), x: undefined }, [], false), null); assert.ok(limpo({ ...a(), u: g(1) }, [], true, true).u.includes('google'));
  const post = { text: 'Ukraine and Russia agree to ceasefire talks in Geneva after weeks of pressure from the United States and the European Union while fighting continues along the front line near Kharkiv', createdAt: new Date().toISOString() }; assert.ok(toItem(post, 'd', 'r', { s: 'x.com', l: 'en' }, countriesIn).t.length <= 140);
  const h = ['Governo anuncia novo pacote de obras para reduzir o preço da energia no país ainda este ano']; assert.ok(repete(h[0], h) > 10); assert.match(confere(h[0] + '.', h, 'pt'), /cópia/); assert.equal(confere('Um pacote de obras foi anunciado pelo governo. A meta é baratear a energia.', h, 'pt'), '');
});
test('licenças: sem Google, sem feed de jornal e só com checagens de agência conhecida', async () => {
  const { podeLer, GOOGLE, JORNAIS } = await import('../server/licencas.mjs'), { limpo } = await import('../server/store.mjs'), { ficha, nota } = await import('../server/checa.mjs'); assert.ok(!GOOGLE && !JORNAIS); assert.ok(podeLer('news.un.org') && !podeLer('nytimes.com'));
  const a = { ...mk('1', 'Título qualquer', 'en', ['US'], [], 'nytimes.com'), o: 0 }; assert.equal(limpo({ ...a }), null); assert.ok(limpo({ ...a, o: -1.2 })); assert.ok(limpo({ ...a, vivo: 1 })); assert.ok(limpo({ ...a, s: 'news.un.org' }));
  const x = (t, r, u = 'https://www.boatos.org/x') => ficha({ url: u, claimReviewed: t, datePublished: new Date().toISOString(), reviewRating: { alternateName: r } }), t = 'Você não precisa mais pagar o imposto para a cidade';
  assert.deepEqual([x(t, 'Falso').v, x(t, 'Falso').l, x(t, 'Falso').s], ['f', 'pt', 'Boatos.org']); assert.equal(x(t, 'Falso', 'https://qualquer.com/x'), null); assert.equal(x(t, 'explainer'), null); assert.deepEqual(['Mostly True', 'Mostly False', 'True', 'Misleading', 'غير صحيح', 'صحيح', '5'].map(nota), ['', 'e', 'v', 'e', 'f', 'v', '']);
});
test('tempo: previsão do MET Norway vira horas e dias no horário do lugar', async () => {
  const { arruma, codigo } = await import('../public/js/met.js'), z = Date.parse('2026-12-31T19:20:00Z'), i = t => ({ details: { air_temperature: t, relative_humidity: 50, wind_speed: 10, air_pressure_at_sea_level: 1010, cloud_area_fraction: 10, wind_from_direction: 90, dew_point_temperature: 10 } });
  const ts = [...Array.from({ length: 60 }, (_, k) => ({ time: new Date(Date.parse('2026-12-31T19:00Z') + k * 36e5).toISOString(), data: { instant: i(20 + k % 24 / 4), next_1_hours: { summary: { symbol_code: 'rain' }, details: { precipitation_amount: .5 } } } })), ...Array.from({ length: 20 }, (_, k) => ({ time: new Date(Date.parse('2027-01-03T07:00Z') + k * 216e5).toISOString(), data: { instant: i(15), next_6_hours: { summary: { symbol_code: 'clearsky_day' }, details: { precipitation_amount: 0, air_temperature_max: 30, air_temperature_min: 12 } } } }))];
  const f = arruma({ properties: { timeseries: ts } }, [-46.6, -23.5], 'America/Sao_Paulo', z);
  assert.equal(f.utc_offset_seconds, -10800); assert.equal(f.daily.time[0], '2026-12-31'); assert.equal(f.daily.time[1], '2027-01-01'); assert.equal(f.daily.precipitation_sum[1], 12); assert.equal(f.chuva24.toFixed(1), '12.5'); assert.equal(f.current.wind_speed_10m, 36); assert.equal(f.current.is_day, 1); assert.equal(f.daily.temperature_2m_max.at(-1), 30); assert.match(f.sol.nasce, /T05:/);
  assert.deepEqual(['clearsky_day', 'lightrainshowersandthunder_day', 'heavysnow', 'lightrain', 'cloudy'].map(codigo), [0, 95, 73, 51, 3]);
});
test('mercados: nenhuma fonte que proíbe uso comercial', () => { for (const f of ['server/mercado.mjs', 'server/index.mjs', 'public/js/bolsa.js', 'public/js/mercados.js', 'public/js/clima.js', 'public/js/met.js', 'public/js/pais.js', 'public/js/planeta.js']) assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /open-meteo\.com|stlouisfed\.org|binance\.vision/, f); });
test('mercados: lê CSV com aspas', async () => { const { leCsv } = await import('../server/mercado.mjs'); assert.deepEqual(leCsv('Date,"10 Yr"\n12/30/2026,5.06\n'), [{ Date: '12/30/2026', '10 Yr': '5.06' }]); });
test('agenda: tipo do evento e eleição sem dia certo', async () => {
  const { tipo, monta } = await import('../server/agenda.mjs'); assert.equal(typeof monta, 'function'); assert.equal(typeof tipo('2027 Nigerian general election', 40, 'NG'), 'string');
});
test('dados: correlação por posição e indicadores completos', async () => {
  const { spearman } = await import('../public/js/dados.js'), { IND } = await import('../public/js/indicadores.js'), { v } = JSON.parse(readFileSync(new URL('../public/data/indicadores.json', import.meta.url), 'utf8'));
  assert.equal(spearman([[1, 10], [2, 20], [3, 900]]), 1); assert.equal(spearman([[1, 3], [2, 2], [3, 1]]), -1);
  for (const k of Object.keys(IND)) assert.ok(Object.keys(v[k] || {}).length > 60, k);
});
test('tabela: separador combina com a vírgula decimal e aspas ficam protegidas', async () => {
  const { csv } = await import('../public/js/tabela.js'), s = csv([['País', 'Valor'], ['A "b"; c', 1.5]], ','); assert.ok(s.includes('"A ""b""; c";1,5'), s);
});
