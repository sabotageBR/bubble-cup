// Quando pedir o intersticial e quando a chave comeca a partida sozinha (src/jogo/anuncios.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  intervaloDevido, contagemChave, RODADA_PRIMEIRO_INTERVALO, FOLGA_ANUNCIO, CONTAGEM_CHAVE, CONTAGEM_ENSINO,
} from '../src/jogo/anuncios.js';

test('portal comum: so a partir da 6a rodada da vida toda; sem piso local (a frequencia e do SDK)', () => {
  const comum = (rodadas, segundos = 999, ultimoAnuncio) => intervaloDevido({ soNoClique: false, rodadas, rodadasSessao: 9, segundos, ultimoAnuncio });
  assert.equal(comum(RODADA_PRIMEIRO_INTERVALO - 1), false);
  assert.equal(comum(RODADA_PRIMEIRO_INTERVALO), true);
  assert.equal(comum(12, 300, 299), true, 'o portal comum nao conta folga');
  assert.equal(intervaloDevido({ soNoClique: false, rodadas: 9, rodadasSessao: 9, segundos: 0, anuncioNaPausa: true }), false, 'um anuncio por pausa');
});

test('portal que exige clique: ja depois da 1a rodada da sessao, sem a carencia de 6 rodadas', () => {
  const y = (rodadasSessao, rodadas = rodadasSessao) => intervaloDevido({ soNoClique: true, rodadas, rodadasSessao, segundos: 40 });
  assert.equal(y(0, 30), false, 'nada antes da 1a rodada da sessao, mesmo com save antigo');
  assert.equal(y(1), true, 'fim da 1a partida (40 s) ja pede');
  assert.equal(y(1, 1), true, 'jogador novo tambem');
});

test('portal que exige clique: piso so desde o ultimo anuncio que APARECEU; pedido pulado nao conta', () => {
  const y = (segundos, ultimoAnuncio, anuncioNaPausa = false) => intervaloDevido({ soNoClique: true, rodadas: 8, rodadasSessao: 5, segundos, ultimoAnuncio, anuncioNaPausa });
  assert.equal(y(100, 100 - FOLGA_ANUNCIO + 1), false);
  assert.equal(y(100, 100 - FOLGA_ANUNCIO), true);
  // o SDK pulou os pedidos de 60, 110 e 160 s (limite de ~180 s de relogio): o ultimo que apareceu foi em 0,
  // entao cada clique seguinte pede de novo, ate o SDK exibir
  for (const t of [60, 110, 160, 210]) assert.equal(y(t, 0), true, `pede de novo em ${t} s`);
  assert.equal(y(1000), true, 'nunca apareceu: pede');
  assert.equal(y(1000, 0, true), false, 'o premiado desta pausa ja apareceu');
});

test('chave: a contagem some (espera o "Jogar") so no portal que exige clique e com intervalo a pedir', () => {
  assert.equal(contagemChave({ soNoClique: true, devido: true }), 0);
  assert.equal(contagemChave({ soNoClique: true, devido: true, ensino: true }), 0);
  assert.equal(contagemChave({ soNoClique: true, devido: false }), CONTAGEM_CHAVE);
  assert.equal(contagemChave({ soNoClique: false, devido: true }), CONTAGEM_CHAVE, 'portal comum: a contagem segue igual');
  assert.equal(contagemChave({ soNoClique: false, devido: false, ensino: true }), CONTAGEM_ENSINO);
});
