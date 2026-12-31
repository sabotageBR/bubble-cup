// Quando pedir o intervalo comercial (intersticial). Pura: quem passa as rodadas, os segundos de jogo e o ultimo
// anuncio e o main.js.
//
// Portal comum (Poki, CrazyGames, californiagames.io): so na pausa natural (fim de partida da copa, troca de fase
// da aventura) e so a partir da RODADA_PRIMEIRO_INTERVALO (partidas e fases contam juntas, a vida toda); um
// anuncio por pausa; a frequencia e do SDK do portal.
//
// Portal que exige clique (portal.intervaloSoNoClique, a Y8): o intersticial so sai logo depois de um clique num
// botao entre rodadas (Jogar da chave, Aceitar da derrota, Nova copa, Aventura e Desafio do recife, ou o
// "Continuar" que aparece entre fases), nunca sozinho, e ja depois da 1a rodada da sessao. Quem limita a
// frequencia de verdade e o SDK (~180 s de relogio; a doc pede para chamar em toda pausa permitida). Um break
// pulado pelo SDK termina no adBreakDone sem beforeAd, nao pausa nada e NAO conta aqui: o proximo clique pede de
// novo. Fica so um piso local, FOLGA_ANUNCIO, desde o ultimo anuncio que APARECEU (intersticial ou premiado: o
// premiado tambem reinicia o intervalo do SDK). Com intervalo a pedir, a chave nao comeca a partida sozinha (a
// contagem some e o "Jogar" espera o clique).
//
// Ate a 1.1.0 a Y8 tinha a mesma carencia de 6 rodadas do portal comum e mais 180 s de jogo desde o ultimo
// PEDIDO (pulado ou nao), e a chave comecava a partida sozinha em 6 s sem pedir nada: 99 plays e 12 impressoes
// (0,12 por play) em 15/12/2026.

/** Portal comum: rodadas (partidas e fases, a vida toda) antes do primeiro intervalo. */
export const RODADA_PRIMEIRO_INTERVALO = 6;
/** Portal que exige clique: rodadas da sessao antes do primeiro intervalo. */
export const RODADAS_ANTES_NO_CLIQUE = 1;
/** Portal que exige clique: s de jogo desde o ultimo anuncio que apareceu (so um piso; o SDK limita). */
export const FOLGA_ANUNCIO = 60;
/** s da contagem da chave antes de a partida comecar sozinha (a do ensino e mais curta). */
export const CONTAGEM_CHAVE = 6;
export const CONTAGEM_ENSINO = 3.2;

/**
 * O intervalo pode ser pedido nesta pausa entre rodadas?
 * @param {{ soNoClique: boolean, rodadas: number, rodadasSessao: number, segundos: number,
 *   ultimoAnuncio?: number, anuncioNaPausa?: boolean }} o
 *   rodadas: comecadas na vida toda (o save); rodadasSessao: comecadas nesta sessao; segundos e ultimoAnuncio em
 *   s de jogo (-Infinity = nunca); anuncioNaPausa: um anuncio ja apareceu nesta pausa.
 * @returns {boolean}
 */
export function intervaloDevido({ soNoClique, rodadas, rodadasSessao, segundos, ultimoAnuncio = -Infinity, anuncioNaPausa = false }) {
  if (anuncioNaPausa) return false;
  if (!soNoClique) return rodadas >= RODADA_PRIMEIRO_INTERVALO;
  return rodadasSessao >= RODADAS_ANTES_NO_CLIQUE && segundos - ultimoAnuncio >= FOLGA_ANUNCIO;
}

/**
 * s de contagem da chave antes de a partida comecar sozinha (0 = espera o clique em "Jogar").
 * No portal que exige clique, com intervalo a pedir, a chave espera o clique: a partida que comeca sozinha nunca
 * pede anuncio.
 * @param {{ soNoClique: boolean, devido: boolean, ensino?: boolean }} o
 * @returns {number}
 */
export function contagemChave({ soNoClique, devido, ensino = false }) {
  if (soNoClique && devido) return 0;
  return ensino ? CONTAGEM_ENSINO : CONTAGEM_CHAVE;
}
