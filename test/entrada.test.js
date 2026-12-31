// [kit multiportal] Pointer Events no document (core/entrada.js): no iframe girado do iPhone (portal com o jogo
// "landscape", aparelho em pe) o Safari so entrega o toque ao jogo que escuta no document; no window ele nao chega.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEntrada, alvoDoPonteiro } from '../src/core/entrada.js';

/** window e document falsos (EventTarget); devolve o que o jogo recebeu. */
function montar() {
  const janela = Object.assign(new EventTarget(), { focus() {} });
  const doc = new EventTarget();
  Object.defineProperty(globalThis, 'window', { value: janela, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true, writable: true });
  /** @type {string[]} */
  const recebido = [];
  let gestos = 0;
  /** @param {EventTarget} alvo @param {string} tipo @param {number} id @param {number} x */
  const disparar = (alvo, tipo, id, x) => {
    const e = new Event(tipo);
    for (const [k, v] of Object.entries({ pointerId: id, clientX: x, clientY: 7, pointerType: 'touch' })) Object.defineProperty(e, k, { value: v });
    alvo.dispatchEvent(e);
  };
  return { janela, doc, recebido, disparar, ganchos: {
    primeiroGesto: () => { gestos++; },
    ponteiro: (/** @type {string} */ fase, /** @type {number} */ x) => recebido.push(`${fase}:${x}`),
    tecla: () => {},
  }, get gestos() { return gestos; } };
}

test('criarEntrada(window) escuta os Pointer Events no document (o toque do iframe girado chega la)', () => {
  const m = montar();
  criarEntrada(/** @type {any} */ (m.janela), m.ganchos);
  m.disparar(m.doc, 'pointerdown', 1, 10);
  m.disparar(m.doc, 'pointermove', 1, 20);
  m.disparar(m.doc, 'pointerup', 1, 30);
  assert.deepEqual(m.recebido, ['baixo:10', 'mover:20', 'cima:30']);
  assert.equal(m.gestos, 1);
  // nada de ponteiro no window: la o toque do iframe girado nao chega, e o evento nao pode valer duas vezes
  m.disparar(m.janela, 'pointerdown', 2, 40);
  assert.equal(m.recebido.length, 3);
});

test('alvoDoPonteiro: o window vira o document; um elemento fica como esta', () => {
  const m = montar();
  assert.equal(alvoDoPonteiro(/** @type {any} */ (m.janela)), m.doc);
  const el = new EventTarget();
  assert.equal(alvoDoPonteiro(/** @type {any} */ (el)), el);
  criarEntrada(/** @type {any} */ (el), m.ganchos);
  m.disparar(el, 'pointerdown', 1, 5);
  m.disparar(el, 'pointerup', 1, 6);
  assert.deepEqual(m.recebido, ['baixo:5', 'cima:6']);
});
