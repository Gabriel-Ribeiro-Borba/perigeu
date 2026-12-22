# Perigeu

Globo 3D de notícias (geopolítica, política e economia), em português do Brasil.
Site: https://gabriel-ribeiro-borba.github.io/perigeu/

O dono do projeto não programa. Ele pede mudanças em conversa e espera vê-las no site: explique em linguagem simples, sem jargão.

## Publicar uma mudança

1. Edite, rode `npm test` e veja a tela no navegador (computador e celular, 390 px).
2. Envie direto para a `main`, sem pull request. O robô `.github/workflows/publicar.yml` testa e publica em poucos minutos.
3. Confira o endereço do site.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Planeta, câmera, agulhas, arcos, luz | `public/js/globe.js` |
| Navegação, ícones do menu, busca | `public/js/main.js` |
| Fio ao vivo: conexão / tela | `public/js/live.js` / `public/js/fio.js` |
| Assistir, 30 dias, Onde fica? | `public/js/tv.js`, `tempo.js`, `jogo.js` |
| Seguir, salvar, passaporte (só no navegador) | `public/js/meu.js` |
| Tradução pelo navegador | `public/js/trad.js` |
| Painel do país, notícias, conexões, blocos, assuntos, glossário | `public/js/sheet.js` |
| Cores, letras, layout | `public/css/app.css` |
| Explicação dos assuntos e termos | `public/js/topics.js`, `public/js/glossary.js` |
| Perfil dos países | `content/paises.txt`, depois `npm run geo -- <pasta de materiais>` (ver o cabeçalho do script) |
| Blocos (OTAN, BRICS...) | `content/blocos.mjs`, idem |
| Destaques do dia | `content/editorial.mjs` (somem do site 40 h depois da data `FEITO`) |
| O que entra e em qual editoria | `public/js/core/themes.js`, `classify.js`, `geo.js`, `wire.js` (servem ao robô e ao navegador) |
| Fontes de notícia | `scripts/fontes-ao-vivo.mjs` (gera `public/data/fontes.json`), `server/rss.mjs`, `server/gdelt.mjs` |

## Cuidados

- O horário do robô (`cron`) precisa ser gravado pela conta do dono do repositório; quando outra conta grava, o GitHub não dispara. Só mexa nele com autorização do dono.
- O site tem três modos, escolhidos em `public/js/data.js`: publicado (existe `data/version.json`), com servidor (`/api`) e edição salva. Não envie `public/data/version.json` para o repositório; o robô o cria.
- `public/data/c`, `world.json` e `editorial.json` do repositório são só uma edição de reserva. O robô gera os novos a cada rodada, então não é preciso atualizá-los.
- Todo texto vindo de fora (manchetes, nomes de sites) passa por `esc()` e todo link por `safe()` antes de virar HTML.
- Guardamos manchete, link, fonte e horário; nunca o texto da reportagem.
- Repositório público: nenhuma chave ou senha em arquivo.
