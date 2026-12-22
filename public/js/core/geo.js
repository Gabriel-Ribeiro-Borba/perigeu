// Descobre de quais países uma manchete fala, em dezenas de idiomas (usado no servidor e no navegador).
const q = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), SEM_ESPACO = /^(ja|zh|ko|th)$/;
// cidades, instituições e nomes que apontam para um país mesmo sem citá-lo
const PISTAS = { US:'Washington|Wall Street|Pentagon|Pentágono|White House|Casa Blanca|Maison Blanche|Trump|Rubio|Hegseth|Vance|Musk|Nvidia', GB:'London|Londres|Downing Street|Westminster', FR:'Paris|París|Macron|Le Pen|Mélenchon|Élysée', RU:'Moscow|Moscú|Moskau|Moscou|Mosca|Kremlin|Putin|Poutine', UA:'Kyiv|Kiew|Kiev|Odesa|Kharkiv|Zelensk\\p{L}*|Selenskyj', CN:'Beijing|Pékin|Pekín|Peking|Xi Jinping|Shanghai', JP:'Tokyo|Tokio', IR:'Tehran|Teheran|Teherán|Téhéran|Khamenei', IL:'Tel Aviv|Jerusalem|Netanyahu|Netanjahu|Eisenkot|Knesset|IDF', PS:'Gaza|Hamas|Rafah|Cisjordania|Cisjordanie|West Bank|Westjordanland', LB:'Beirut|Beyrouth|Hezbollah|Hizbollah|Hezbolá', YE:'Houthis?|Hutíes|Sanaa', SY:'Damascus|Damasco|Damas', IQ:'Baghdad|Bagdad', TR:'Erdo[gğ]an|Ankara|Istanbul|İstanbul', KR:'Seoul|Séoul|Seúl|Samsung', KP:'Pyongyang|Kim Jong', IN:'Modi|New Delhi|Mumbai|Delhi', PK:'Karachi|Lahore', DE:'Berlin|Merz|Bundestag|AfD', IT:'Rome|Meloni|Milano', ES:'Madrid|Feijóo|Moncloa|Catalu[nñ]\\p{L}*|Vox', PT:'Lisbon|Lisboa', AR:'Milei|Buenos Aires', VE:'Maduro|Machado', BR:'Lula|Bolsonaro|STF|São Paulo|Rio de Janeiro|Planalto|Haddad|Ibovespa', MX:'Sheinbaum', EG:'Cairo|Le Caire|El Cairo', CU:'La Habana|Guant[aá]namo', HU:'Budapest|Orb[aá]n|Magyar', PL:'Warsaw|Varsovia|Tusk', CA:'Ottawa|Toronto|Québec|Quebec|Ontario|Alberta|Montréal|Carney', AU:'Canberra|Sydney|Melbourne|Anthony Albanese', TW:'Taipei|TSMC', VA:'Vatican\\p{L}*|Papst|Pape', GL:'Nuuk', NL:'The Hague|Den Haag|ASML', KE:'Nairobi', NG:'Lagos|Tinubu', ZA:'Johannesburg|Ramaphosa', SA:'Riyadh|Riad|Bin Salman', AE:'Dubai|Abu Dhabi', RS:'Belgrade|Belgrado|Vu[cč]i[cć]', KZ:'Astana' };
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
    for (const [id, a, b] of base) see(id, text.match(a) || (b && text.match(b))); for (const [id, a] of pistas) see(id, text.match(a)); for (const [id, a] of local(lang)) see(id, text.match(a));
    return [...hit].sort((x, y) => x[1] - y[1]).map(x => x[0]).slice(0, 5);
  };
}
