// De onde o Perigeu pode tirar notícias sendo um site que fatura. Conferido em 31/12/2026, lendo as regras de cada fonte:
//   GDELT: "unlimited and unrestricted use", inclusive comercial, com crédito e link (gdeltproject.org/about.html).
//   Bluesky: postagens que os próprios jornais publicam numa rede aberta.
//   Órgãos públicos e licença aberta: os sites da lista LIVRES, abaixo.
// Google Notícias: só uso pessoal, não comercial (google.com/intl/en_us/terms_google_news.html). Desligado.
export const GOOGLE = false;
// Feeds dos jornais: cada um tem as suas regras, e várias proíbem uso comercial. Desligados. As manchetes deles continuam chegando pelo GDELT e pelo Bluesky.
export const JORNAIS = false;
/** Sites que autorizam reproduzir as notícias com crédito: Agência Brasil (veículos com fins jornalísticos), ONU News, NASA (governo dos EUA) e Global Voices (CC BY 3.0). */
export const LIVRES = new Set(['agenciabrasil.ebc.com.br', 'news.un.org', 'nasa.gov', 'globalvoices.org']);
export const doGoogle = u => /^https?:\/\/news\.google\.com\//.test(u || '');
export const podeLer = (site, jornais = JORNAIS) => jornais || LIVRES.has(site);
