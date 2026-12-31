// Descobre de quais países uma manchete fala, em dezenas de idiomas (usado no servidor e no navegador).
const q = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), SEM_ESPACO = /^(ja|zh|ko|th)$/;
// cidades, instituições e nomes que apontam para um país mesmo sem citá-lo
const PISTAS = { US:'Washington|Wall Street|Pentagon|Pentágono|White House|Casa Blanca|Maison Blanche|Trump|Rubio|Hegseth|Vance|Musk|Nvidia', GB:'London|Londres|Downing Street|Westminster', FR:'Paris|París|Macron|Le Pen|Mélenchon|Élysée', RU:'Moscow|Moscú|Moskau|Moscou|Mosca|Kremlin|Putin|Poutine', UA:'Kyiv|Kiew|Kiev|Odesa|Kharkiv|Zelensk\\p{L}*|Selenskyj', CN:'Beijing|Pékin|Pekín|Peking|Xi Jinping|Shanghai', JP:'Tokyo|Tokio', IR:'Tehran|Teheran|Teherán|Téhéran|Khamenei', IL:'Tel Aviv|Jerusalem|Netanyahu|Netanjahu|Eisenkot|Knesset|IDF', PS:'Gaza|Hamas|Rafah|Cisjordania|Cisjordanie|West Bank|Westjordanland', LB:'Beirut|Beyrouth|Hezbollah|Hizbollah|Hezbolá', YE:'Houthis?|Hutíes|Sanaa', SY:'Damascus|Damasco|Damas', IQ:'Baghdad|Bagdad', TR:'Erdo[gğ]an|Ankara|Istanbul|İstanbul', KR:'Seoul|Séoul|Seúl|Samsung', KP:'Pyongyang|Kim Jong', IN:'Modi|New Delhi|Mumbai|Delhi', PK:'Karachi|Lahore', DE:'Berlin|Merz|Bundestag|AfD', IT:'Rome|Meloni|Milano', ES:'Madrid|Feijóo|Moncloa|Catalu[nñ]\\p{L}*|Vox', PT:'Lisbon|Lisboa', AR:'Milei|Buenos Aires', VE:'Maduro|Machado', BR:'Lula|Bolsonaro|STF|São Paulo|Rio de Janeiro|Planalto|Haddad|Ibovespa', MX:'Sheinbaum', EG:'Cairo|Le Caire|El Cairo', CU:'La Habana|Guant[aá]namo', HU:'Budapest|Orb[aá]n|Magyar', PL:'Warsaw|Varsovia|Tusk', CA:'Ottawa|Toronto|Québec|Quebec|Ontario|Alberta|Montréal|Carney', AU:'Canberra|Sydney|Melbourne|Anthony Albanese', TW:'Taipei|TSMC', VA:'Vatican\\p{L}*|Papst|Pape', GL:'Nuuk', NL:'The Hague|Den Haag|ASML', KE:'Nairobi', NG:'Lagos|Tinubu', ZA:'Johannesburg|Ramaphosa', SA:'Riyadh|Riad|Bin Salman', AE:'Dubai|Abu Dhabi', RS:'Belgrade|Belgrado|Vu[cč]i[cć]', KZ:'Astana' };
// nomes que contêm o nome de outro país: são lidos primeiro e somem da frase, para "Sudão do Sul" não contar também como Sudão
const COMPOSTOS = [
  ['CD', /(?<!\p{L})(?:(?:Democratic Republic of (?:the )?Congo|D\.? ?R\.? ?Congo|Congo[- ]Kinshasa|Rep[úu]blica Democr[áa]tica (?:do|del) Congo|R\.?D\.? ?(?:do |del )?Congo|R[ée]publique d[ée]mocratique du Congo|Demokratische Republik Kongo|DR Kongo|Repubblica Democratica del Congo|Демократическ\p{L}+ Республик\p{L}+ Конго|ДР ?Конго)(?!\p{L})|جمهورية الكونغو الديمقراطية|刚果民主共和国|刚果（金）|コンゴ民主共和国)/iu],
  ['CD', /(?<!\p{L})(?:DRC|RDC|Kinshasa|Kinsh[aá]sa|Tshisekedi|M23|Goma|Bukavu|(?:North|South|Nord|Sud)[- ]Kivu|Kivu (?:do )?(?:Norte|Sul|Sur)|Ituri)(?!\p{L})/u],
  ['CG', /(?<!\p{L})(?:Congo[- (]*Brazzaville\)?|Brazzaville|Republic of (?:the )?Congo|Rep[úu]blica (?:do|del) Congo|R[ée]publique du Congo|Sassou[- ]Nguesso)(?!\p{L})/iu],
  ['CD', /(?<!\p{L})(?:Congo|Kongo|Конго|Congolese|Congol[eê]s\p{L}*|Congole[ñn]\p{L}*|Congolais\p{L}*)(?!\p{L})/iu], // sozinho, "Congo" no noticiário é quase sempre o de Kinshasa
  ['US', /(?<!\p{L})(?:Georgia(?:'s|’s)? (?:Tech|State|Southern|Power|Bulldogs|Senate|governor|gubernatorial|Republicans?|Democrats?|GOP|lawmakers|legislature|Supreme Court|sheriff|highway|State Patrol|Bureau of Investigation)|(?:north|south|middle|central|coastal|northeast|northwest|southeast|southwest) Georgia|(?:Atlanta|Savannah|Augusta|Macon|Athens|Valdosta|Marietta), (?:Georgia|Ga\.?))(?!\p{L})/iu], // o estado americano, não o país do Cáucaso
  ['SS', /(?<!\p{L})(?:South Sudan\p{L}*|Sud[ãa]o do Sul|Sud[áa]n del Sur|Soudan du Sud|S[üu]dsudan|Sud Sudan|Южн\p{L}+ Судан\p{L}*)(?!\p{L})/iu],
  ['GW', /(?<!\p{L})(?:Guin[eé]a?[- ]Biss[aá]u|Guin[ée]e[- ]Bissau|Bissau)(?!\p{L})/iu], ['GQ', /(?<!\p{L})(?:Equatorial Guinea|Guin[ée] Equatorial|Guinea Ecuatorial|Guin[ée]e [ée]quatoriale|[ÄA]quatorialguinea|Guinea Equatoriale)(?!\p{L})/iu],
  ['PG', /(?<!\p{L})(?:Papua New Guinea|Papua[- ]Nova Guin[ée]|Pap[úu]a Nueva Guinea|Papouasie[- ]Nouvelle[- ]Guin[ée]e|Papua[- ]Neuguinea|Papua Nuova Guinea)(?!\p{L})/iu], ['DO', /(?<!\p{L})(?:Dominican Republic|Rep[úu]blica Dominicana)(?!\p{L})/iu]].map(([i, r]) => [i, new RegExp(r.source, r.flags + 'g')]);
export function makeGeo(list) {
  const L = list.filter(c => c.id !== 'AQ');
  const base = L.map(c => {
    const names = [...new Set([c.n, c.en, c.es])].filter(Boolean).map(q).join('|');
    const dem = (c.dem || '').split(',').filter(Boolean).map(d => d.startsWith('\\b') || d.length < 5 ? `${d}(?!\\p{L})` : d).join('|');
    const cap = c.cap && c.cap.length > 3 && !/[(,]|^(Victoria|Georgetown|Kingston|Stanley|Santiago|San José|Hamilton)$/.test(c.cap) && c.cap !== c.n ? `|${q(c.cap)}` : '';
    return [c.id, new RegExp(`(?<!\\p{L})(?:${names}${cap})(?!\\p{L})`, 'u'), dem ? new RegExp(`(?<!\\p{L})(?:${dem.replace(/\\b/g, '')})`, 'iu') : null];
  });
  const pistas = Object.entries(PISTAS).map(([id, x]) => [id, new RegExp(`(?<!\\p{L})(?:${x})(?!\\p{L})`, 'u')]);
  const extra = new Map();
  const local = lang => {
    if (extra.has(lang)) return extra.get(lang); let r = [];
    if (lang && !/^(pt|en|es)$/.test(lang)) try { const dn = new Intl.DisplayNames([lang], { type: 'region' }); r = L.map(c => { const n = dn.of(c.id); if (!n || n === c.id || n.length < 2) return null; return [c.id, new RegExp(SEM_ESPACO.test(lang) ? q(n) : `(?<!\\p{L})${q(n)}`, 'u')]; }).filter(Boolean); } catch {}
    extra.set(lang, r); return r;
  };
  return (text, lang) => {
    const hit = new Map(), see = (id, m) => { if (m && !(hit.get(id) <= m.index)) hit.set(id, m.index); };
    for (const [id, r] of COMPOSTOS) text = text.replace(r, (m, ...a) => { see(id, { index: a.findLast(x => typeof x === 'number') }); return '·'.repeat(m.length); });
    for (const [id, a, b] of base) see(id, text.match(a) || (b && text.match(b))); for (const [id, a] of pistas) see(id, text.match(a)); for (const [id, a] of local(lang)) see(id, text.match(a));
    return [...hit].sort((x, y) => x[1] - y[1]).map(x => x[0]).slice(0, 5);
  };
}
