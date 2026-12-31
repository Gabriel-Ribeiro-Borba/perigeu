// Google Notícias: ligado ou desligado. As regras dele só permitem uso pessoal, sem fins comerciais (google.com/intl/pt-BR/terms_google_news.html).
// Antes do primeiro anúncio, patrocínio ou assinatura, troque true por false: o robô para de ler o Google e tira do acervo o que só existe lá.
export const GOOGLE = true;
export const doGoogle = u => /^https?:\/\/news\.google\.com\//.test(u || '');
