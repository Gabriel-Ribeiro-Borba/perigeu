# Perigeu

Um planeta em 3D no meio das estrelas. Você gira, clica em um país e lê o que está acontecendo lá em geopolítica, política e economia, com explicações simples, conexões entre países e link para o jornal original.

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
```

```bash
npm start
```

Abra http://localhost:3000. O servidor já começa com o acervo salvo em `data/` e passa a buscar notícias novas sozinho.

## Colocar no ar

Qualquer hospedagem que rode Node ou Docker serve (Render, Railway, Fly.io, uma VPS). Reserve pelo menos 1 GB de memória. Há um `Dockerfile` pronto. Não use hospedagem só de arquivos estáticos: sem o servidor, o site mostra a última edição salva e não se atualiza.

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
| Feeds de jornais (`server/rss.mjs`) | a cada 2 min | G1, BBC, Folha, Agência Brasil, RFI, DW, ONU News, Al Jazeera, Guardian, El País e outros |
| Google Notícias | quando alguém abre um país | Manchetes em português daquele país |

O site guarda manchete, link, fonte e horário, nunca o texto da reportagem. Antes de um uso comercial, leia os termos de cada fonte: o RSS do Google Notícias, por exemplo, é oferecido para uso pessoal.

`/api/saude` mostra quais fontes estão respondendo.

## Como funciona

- `server/gdelt.mjs` baixa e lê os arquivos; `classify.mjs` e `themes.mjs` decidem a editoria e descartam esporte, crime local e celebridades.
- `server/store.mjs` junta manchetes repetidas, agrupa o mesmo fato em vários idiomas, mede conexões e compara o volume de hoje com a média de 30 dias.
- `server/index.mjs` serve o site e avisa os navegadores abertos quando chega notícia nova.
- `public/js/globe.js` desenha o planeta: dia e noite, Lua e estrelas nas posições reais do momento.
- `content/` tem os textos: perfil dos países, blocos, destaques do dia e traduções da edição salva.

## Comandos

```bash
npm test
```

```bash
npm run coletar
```

`coletar` refaz o acervo de 30 dias. `npm run edicao` congela o estado atual em `public/data` para a versão sem servidor.

## Créditos

Fronteiras: Natural Earth, com a Crimeia como parte da Ucrânia, conforme as resoluções da ONU. Texturas do planeta: Solar System Scope (CC BY 4.0), via exemplos do three.js, e NASA. Estrelas: d3-celestial. Indicadores: Banco Mundial (CC BY 4.0). Câmbio: fawazahmed0/currency-api. Bandeiras: flag-icons (MIT). Fontes: Archivo e Literata (OFL). 3D: three.js (MIT).
