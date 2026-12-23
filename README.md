# Perigeu

Um atlas vivo de notícias. Você gira o planeta, clica em um país e lê o que está acontecendo lá em geopolítica, política e economia, com explicações simples, conexões entre países e link para o jornal original.

## O que tem

- **Globo**: cada agulha é um lugar citado nas últimas 24 horas; a coluna ao vivo mostra as notícias na hora em que saem.
- **Primeira página**: o dia organizado como um jornal, com resumo falado, mercados, checagem de fatos, nomes do dia, "como cada país conta a mesma história" e efemérides.
- **País**: panorama, assuntos, ritmo de 30 dias, conexões, dados, hora e tempo na capital, resumo da Wikipédia.
- **Cobertura completa**: linha do tempo de uma história com todos os veículos.
- **Assistir, Planeta** (terremotos e eventos naturais)**, Conexões, Alianças, 30 dias, Comparar, Jogos, Minha página, Entenda.**
- **11 idiomas** com tradução própria (`public/i18n`) e os demais pelo Google Tradutor.
- **Acessibilidade**: uso sem o globo 3D, contraste alto, tamanho e tipo de letra, cores para daltonismo, menos movimento, teclado e leitor de tela.
- **Aplicativo instalável**, com leitura da última edição sem internet.

**Site no ar:** https://gabriel-ribeiro-borba.github.io/perigeu/

## Como o site se atualiza

**Na hora:** o navegador de cada visitante ouve o canal público do Bluesky (Jetstream) só com 129 jornais verificados, como Reuters, AP, New York Times, O Globo, El País e Le Monde. A notícia aparece no segundo em que o jornal posta. A lista está em `scripts/fontes-ao-vivo.mjs`; o filtro, em `public/js/core/wire.js`. Se um dos quatro servidores do canal ficar mudo, a página passa sozinha para o seguinte.

**A cada 15 minutos, mais ou menos:** o robô em `.github/workflows/publicar.yml` busca notícias, monta os arquivos e publica no GitHub Pages. Ao terminar, ele espera 13 minutos e chama a si mesmo de novo, porque o agendamento do GitHub não vinha disparando. Quem está com o site aberto recebe a edição nova sem recarregar.

Toda mudança enviada para a branch `main` também é publicada, depois de passar nos testes.

- **Ver as rodadas:** aba Actions do repositório.
- **Ligar o site pela primeira vez:** Settings > Pages > Source: GitHub Actions.
- **Desligar o robô:** aba Actions > Publicar > botão "..." > Disable workflow.
- **Religar, ou se parar sozinho:** Enable workflow (se aparecer) e depois Run workflow. Qualquer mudança enviada para a `main` também religa.

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
```

```bash
npm start
```

Abra http://localhost:3000. O servidor já começa com o acervo salvo em `data/` e passa a buscar notícias novas sozinho.

## Versão com servidor próprio (opcional)

O site no GitHub Pages não precisa disto. O servidor serve para atualizar em segundos, buscar no Google Notícias na hora do clique e ligar as explicações por IA. Qualquer hospedagem que rode Node ou Docker serve (Render, Railway, Fly.io, uma VPS). Reserve pelo menos 1 GB de memória. Há um `Dockerfile` pronto.

| Variável | Para que serve |
|---|---|
| `PORT` | Porta do servidor (padrão 3000) |
| `ANTHROPIC_API_KEY` | Liga as explicações, a busca ao vivo e a tradução com o Claude (opcional, tem custo por uso) |
| `PERIGEU_IA_LIMITE_DIA` | Máximo de pedidos de IA por dia (padrão 150) |
| `PERIGEU_MODELO` | Modelo do Claude (padrão `claude-opus-5-6`; exige retenção de dados de 30 dias na conta) |
| `PERIGEU_DADOS` | Onde guardar o acervo; aponte para um disco persistente |

## De onde vêm as notícias

| Fonte | Frequência | O que traz |
|---|---|---|
| [GDELT](https://www.gdeltproject.org) | a cada 15 min | Portais do mundo todo, em dezenas de idiomas, com lugar, tema e tom |
| Bluesky (Jetstream) | na hora | Postagens de jornais com conta verificada, com foto e link |
| Feeds de jornais (`server/rss.mjs`) | a cada rodada; com servidor, a cada 2 min | G1, BBC, Folha, Agência Brasil, RFI, DW, ONU News, Al Jazeera, Guardian, El País e outros |
| Google Notícias | 45 países por rodada; com servidor, quando alguém abre um país | Manchetes em português |

O site guarda manchete, link, fonte e horário, nunca o texto da reportagem. Antes de um uso comercial, leia os termos de cada fonte: o RSS do Google Notícias, por exemplo, é oferecido para uso pessoal.

`/api/saude` mostra quais fontes estão respondendo.

## Buscado direto pelo navegador de quem visita

Bluesky (fio ao vivo), USGS (terremotos), NASA EONET (eventos naturais), Open-Meteo (tempo na capital), Wikipédia (resumo do país e efemérides) e Binance (ouro e bitcoin). Se um deles falhar, só aquele bloco some. As checagens de fatos vêm do Google Notícias a cada rodada (`pullChecagem`, em `server/rss.mjs`).

## Como funciona

- `server/gdelt.mjs` baixa e lê os arquivos; `classify.mjs` e `themes.mjs` decidem a editoria e descartam esporte, crime local e celebridades.
- `server/store.mjs` junta manchetes repetidas, agrupa o mesmo fato em vários idiomas, mede conexões e compara o volume de hoje com a média de 30 dias.
- `server/index.mjs` serve o site e avisa os navegadores abertos quando chega notícia nova.
- `public/js/globe.js` desenha o planeta: dia e noite, Lua e estrelas nas posições reais do momento.
- `public/i18n/` tem todos os textos da tela, um arquivo por idioma; `content/` tem o perfil dos países, os blocos, os destaques do dia e as traduções da edição salva.

## Comandos

```bash
npm test
```

```bash
npm run coletar
```

`coletar` refaz o acervo de 30 dias. `npm run edicao` congela o estado atual em `public/data` para a versão sem servidor.

## Créditos

Fronteiras: Natural Earth, com a Crimeia como parte da Ucrânia, conforme as resoluções da ONU. Texturas do planeta: Solar System Scope (CC BY 4.0), via exemplos do three.js, e NASA. Estrelas: d3-celestial. Indicadores: Banco Mundial (CC BY 4.0). Câmbio: fawazahmed0/currency-api. Bandeiras: flag-icons (MIT). Letras: Besley, Literata e Libre Franklin (OFL). Capitais: Natural Earth. Textos de países: Wikipédia (CC BY-SA). Terremotos: USGS. Eventos naturais: NASA EONET. Tempo: Open-Meteo (CC BY 4.0). 3D: three.js (MIT).
