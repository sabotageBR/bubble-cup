# CLAUDE.md

Orientação para o Claude Code neste repositório.

## O que é

**Bubble Cup** (`bubble-cup`): bubble shooter num recife de coral, com o canhão-baiacu e pérolas coloridas. O
diferencial é a **Copa**: partidas de 2 minutos contra rivais-bot com rosto, nome e personalidade, jogando o mesmo
tabuleiro lado a lado (placar e mini-tabuleiro do rival no canto), em chave de 8, liga Bronze → Diamante, copa da
semana, aventura de 32 fases, desafio do dia, sala de 24 troféus e 9 canhões. Jogo original do estúdio (nome, tema,
personagens e arte próprios) para Poki, CrazyGames, californiagames.io e Y8, a partir do kit multiportal
(`../distribuicao/kit`, ver o README de lá). Catálogo no cofre: `../Nettools Games/Jogos/bubble-cup.md`.
Design em `docs/GDD.md` (inclui a bíblia de arte e o bloco de estilo do Grok); prompts e escolhas em `docs/autoria.md`.

## Rodar e testar

- `npm run servir` → http://127.0.0.1:5450/ (a PlataformaSDK em modo autônomo, anúncios simulados).
  Parâmetros só em localhost: `?novo`, `?fase=N` (aventura), `?copa=0..3` (copa da liga, com `&rodada=0..2` e
  `&tela=chave`), `?tela=hub|trofeus|skins`, `?skin=polvo`, `?semente=N`, `?auto` (o bot joga), `?filme=30`,
  `?semanuncio`, `?lang=pt|en|es`, `?limpo`, `?debug`.
- `npm test`: lógica pura (grade, tiro, regras, partida, IA, copa, aventura, coleção), portais e fronteiras.
- `npm run bot` (`tools/bot.mjs`): primeira sessão, copas por liga com 3 perfis de jogador e as 32 fases.
- `npm run empacotar` (5 alvos; a Y8 sai `-sem-id` até os ids do painel irem para `package.json` →
  `kit.ids.y8`) e `npm run verificar`; prova do California: de `../distribuicao`,
  `node ferramentas/provar.mjs bubble-cup`. Só a Y8: `node tools/empacotar.mjs --alvo=y8` (zip em `dist/` e em
  `../distribuicao/bubble-cup/y8/build/`) e `node tools/verificar-build.mjs --alvo=y8`. Versão atual: 1.1.2.

## Arquitetura

- `src/main.js`: único módulo que toca portal, DOM, áudio e salvamento. Ciclo do portal como no kit. Fluxo:
  primeira carga direto nas quartas contra o Pingo (tabuleiro de ensino `LAYOUT_ENSINO`: a 1ª vermelha derruba 26);
  copa → chave → partida → ... → resultado → hub (`ui/telas.js`).
- `src/jogo/`: lógica pura e determinística (sem DOM, relógio nem `Math.random`): `grade.js` (hexagonal, linhas
  deslocadas, paridade), `tiro.js` (trajetória com ricochete), `regras.js` (estouro, queda, bomba, arco-íris, gelo,
  peixe, pontos), `partida.js` (dois lados com a mesma semente, fila, fileira nova, transbordo, relógio),
  `rival.js` (IA de mira: maior faixa contínua de ângulos por casa, ruído e intervalo pela habilidade),
  `copa.js` (rivais, ligas, chave, semana ISO), `aventura.js` (32 fases + desafio do dia), `colecao.js` (troféus, skins).
- `src/render/`: `arte.js` (carga com progresso, anel de gelo derivado, tabela `BOCA` dos canhões), `desenho.js`
  (canvas e o recife vivo: molas por pérola, encaixe com quique, estouro em onda, queda com física, canhão que
  inspira e sopra; tudo só no desenho, a lógica não sabe disso).
- **Luz da água (30/12/2026):** `render/luz.js`. `pintarCenario` junta fundo, véu das laterais, vidro do painel, raios,
  teia de luz (na areia e no painel) e borda numa tela só, refeita ~20 vezes por segundo; nos outros quadros é uma cópia.
  Valores por mundo na tabela `MUNDO` (a fossa não tem raios). `medirRitmo` desliga raios e a teia do painel em aparelho
  abaixo de ~42 fps. Nada de luz por cima das pérolas: a cor delas é o jogo. Sombras: uma camada para a grade parada,
  refeita só quando ela muda (`sombrasDaGrade`).
- **Pérola rolando:** `arte.js` separa arco-íris e pedra em corpo e brilho; em `perolaRolando` o corpo gira, o brilho fica
  no alto e um veio claro mostra o giro. **Partículas:** 200 lugares fixos em `nova()`; não crie objeto por partícula.
- `src/som/sons.js`: sons sintetizados. `src/i18n/textos.js`: pt, en, es. `src/ui/telas.js` + `jogo.css`: telas DOM.
- `src/core/`: kit (não mexer sem motivo; correções voltam para `../distribuicao/kit`).
- `src/arte/`: arte processada (WebP). `arte/bruto/`: originais do Grok (fora do build). `arte/recortes/`: PNG recortados.

## Regras

- Código, comentários e docs em português; comentários ASCII em `src/jogo/`.
- Nenhum anúncio antes da 6ª rodada (partidas e fases contam juntas); intervalo só no fim de partida da copa ou na
  troca de fase; premiado só por escolha, fora do jogo ativo (chave, derrota, sem pérolas), com botão grátis igual.
  Um anúncio por pausa. A regra fica em `src/jogo/anuncios.js` (`test/anuncios.test.js`).
- **iPhone em pé na Y8 (1.1.2, 2026-12-16):** a Y8 tem o jogo como "landscape" e, com o iPhone em pé, gira o iframe
  (`#rotWrap`, `rotate(90deg)`). Nesse iframe girado o Safari só entrega o toque ao jogo que escuta Pointer Events no
  `document`; com os ouvintes só no `window` (como era) nem `pointerdown` nem `touchstart` chegavam, e só os botões com
  `click` respondiam (a pérola não saía). O `src/core/entrada.js` agora escuta no `document` (`alvoDoPonteiro`,
  `test/entrada.test.js`): o toque chega inteiro, arraste incluído. Provado no simulador iOS 18.2 numa página que gira
  como a da Y8 (sem ouvinte na página de fora, jogo de outro host): antes nada, depois arrastar para mirar e soltar lança a pérola.
- **Y8 (`portal.intervaloSoNoClique`, desde a 1.1.1 em 2026-12-15):** intersticial em todo clique entre rodadas
  (Jogar da chave, Aceitar da derrota, Nova copa, Aventura e Desafio do recife, "Continuar" `#btSeguir` entre fases),
  já depois da 1ª rodada da sessão, sem a carência de 6 rodadas. A frequência é do SDK (~180 s de relógio); o piso
  local é de 60 s de jogo (`tele.segundos`) desde o último anúncio que **apareceu** (`portal.onAdStart`, vale para o
  premiado), nunca desde o pedido: o break pulado pelo SDK (`adBreakDone` sem `beforeAd`) não conta, o jogo segue no
  mesmo toque e o próximo clique pede de novo. Com intervalo a pedir, a chave fica sem a contagem de 6 s (que começava
  a partida sozinha sem pedir) e espera o "Jogar"; a derrota sem vídeo (ensino) não pede sozinha. Até a 1.1.0 eram 6
  rodadas e 180 s desde o último **pedido**: 99 plays e 12 impressões (0,12 por play) em 15/12/2026. Ganchos de
  prova em `window.__jogo`: `devido`, `segundos`, `ultimoAnuncio`, `pedindo`, `folgaAnuncio()`.
- Armazenamento só com o prefixo `bubblecup.` (`progresso`, `copa`, `mudo`); nunca `clear()`.
- Som: cada acerto é UM som; nada de cliques rápidos em sequência ("catraca", tique-taque, contagem). Pedido do
  usuário, vale para todos os jogos.
- Toda arte nova pelo `tools/grok.mjs` com o bloco de estilo do `docs/GDD.md`; conferir a olho antes de usar.
- Não fazer commit sem o usuário pedir.
- Registrar atividade no cofre: linha em `Atividades/AAAA-MM-DD.md` e histórico em `Jogos/bubble-cup.md`.
