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
| Navegação, ícones do menu, busca, volta ao mundo | `public/js/main.js` |
| Painel do país, notícias, conexões, blocos, glossário | `public/js/sheet.js` |
| Cores, letras, layout | `public/css/app.css` |
| Explicação dos assuntos e termos | `public/js/topics.js`, `public/js/glossary.js` |
| Perfil dos países | `content/paises.txt`, depois `npm run geo -- <pasta de materiais>` (ver o cabeçalho do script) |
| Blocos (OTAN, BRICS...) | `content/blocos.mjs`, idem |
| Destaques do dia | `content/editorial.mjs` (somem do site 40 h depois da data `FEITO`) |
| O que entra e em qual editoria | `server/themes.mjs`, `server/classify.mjs` |
| Fontes de notícia | `server/rss.mjs`, `server/gdelt.mjs` |

## Cuidados

- O site tem três modos, escolhidos em `public/js/data.js`: publicado (existe `data/version.json`), com servidor (`/api`) e edição salva. Não envie `public/data/version.json` para o repositório; o robô o cria.
- `public/data/c`, `world.json` e `editorial.json` do repositório são só uma edição de reserva. O robô gera os novos a cada rodada, então não é preciso atualizá-los.
- Todo texto vindo de fora (manchetes, nomes de sites) passa por `esc()` e todo link por `safe()` antes de virar HTML.
- Guardamos manchete, link, fonte e horário; nunca o texto da reportagem.
- Repositório público: nenhuma chave ou senha em arquivo.
