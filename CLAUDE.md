# Perigeu

Globo 3D de notícias (geopolítica, política e economia), em 11 idiomas (o principal é o português do Brasil).
Site: https://gabriel-ribeiro-borba.github.io/perigeu/

O dono do projeto não programa. Ele pede mudanças em conversa e espera vê-las no site: explique em linguagem simples, sem jargão.

## Publicar uma mudança

1. Edite, rode `npm test` e veja a tela no navegador (computador e celular, 390 px).
2. Envie direto para a `main`, sem pull request. O robô `.github/workflows/publicar.yml` testa e publica em poucos minutos.
3. Confira o endereço do site.

## Aparência: atlas impresso e jornal

O dono pediu para tirar a "cara de IA". Mantenha: papel branco e tinta, letras Besley (nomes), Literata (manchetes e leitura) e Libre Franklin (interface), cantos retos, fios finos, menu só de texto, a barra preta e branca de escala de mapa. Evite: vidro translúcido, cantos arredondados, botões em pílula, ícones decorativos, brilho neon, degradês e slogans. As três editorias têm cor fixa (vermelho, azul, ocre), conferidas para daltonismo.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Todo texto da tela | `public/i18n/<idioma>.txt` (linhas `chave=texto`; `{x}` são lacunas). Texto novo entra em `pt`, `en` e `es`, e nos outros oito quando for da interface; `npm test` acusa o que faltar |
| Navegação, busca, tela inicial | `public/js/main.js` |
| Folha de leitura e cartões de notícia | `public/js/folha.js` |
| Primeira página e cobertura completa | `public/js/capa.js` |
| Página do país | `public/js/pais.js`, silhueta em `mapa.js` |
| Assuntos, conexões, alianças, comparar, minha página, ajustes, sobre | `public/js/paginas.js` |
| Terremotos e eventos naturais | `public/js/planeta.js` |
| Mercados | `public/js/mercados.js` |
| Planeta, câmera, agulhas, arcos, luz | `public/js/globe.js` |
| Fio ao vivo: conexão / tela | `public/js/live.js` / `public/js/fio.js` |
| Assistir, 30 dias, jogos | `public/js/tv.js`, `tempo.js`, `jogo.js` |
| Seguir, salvar e ajustes (só no navegador) | `public/js/meu.js` |
| Idioma da página / tradução de manchetes pelo navegador | `public/js/i18n.js` / `public/js/trad.js` |
| Cores, letras, layout | `public/css/app.css` |
| Aplicativo instalável | `public/manifest.webmanifest`, `public/sw.js` |
| Editoria de cada assunto, termos do glossário | `public/js/topics.js`, `public/js/glossary.js` (textos em `i18n`) |
| Perfil dos países | `content/paises.txt`, depois `npm run geo -- <pasta de materiais>` (ver o cabeçalho do script) |
| Membros dos blocos (OTAN, BRICS...) | `content/blocos.mjs`, idem |
| Destaques do dia | `content/editorial.mjs` (somem do site 40 h depois da data `FEITO`) |
| O que entra e em qual editoria | `public/js/core/themes.js`, `classify.js`, `geo.js`, `wire.js` (servem ao robô e ao navegador) |
| Fontes de notícia | `scripts/fontes-ao-vivo.mjs` (gera `public/data/fontes.json`), `server/rss.mjs`, `server/gdelt.mjs` |

## Cuidados

- O robô anda em cadeia, com autorização do dono (23/12/2026): a tarefa `proxima` de `publicar.yml` espera 13 minutos e chama a rodada seguinte. Todo envio para a `main` reinicia a cadeia. Se o site ficar mais de 30 minutos sem edição nova, veja a aba Actions; um envio ou o botão Run workflow religa.
- O horário do robô (`cron`) precisa ser gravado pela conta do dono do repositório; quando outra conta grava, o GitHub não dispara. Só mexa nele com autorização do dono.
- O site tem três modos, escolhidos em `public/js/data.js`: publicado (existe `data/version.json`), com servidor (`/api`) e edição salva. Não envie `public/data/version.json` para o repositório; o robô o cria.
- `public/data/c`, `world.json` e `editorial.json` do repositório são só uma edição de reserva. O robô gera os novos a cada rodada, então não é preciso atualizá-los.
- Os servidores do Bluesky às vezes aceitam a conexão e não mandam nada; `live.js` e `atualizar.mjs` trocam de servidor sozinhos. Mantenha essa troca.
- No endereço, `#br` abre um país e `#capa` uma página. Página nova não pode ter nome de duas letras (por isso Assistir é `#assistir`).
- `content/capitais.json` guarda coordenada e fuso das capitais; `public/i18n/capitais.json`, os nomes delas nos outros idiomas.
- Todo texto vindo de fora (manchetes, nomes de sites) passa por `esc()` e todo link por `safe()` antes de virar HTML.
- Guardamos manchete, link, fonte e horário; nunca o texto da reportagem.
- Repositório público: nenhuma chave ou senha em arquivo.
