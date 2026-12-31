# Perigeu

Um atlas vivo de notícias. Você gira o planeta, clica em um país e lê o que está acontecendo lá em geopolítica, política, economia, ciência, esporte e cultura, com explicações simples, conexões entre países e link para o jornal original.

## O que tem

- **Globo**: cada agulha é um lugar citado nas últimas 24 horas. As dez principais notícias do dia aparecem numeradas no mapa e na lista; a coluna ao vivo mostra o que acabou de sair.
- **Shot (Edição Torrada)**: o dia em 3, 6 ou 10 cartões, cada um com o que aconteceu e o que isso muda.
- **Mercados**: bolsas por país, matérias-primas, moedas com conversor, cripto e fundos imobiliários.
- **Jornais**: página de cada veículo, para ver o que publica e seguir.
- **Primeira página**: o dia organizado como um jornal, com mercados, checagem de fatos, nomes do dia, "como cada país conta a mesma história" e efemérides.
- **Pesquisa**: qualquer palavra, lugar ou assunto em 60 dias de notícias do mundo, com gráfico, países e assuntos. Inclui o termo em outros idiomas.
- **Entenda**: a pessoa escreve um tema e recebe um dossiê: o que é, o que está acontecendo, onde e quais manchetes ler.
- **Assuntos**: 58 temas em seis editorias, com o ritmo das últimas duas semanas.
- **Conexões e Alianças**: todos os pares de países que apareceram juntos na semana e 24 blocos, com o motivo, um resumo e as notícias.
- **60 dias**: todos os países citados em cada dia, do mais ao menos citado, com as notícias de cada um.
- **Planeta**: terremotos, tsunamis, tempestades, enchentes, incêndios, vulcões, gás carbônico, ar das capitais, Lua, auroras, estação espacial, asteroides e lançamentos.
- **Jogos**: doze jogos feitos com as notícias; a cada 12 horas muda a seleção de seis, o conteúdo, o modo do Órbita e o destaque, que vale o dobro, pontos, níveis e medalhas.
- **Minha página**: países e pesquisas seguidos, notícias salvas e passaporte com carimbos.
- **Ouvir**: as principais notícias gravadas com voz natural.
- **11 idiomas** com tradução própria (`public/i18n`) e os demais pelo Google Tradutor.
- **Acessibilidade**: uso sem o globo 3D, contraste alto, tamanho e tipo de letra, cores para daltonismo, menos movimento, teclado e leitor de tela.
- **Aplicativo instalável**, com leitura da última edição sem internet.

**Site no ar:** https://gabriel-ribeiro-borba.github.io/perigeu/

## Como o site se atualiza

**Na hora:** o navegador de cada visitante ouve o canal público do Bluesky (Jetstream) só com 311 jornais verificados, como Reuters, AP, New York Times, O Globo, El País e Le Monde. A notícia aparece no segundo em que o jornal posta. A lista está em `scripts/fontes-ao-vivo.mjs`; o filtro, em `public/js/core/wire.js`. Se um dos quatro servidores do canal ficar mudo, a página passa sozinha para o seguinte.

**A cada 6 ou 7 minutos:** o robô em `.github/workflows/publicar.yml` busca notícias, monta os arquivos e publica no GitHub Pages. Ao terminar, outras máquinas escrevem resumos, gravam vozes e traduzem, e uma delas chama a rodada seguinte, porque o agendamento do GitHub falha com frequência. Quem está com o site aberto recebe a edição nova sem recarregar.

**Tradução, sem custo:** três máquinas traduzem as manchetes para os 11 idiomas com os modelos abertos do Firefox (Bergamot), passando pelo inglês (`scripts/traduz.mjs`). A manchete original fica sempre visível, com um link para ler a reportagem traduzida.

**Resumos e vozes, sem custo:** os resumos marcados como IA são escritos na própria máquina do robô por um modelo aberto (Gemma, da Google), só a partir das manchetes. `server/confere.mjs` descarta o texto que traz número ou nome que não esteja nelas. A voz é a Duda, sintética, criada para o Perigeu e repetida pelos modelos abertos Qwen3-TTS e VoxCPM2 (Apache-2.0). Se um deles falhar, o site continua sem aquele bloco, e o botão de ouvir some.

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
| Feeds de jornais (`server/rss.mjs`) | a cada rodada; com servidor, a cada 2 min | Mais de 100 seções de jornais e revistas de todos os continentes |
| Google Notícias | países e seções em rodízio; com servidor, quando alguém abre um país | Manchetes por país e por seção, em 25 edições nacionais |

O site guarda manchete, link, fonte e horário, nunca o texto da reportagem. Antes de um uso comercial, leia os termos de cada fonte: o RSS do Google Notícias, por exemplo, é oferecido para uso pessoal.

A página **Fontes das notícias** (`#fontes`) mostra quais estão respondendo.

## Buscado direto pelo navegador de quem visita

Bluesky (fio ao vivo), USGS (terremotos), NASA EONET (eventos naturais), NOAA (atividade solar), wheretheiss.at (estação espacial), Open-Meteo (tempo e ar), Wikipédia (resumos, traduções de termos e efemérides) e Binance (ouro e bitcoin). Se um deles falhar, só aquele bloco some. Alertas do GDACS, tsunamis, vulcões, asteroides, gás carbônico e lançamentos são buscados pelo robô (`server/ceu.mjs`). As checagens de fatos vêm do Google Notícias a cada rodada (`pullChecagem`, em `server/rss.mjs`).

## Como funciona

- `server/gdelt.mjs` baixa e lê os arquivos; `classify.mjs` e `themes.mjs` decidem a editoria e o assunto e descartam horóscopo, loteria, ofertas e afins.
- `server/store.mjs` junta manchetes repetidas, agrupa o mesmo fato em vários idiomas, mede conexões e compara o volume de hoje com a média de 60 dias.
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

`coletar` refaz o acervo. `npm run edicao` congela o estado atual em `public/data` para a versão sem servidor.

## Créditos

Fronteiras: Natural Earth, com a Crimeia como parte da Ucrânia, conforme as resoluções da ONU. Texturas do planeta: Solar System Scope (CC BY 4.0), via exemplos do three.js, e NASA. Estrelas: d3-celestial. Indicadores: Banco Mundial (CC BY 4.0). Câmbio: fawazahmed0/currency-api. Bandeiras: flag-icons (MIT). Letras: Besley, Literata e Libre Franklin (OFL). Capitais: Natural Earth. Textos de países: Wikipédia (CC BY-SA). Terremotos: USGS. Eventos naturais: NASA EONET. Tempo e ar: Open-Meteo (CC BY 4.0), com dados do Copernicus. Alertas: GDACS. Tsunamis, atividade solar e gás carbônico: NOAA. Vulcões: Smithsonian. Asteroides: NASA/JPL. Lançamentos: The Space Devs. Resumos: Gemma (Apache 2.0). Vozes: Qwen3-TTS e VoxCPM2 (Apache-2.0). Tradução: modelos do Firefox (MPL-2.0). Mercados: OCDE, FMI e EIA pelo FRED, Banco Mundial (CC BY 4.0), Banco Central do Brasil, Binance e painéis da TradingView. 3D: three.js (MIT).
