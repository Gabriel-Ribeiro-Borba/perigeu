# Perigeu

Globo 3D de notícias em seis editorias, em 11 idiomas (o principal é o português do Brasil).
Site: https://gabriel-ribeiro-borba.github.io/perigeu/

O dono do projeto não programa. Ele pede mudanças em conversa e espera vê-las no site: explique em linguagem simples, sem jargão.

## Publicar uma mudança

1. Edite, rode `npm test` e veja a tela no navegador (computador e celular, 390 px).
2. Envie direto para a `main`, sem pull request. O robô `.github/workflows/publicar.yml` testa e publica em poucos minutos.
3. Criou, apagou ou renomeou arquivo em `public/js`? Rode `node scripts/preload.mjs`.
4. Confira o endereço do site.

## Aparência: atlas impresso e jornal

O dono pediu para tirar a "cara de IA". Mantenha: papel branco e tinta, letras Besley (nomes), Literata (manchetes e leitura) e Libre Franklin (interface), cantos retos, fios finos, menu só de texto, a barra preta e branca de escala de mapa. Evite: vidro translúcido, cantos arredondados, botões em pílula, ícones decorativos, brilho neon, degradês e slogans. As seis editorias têm cor fixa (g geopolítica vermelho, p política azul, e economia ocre, c ciência verde-água, s esporte oliva, v cultura violeta), conferidas para daltonismo: teste de novo se mudar alguma.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Todo texto da tela | `public/i18n/<idioma>.txt` (linhas `chave=texto`; `{x}` são lacunas). Texto novo entra em `pt`, `en` e `es`, e nos outros oito quando for da interface; `npm test` acusa o que faltar |
| Navegação, busca, tela inicial | `public/js/main.js` |
| Folha de leitura e cartões de notícia | `public/js/folha.js` |
| Imagem de cada notícia (foto do veículo ou, sem ela, mapa do lugar) | `figura()` em `public/js/util.js`; foto quebrada, fotos do arquivo e desenho em `imagem.js`; o mapa é `regiao()` em `mapa.js` |
| Primeira página e cobertura completa | `public/js/capa.js` |
| Página do país | `public/js/pais.js`, silhueta em `mapa.js` |
| Pesquisa por palavra / dossiê Entenda | `public/js/pesquisa.js` / `entenda.js` (busca no arquivo de 60 dias em `arquivo.js`) |
| Trends do dia | `public/js/hoje.js`; dados em `server/hoje.mjs` (Apple e Wikipédia, quatro países por rodada para não ser recusado) |
| Checar notícia | `public/js/checar.js`; acervo em `server/checa.mjs` e `content/checagens.json` |
| Radar (guerras e doenças) | `public/js/radar.js`; surtos da OMS em `server/ceu.mjs` |
| Mapa de perto (satélite e ruas) | `public/js/chao.js` |
| Shot (Edição Torrada) | `public/js/shot.js`; textos em `scripts/resumos.mjs` (chaves `s:`) |
| Boletim por e-mail (`#boletim`), campo de assinatura e endereço do Substack (`LISTA`) | `public/js/boletim.js`; mesa do dono com e-mail e postagens prontos (`#boletim/editor`) em `editor.js` |
| Mercados | `public/js/bolsa.js`; séries em `server/mercado.mjs`; códigos da TradingView precisam ser conferidos no painel antes de entrar |
| Jornais | `public/js/jornais.js` |
| Manchetes: lista ao vivo, só títulos (`#manchetes`) | `public/js/manchetes.js` |
| Dados do mundo: 28 indicadores, ranking, cruzamento (`#dados`) | `public/js/dados.js`; lista em `indicadores.js`; números em `public/data/indicadores.json`, refeitos à mão com `node scripts/indicadores.mjs` (uma vez por ano basta); contas e CSV em `core/planilha.js` |
| Agenda do mundo: eleições, esporte, prêmios, eclipses (`#agenda`) | `public/js/agenda.js`; dados em `server/agenda.mjs` (Wikidata, a cada 12 h, dentro de `ceu.json`) |
| Abas "O que veio antes" e "Os dados" de uma notícia | `public/js/fundo.js` |
| Quatro jeitos de ler (portas) e menu com explicação de cada página | `portas()` e `GRUPOS` em `public/js/paginas.js`; explicações nas chaves `pg.` (`mn.` são os títulos dos grupos) |
| Tradução das manchetes | `scripts/traduz.mjs` e `tradutor.mjs` (robô), `TR` em `public/js/data.js`, `versao()` em `util.js` |
| Conexões / Minha página | `public/js/conexoes.js` / `minha.js` |
| Assuntos, alianças, comparar, ajustes, fontes, sobre | `public/js/paginas.js` |
| Previsão do tempo mundial / Sol e Lua por lugar | `public/js/clima.js` (Open-Meteo) / `astro.js` |
| Laboratório de mercados | `public/js/lab.js` (painéis da TradingView e contas próprias) |
| Planeta: eventos, clima, céu | `public/js/planeta.js`; dados do robô em `server/ceu.mjs` |
| Mercados | `public/js/mercados.js` |
| Planeta, câmera, agulhas, arcos, luz | `public/js/globe.js` |
| Fio ao vivo: conexão / tela | `public/js/live.js` / `public/js/fio.js` |
| Assistir, 60 dias | `public/js/tv.js`, `tempo.js` |
| Uso com a mão no celular: puxar para fechar, barra do polegar, volta ao ponto da leitura | `public/js/mao.js` |
| Jogos | `public/js/jogos/`: `nucleo.js` (pontos, níveis, medalhas, sorteio da edição), `central.js`, `orbita.js`, `quiz.js`, `onde.js`, `mesa.js` (grupos, palavra, mais ou menos, linha do tempo), `rapidos.js` (silhueta, manchete incompleta), `novos.js` (sobe ou desce, memória, intruso). Missões e conquistas: `MIS` e `CONQ` em `nucleo.js`. `daEdicao()` escolhe os seis da edição. Material da edição: `server/jogos.mjs` |
| Ouvir as notícias | `public/js/voz.js`, `tocador.js`; gravação em `scripts/voz.py` |
| Resumos por IA | `scripts/resumos.mjs`, conferência em `server/confere.mjs` |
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

- O robô anda em cadeia, com autorização do dono (23/12/2026): a tarefa `proxima` de `publicar.yml` espera 3 minutos e meio e chama a rodada seguinte, o que dá uma edição a cada 6 ou 7 minutos. Todo envio para a `main` reinicia a cadeia. Se o site ficar mais de 30 minutos sem edição nova, veja a aba Actions; um envio ou o botão Run workflow religa.
- O horário do robô (`cron`) precisa ser gravado pela conta do dono do repositório; quando outra conta grava, o GitHub não dispara. Só mexa nele com autorização do dono.
- O site tem três modos, escolhidos em `public/js/data.js`: publicado (existe `data/version.json`), com servidor (`/api`) e edição salva. Não envie `public/data/version.json` para o repositório; o robô o cria.
- `public/data/c`, `world.json` e `editorial.json` do repositório são só uma edição de reserva. O robô gera os novos a cada rodada, então não é preciso atualizá-los.
- Os resumos e as vozes são feitos na tarefa `resumir`, em outra máquina e sem ser interrompida, com modelos abertos e sem custo. Ficam na memória (cache) do robô em `data/ia`, não no repositório. Todo resumo passa por `confere()` e aparece com o aviso de IA: mantenha os dois.
- As traduções ficam no cache `trad-a`, `trad-b` e `trad-c` do robô (`data/trad`), uma parte por grupo de idiomas. Os textos fixos da tela são escritos à mão: o tradutor erra em palavras soltas.
- Os jogos mudam a cada 12 horas (9h e 21h de Brasília) e são iguais para todos: o sorteio usa o número da edição (`sorte()`). O material fica congelado em `data/ia/jogos.json` durante a edição.
- O arquivo da pesquisa é um pacote por dia (`public/data/b/<dia>.json`), com no máximo 7.000 manchetes cada, para o site não passar do limite de 1 GB do GitHub Pages.
- Os servidores do Bluesky às vezes aceitam a conexão e não mandam nada; `live.js` e `atualizar.mjs` trocam de servidor sozinhos. Mantenha essa troca.
- Toda notícia aparece com imagem (pedido do dono, 02/01/2027): lista nova usa `figura()` ou `horaFoto()`. Foto do veículo sempre que houver; sem foto, ou se ela não abrir, entra um mapa do lugar citado, nunca a foto de outro fato. A exceção são as checagens, que não têm país nem foto. As fotos do arquivo de 60 dias ficam à parte, em `public/data/f/<bloco de 4 horas>.json`, para a página só baixar as que mostra.
- As notícias de cada assunto ficam em `temas.json`, que chega depois da abertura; página nova que use `D.world.tags[x].a` precisa entrar na lista de espera em `app.vai()` (`main.js`).
- A primeira página abre no modo essencial; o completo fica a um toque (`M.cfg('capa')`).
- Páginas pesadas são baixadas só quando abertas (`tarde()` em `main.js`; use `Pagina.com(m => ...)`). Jogo que move a câmera precisa se ligar ao desenho com `G.jogo(f)`, senão o globo desenha 8 vezes por segundo.
- Mercados: todo gráfico de linha usa `graf()` (`public/js/graf.js`), que desenha na largura real; mapa plano é `mundo()` (`mapa.js`). Painéis da TradingView precisam de `color-scheme:light` no `iframe`, senão ficam brancos no tema escuro. Séries: `A`+país (bolsa), `J`+país (juro curto), `K`+país (10 anos), `F`+moeda (unidades por dólar); as demais têm o código do FRED.
- O globo só pinta o que a folha deixa à mostra (`recorte()` em `main.js`), sempre a partir do estado real da folha. Nunca ligue o recorte à mão em uma página: ao abrir um jogo, metade do globo sumiria.
- Órbita: conta quando qualquer parte do desenho do satélite passa por qualquer parte do território, ilhas pequenas incluídas, medindo todo o caminho entre dois quadros (`G.toca`, com `G.graus` para converter pontos da tela). Nunca só o centro do satélite ou do país. Nenhum país se repete até completar o globo; o progresso fica em `orbGlobo`, no navegador da pessoa.
- A Terra é pintada uma vez numa textura (`pronta` em `globe.js`: dia, noite, relevo e luz) e refeita em fatias a cada 3 minutos; a cada quadro só se lê essa textura. Foi o que destravou o Órbita (3 vezes menos trabalho por quadro). Efeito novo na superfície entra em `SURFACE` se for fixo, ou em `leveMat` se mudar a cada quadro, e aí precisa ser barato.
- Peça de jogo que anda sobre o globo entra em `G.pecas()` (uma chamada de desenho para todas), não como elemento da página.
- Durante um jogo as notícias continuam chegando, mas a tela escondida só é refeita ao sair (`atrasado` em `main.js`).
- As postagens do fio ao vivo são lidas por `public/js/core/leitor.js`, fora da página, para não travar a tela.
- Cada página entra no histórico do navegador (`endereco()` em `main.js`): o botão de voltar do celular volta uma tela. Matéria aberta vai no estado, sem endereço próprio.
- O globo economiza: para quando a página o cobre inteiro, desenha pouco quando ninguém mexe e baixa a qualidade sozinho em aparelho lento (`nivel` em `globe.js`). Animação nova precisa entrar em `mexendo()` se exigir velocidade máxima.
- Tudo aparece no idioma de quem lê: `legivel()` em `util.js` decide, `limpa()` em `data.js` tira das listas o que ainda não tem tradução e o fio ao vivo guarda até o robô traduzir. Lista nova de notícias precisa passar por isso.
- O mapa de ruas vem do servidor do OpenStreetMap: crédito sempre à vista e nunca navegar nele com robô ou teste automático (nos testes, bloqueie `tile.openstreetmap.org`). O satélite é o Sentinel-2 cloudless 2016 da EOX (CC BY 4.0); os anos seguintes não permitem uso comercial.
- A página Checar nunca dá sentença própria: só diz "falso" quando a manchete de uma agência de checagem diz.
- Celular deitado (`deitado()` em `main.js`, até 500 px de altura e pelo menos 500 px de largura; mais estreito que isso é celular em pé com o teclado aberto ou em tela dividida): o menu de baixo vira coluna na lateral, a leitura fica de um lado e o globo do outro. Em pé, as editorias ficam numa faixa própria, nunca por cima do globo. Os nomes do globo só aparecem na parte livre da tela (`G.margem` e `G.margemE`).
- As notícias abrem antes do globo (`G` começa como `nulo()` em `main.js`; em rede lenta a manchete aparece em metade do tempo). Página que não depende do globo entra em `SOLEITURA`; as outras esperam `globoVem`.
- Voltar devolve a pessoa ao ponto da leitura, usando como âncora o que estava no alto da tela (`Mao.guarda` antes de trocar de página, `Mao.volta` no `popstate`). Página nova aberta por `app.vai()` já ganha isso. Notícia, país e jornal abertos de dentro de uma página fecham para ela, não para o globo.
- Telas: até 999 px é o layout de celular e tablet (`largo()` em `main.js` e as regras do fim de `app.css`); a folha usa `@container folha` para se ajustar à própria largura, e a letra cresce com a tela.
- A voz é uma só no site inteiro: a **Duda**, sintética, criada para o Perigeu e escolhida pelo dono (`content/voz/duda.flac`). A tarefa `gravar` a repete com dois modelos abertos: Qwen3-TTS (quase todos os idiomas) e VoxCPM2 (árabe e hindi, bem mais lento). O que ela lê sai de `resumos.mjs`, em `roteiro.json`. A voz do aparelho não entra nunca: sem gravação, o botão de ouvir some. Gravação com duração estranha é refeita. Os modelos são baixados a cada rodada em que falta gravar, de propósito: guardados, tomariam o espaço (10 GB) do acervo de notícias.
- `geo.js`: país cujo nome contém o de outro (República Democrática do Congo, Sudão do Sul, Guiné-Bissau) entra em `COMPOSTOS`.
- Os jogos não repetem: listas fixas (países, capitais, palavras, gráficos) saem por `gira()` em `nucleo.js`, que só repete um item depois de usar todos.
- Monitor grande: acima de 1700 px a letra cresce até 2,1 rem, então medida fixa em `px` fica pequena demais. Use `rem` (regras no fim de `app.css`). A largura da folha está em dois lugares que precisam combinar: `#folha` em `app.css` e `folhaW()` em `main.js`.
- Página que não carregou mostra `falhou()` (`folha.js`), com o botão de tentar de novo; nunca diga "nada encontrado" quando foi a rede que falhou.
- Siglas e nomes populares de países na busca (EUA, Holanda, Inglaterra) ficam em `APELIDOS`, em `main.js`.
- A letra escolhida em Ajustes (até 130%) não muda o `rem` do `@media`, só o do `@container`. Regra que depende de o texto caber usa `@container folha` ou `@container topo` com `rem`.
- O crédito do mapa (`#credito`) é obrigatório e precisa ficar sobre a parte do globo que a folha deixa à mostra.
- Medidas de coluna em `grid-template-columns` vão em `rem`: a letra cresce com a tela, e coluna em `px` deixa texto colado.
- No endereço, `#br` abre um país e `#capa` uma página. Um link `#br/<notícia>` abre o país com aquela notícia no alto (`acha()` em `core/partilha.js`). Página nova não pode ter nome de duas letras (por isso Assistir é `#assistir`).
- `content/capitais.json` guarda coordenada e fuso das capitais; `public/i18n/capitais.json`, os nomes delas nos outros idiomas.
- Todo texto vindo de fora (manchetes, nomes de sites) passa por `esc()` e todo link por `safe()` antes de virar HTML.
- Guardamos manchete, link, fonte e horário; nunca o texto da reportagem.
- Decisão do dono (31/12/2026): fotos dos jornais, Google Notícias, feeds, Open-Meteo, FRED e Binance ficam. Não corte fonte, foto, volume nem dado sem ele escolher antes. O risco de processo se reduz sem tirar nada: manchete com fonte e link, foto aberta do site do veículo (nunca copiada para cá) com crédito (`img()` e `credito()` em `util.js`; `ms` é o dono da foto quando não é o da notícia) e pedido de remoção atendido em `public/js/core/fora.js` (`FORA` tira o veículo; `SEM_FOTO`, só as fotos dele).
- Google Notícias, Open-Meteo, FRED e Binance não permitem uso comercial nos planos gratuitos: antes de pôr anúncio, patrocínio ou assinatura paga no site, fale com o dono sobre essas fontes.
- Indicadores: só séries do Banco Mundial com licença CC BY 4.0, conferida pelo script a cada rodada. Gasto militar ficou de fora porque é do SIPRI, que não permite uso comercial. Agenda: Wikidata (CC0); eleição marcada para o último dia do mês aparece só com o mês, porque costuma ser o prazo.
- Repositório público: nenhuma chave ou senha em arquivo.
- O campo de e-mail só aparece com `LISTA` preenchida, e só em português. O site não guarda o e-mail: abre a assinatura do Substack já preenchida. Mudou o serviço? Atualize `bo.aviso` e `bo.priv` (privacidade).
