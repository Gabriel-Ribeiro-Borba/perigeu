// Monta public/data/fontes.json: jornais com conta verificada (domínio próprio) e ativa no Bluesky.
// Uso: node scripts/fontes-ao-vivo.mjs   (rode de vez em quando para tirar contas paradas)
import { writeFileSync } from 'node:fs';
// país|idioma|contas   (país "-" = cobertura mundial)
const FONTES = `
-|en|reuters.com apnews.com financialtimes.com economist.com aljazeera.com bloomberg.com semafor.com foreignpolicy.com foreignaffairs.com crisisgroup.org restofworld.org icij.org politico.eu euobserver.com thediplomat.com bbcnews-world-rss.bsky.social who.int asia.nikkei.com euronews.com
-|fr|afp.com rfi.fr france24.com jeuneafrique.com
-|es|elpaisamerica.bsky.social efe.com
US|en|nytimes.com washingtonpost.com npr.org cnn.com propublica.org politico.com theatlantic.com nbcnews.com wsj.com vox.com forbes.com latimes.com axios.com businessinsider.com newsweek.com usatoday.com cnbc.com fortune.com cbsnews.com thehill.com marketwatch.com
BR|pt|oglobo.globo.com agenciabrasil.ebc.com.br poder360.bsky.social nexojornal.bsky.social iclnoticias.com.br revistaforum.com.br intercept.com.br outraspalavras.net revistapiaui.bsky.social
PT|pt|publico.pt lusa.pt
ES|es|elpais.com eldiario.es publico.es infolibre.es 20minutos.es europapress.es elperiodico.com abc.es
CO|es|elespectador.com
PE|es|elcomercio.pe
MX|es|lajornada.bsky.social
FR|fr|lemonde.fr mediapart.fr liberation.fr leparisien.fr lefigaro.fr franceinfo.fr
BE|fr|lesoir.be
BE|en|brusselstimes.com
BE|nl|demorgen.be
CH|fr|letemps.ch
CH|de|nzz.ch
DE|de|spiegel.de zeit.de taz.de correctiv.org
AT|de|derstandard.at
IT|it|ilpost.it
NL|nl|volkskrant.nl nrc.nl
DK|da|politiken.dk
NO|no|vg.no
GB|en|theguardian.com thetimes.com mirror.co.uk channel4news.bsky.social
IE|en|irishtimes.com independent.ie thejournal.ie rte.ie
CA|en|theglobeandmail.com globalnews.ca thestar.com thenarwhal.ca
CA|fr|lapresse.ca ledevoir.com
UA|en|kyivindependent.com kyivpost.com
RU|en|meduza.io themoscowtimes.com theins.press
PL|pl|wyborcza.pl onet.pl
CZ|cs|denikn.cz
HU|hu|444.hu
GR|el|kathimerini.gr
GE|en|civil.ge
KZ|en|timesca.com
TR|tr|bianet.org medyascope.tv
TR|en|turkishminute.com
IL|en|timesofisrael.com
AE|en|thenationalnews.com
IN|en|thehindu.com scroll.in
JP|en|japantimes.co.jp
JP|ja|nikkei.com asahi.com
HK|en|hongkongfp.com
MY|en|malaysiakini.com
AU|en|crikey.com.au
NZ|en|newsroom.co.nz
US|en|404media.co arstechnica.com avclub.com billboard.com bostonglobe.com chicagotribune.com deadline.com democracynow.org engadget.com ew.com fastcompany.com foodandwine.com grist.org ign.com inc.com inquirer.com insideclimatenews.org kff.org kotaku.com livescience.com miamiherald.com motherjones.com newrepublic.com nypost.com people.com polygon.com reason.com rollingstone.com seattletimes.com sfchronicle.com slate.com space.com startribune.com statnews.com techcrunch.com texastribune.org theathletic.com theintercept.com themarshallproject.org thenation.com theverge.com usnews.com vulture.com wired.com
-|en|bellingcat.com carbonbrief.org globalvoices.org mongabay.com msf.org nature.com newscientist.com occrp.org science.org unicef.org
GB|en|belfasttelegraph.co.uk opendemocracy.net prospectmagazine.co.uk theregister.com
BR|pt|aosfatos.org infoamazonia.org manualdousuario.net nucleo.jor.br oeco.org.br omelete.com.br ponte.org sul21.com.br tecnoblog.net
ES|es|ara.cat as.com cadenaser.com ctxt.es elsaltodiario.com huffingtonpost.es lamarea.com maldita.es newtral.es sport.es
FR|fr|basta.media bfmtv.com blast-info.fr huffingtonpost.fr humanite.fr la-croix.com lepoint.fr nouvelobs.com numerama.com reporterre.net sudouest.fr
DE|de|freitag.de heise.de kicker.de ndr.de netzpolitik.org
AT|de|falter.at kurier.at profil.at
CH|de|blick.ch republik.ch
BE|fr|lalibre.be
NL|nl|ad.nl decorrespondent.nl fd.nl ftm.nl rtl.nl telegraaf.nl trouw.nl
IT|it|fanpage.it internazionale.it valigiablu.it
DK|da|information.dk jyllands-posten.dk
NO|no|morgenbladet.no
FI|fi|iltalehti.fi
UA|en|united24media.com
CZ|cs|irozhlas.cz
TR|tr|birgun.net diken.com.tr evrensel.net t24.com.tr
HR|hr|telegram.hr
IL|en|972mag.com
CN|en|chinadigitaltimes.net
AU|en|thesaturdaypaper.com.au
CA|en|calgaryherald.com ottawacitizen.com thetyee.ca thewalrus.ca winnipegfreepress.com
CA|fr|journaldemontreal.com tvanouvelles.ca
IT|it|adnkronos.com pagellapolitica.it
JP|ja|gigazine.net
BR|pt|reporterbrasil.org.br alma-preta.bsky.social
ES|es|elespanol.com climatica.coop agenciasinc.es
US|en|ms.now rawstory.com huffpost.com denverpost.com sltrib.com dallasnews.com cleveland.com freep.com nymag.com detroitnews.com newyorker.com technologyreview.com quantamagazine.org mashable.com gizmodo.com pcgamer.com cnet.com justsecurity.org 19thnews.org calmatters.org lawfaremedia.org
GB|en|nation.cymru
CA|fr|noovo.info
FR|fr|lesjours.fr franceinter.fr rue89strasbourg.com lavoixdunord.fr politis.fr next.ink
BE|nl|apache.be
CH|de|woz.ch
DE|de|rbb24.de volksverpetzer.de uebermedien.de nd-aktuell.de
-|en|hrw.org unhcr.org wfp.org
AT|de|moment.at dossier.at kleinezeitung.at
NL|nl|groene.nl bnr.nl tweakers.net
SE|sv|etc.se
UA|en|english.nv.ua`;
const API = 'https://public.api.bsky.app/xrpc/', get = async u => { const r = await fetch(API + u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Error(r.status); return r.json(); }, out = {};
const fila = FONTES.trim().split('\n').flatMap(l => { const [h, i, c] = l.split('|'); return c.split(' ').map(conta => ({ conta, h: h === '-' ? undefined : h, l: i })); }), total = fila.length;
await Promise.all(Array.from({ length: 8 }, async () => { while (fila.length) { const f = fila.shift(); try { const p = await get('app.bsky.actor.getProfile?actor=' + f.conta), a = await get(`app.bsky.feed.getAuthorFeed?actor=${p.did}&limit=5`), d = Math.max(0, ...a.feed.map(x => Date.parse(x.post.record.createdAt))); if (Date.now() - d > 10 * 864e5) { console.log('parada:', f.conta); continue; } out[p.did] = { s: f.conta.replace('.bsky.social', '').replace('bbcnews-world-rss', 'bbc.com').replace('poder360', 'poder360.com.br').replace('nexojornal', 'nexojornal.com.br').replace('revistapiaui', 'piaui.folha.uol.com.br').replace('elpaisamerica', 'elpais.com').replace('lajornada', 'jornada.com.mx').replace('channel4news', 'channel4.com'), l: f.l, ...(f.h && { h: f.h }) }; } catch (e) { console.log('fora:', f.conta, e.message); } } }));
if (Object.keys(out).length < 60) throw Error('poucas contas responderam; arquivo mantido como estava');
writeFileSync(new URL('../public/data/fontes.json', import.meta.url), JSON.stringify(out)); console.log(Object.keys(out).length, 'de', total, 'contas');
