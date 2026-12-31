// A luz do recife: o fundo com um veu nas laterais (assado uma vez por mundo e tamanho), os raios de sol que
// balancam atras do tabuleiro, a teia de luz da agua na areia e no painel, e a sombra macia de cada perola.
// Tudo que se move e macio e lento (6 a 9 px por segundo): a luz vai numa camada com metade do tamanho, e fundo,
// vidro do painel e luz ficam prontos numa tela so, refeita 20 vezes por segundo; nos outros quadros e uma copia.
// Nada disso passa por cima das perolas (a cor delas e o jogo). Aparelho lento fica so com a teia na areia.
import { cada, posicao, LARG, R } from '../jogo/grade.js';

/** @param {number} w @param {number} h */
export function novaTela(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
/** @param {HTMLCanvasElement} c */
export const ctx2d = (c) => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
const limita = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));

// ------------------------------------------------------------------ ritmo do aparelho
/** Aparelho lento: abaixo de ~42 quadros por segundo por 2,5 s seguidos. Fica assim ate o fim da sessao. */
export const ritmo = { lento: false, media: 1 / 60, ruim: 0 };
/** @param {number} [dt] tempo entre dois quadros */
export function medirRitmo(dt) {
  if (ritmo.lento || !dt || dt >= 0.1) return; // 0,1 e o teto do laco: volta de aba escondida
  ritmo.media += (dt - ritmo.media) * 0.05;
  ritmo.ruim = ritmo.media > 1 / 42 ? ritmo.ruim + dt : 0;
  if (ritmo.ruim > 2.5) ritmo.lento = true;
}

// ------------------------------------------------------------------ fundo
/**
 * O que muda em cada mundo: forca do veu, dos raios e da teia, e onde a areia comeca (fracao da altura da
 * imagem). Na fossa nao chega sol.
 * @type {Record<string, { veu: number, raios: number, teia: number, areia: number }>}
 */
const MUNDO = {
  estadio: { veu: 0.28, raios: 1, teia: 1, areia: 0.81 },
  jardim: { veu: 0.28, raios: 1, teia: 1, areia: 0.81 },
  algas: { veu: 0.26, raios: 1, teia: 1, areia: 0.8 },
  navio: { veu: 0.2, raios: 1, teia: 1, areia: 0.86 },
  fossa: { veu: 0.12, raios: 0, teia: 0.4, areia: 0.8 },
};
const mundo = (/** @type {string} */ nome) => MUNDO[nome] || MUNDO.estadio;

/** Onde a imagem cai para cobrir a tela. @param {any} im @param {number} W @param {number} H */
function cobrir(im, W, H) {
  const s = Math.max(W / im.width, H / im.height);
  return { x: (W - im.width * s) / 2, y: (H - im.height * s) / 2, w: im.width * s, h: im.height * s };
}

/** @type {HTMLCanvasElement|null} */
let telaFundo = null;
let chaveFundo = '';
/** @type {any} a imagem assada: enquanto a do mundo nao carrega, vem outra no lugar */
let imFundo = null;
/** @type {HTMLCanvasElement|null} */
let veu = null;
/** Veu de 0 no centro a 1 nas laterais, mais leve no alto (o sol continua aceso). */
function fazerVeu() {
  const c = novaTela(48, 48);
  const g = ctx2d(c);
  const d = g.createImageData(48, 48);
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const l = limita((Math.abs(x / 47 - 0.5) * 2 - 0.3) / 0.7);
      const o = (y * 48 + x) * 4;
      d.data[o] = 6; d.data[o + 1] = 26; d.data[o + 2] = 70;
      d.data[o + 3] = 255 * l * l * (3 - 2 * l) * (0.35 + 0.65 * limita(y / 30));
    }
  }
  g.putImageData(d, 0, 0);
  return c;
}

/**
 * A imagem do mundo cobrindo a tela, com o veu: assada uma vez.
 * @param {number} w @param {number} h px @param {string} nome @param {HTMLImageElement|HTMLCanvasElement} im
 * @param {boolean} comVeu
 */
function fundoPronto(w, h, nome, im, comVeu) {
  const chave = `${nome}|${w}|${h}|${comVeu}`;
  if (telaFundo && chave === chaveFundo && im === imFundo) return telaFundo;
  if (!telaFundo) telaFundo = novaTela(w, h);
  telaFundo.width = w;
  telaFundo.height = h;
  chaveFundo = chave;
  imFundo = im;
  const e = ctx2d(telaFundo);
  e.imageSmoothingQuality = 'high';
  const r = cobrir(im, w, h);
  e.drawImage(im, r.x, r.y, r.w, r.h);
  if (comVeu) {
    if (!veu) veu = fazerVeu();
    e.globalAlpha = mundo(nome).veu;
    e.drawImage(veu, 0, 0, w, h);
  }
  return telaFundo;
}

/** @type {HTMLCanvasElement|null} */
let telaCena = null;
let chaveCena = '';
/** @type {any} */
let imCena = null;
let tCena = 0;
/** Acima disto (px) a cena e pintada menor e esticada: a imagem do mundo tem 1280x720. */
const PX_CENA = 4e6;

/**
 * @typedef {{ x: number, y: number, w: number, h: number, r: number, opaco: number,
 *   vidro: (g: CanvasRenderingContext2D) => void, borda: (g: CanvasRenderingContext2D) => void }} Painel
 */
/**
 * O cenario: fundo, vidro do painel, luz da agua e borda do painel, cobrindo a tela.
 * @param {CanvasRenderingContext2D} g @param {number} W @param {number} H @param {string} nome o mundo
 * @param {HTMLImageElement|HTMLCanvasElement} im @param {number} t @param {Painel|null} painel sem ele, e um menu
 */
export function pintarCenario(g, W, H, nome, im, t, painel) {
  const f = Math.min(1, Math.sqrt(PX_CENA / (g.canvas.width * g.canvas.height)));
  const w = Math.round(g.canvas.width * f);
  const h = Math.round(g.canvas.height * f);
  const chave = `${nome}|${w}|${h}|${painel ? `${painel.x}|${painel.y}|${painel.w}` : ''}`;
  const passo = ritmo.lento ? 0.12 : 0.048;
  if (!telaCena || chave !== chaveCena || im !== imCena || t < tCena || t - tCena >= passo) {
    if (!telaCena) telaCena = novaTela(w, h);
    if (telaCena.width !== w || telaCena.height !== h) { telaCena.width = w; telaCena.height = h; }
    chaveCena = chave;
    imCena = im;
    tCena = t;
    const e = ctx2d(telaCena);
    e.setTransform(1, 0, 0, 1, 0, 0);
    e.drawImage(fundoPronto(w, h, nome, im, !!painel), 0, 0);
    e.setTransform(w / W, 0, 0, h / H, 0, 0);
    if (painel) painel.vidro(e);
    luzDaAgua(e, W, H, nome, im, t, painel);
    if (painel) painel.borda(e);
  }
  g.drawImage(telaCena, 0, 0, W, H);
}

// ------------------------------------------------------------------ raios e teia
/**
 * A teia de luz de fundo de piscina: 128x128, emenda dos quatro lados. Celulas sorteadas numa grade que da a
 * volta; a luz fica na divisa entre elas. @param {number} s0 semente @param {number} n celulas por lado
 */
function teia(s0, n) {
  const L = 128;
  const c = novaTela(L, L);
  const g = ctx2d(c);
  const d = g.createImageData(L, L);
  const TAU = Math.PI * 2;
  const sorte = (/** @type {number} */ v) => { const s = Math.sin(v * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const px = [];
  const py = [];
  for (let i = 0; i < n * n; i++) {
    px.push(0.14 + 0.72 * sorte(s0 + i * 1.7));
    py.push(0.14 + 0.72 * sorte(s0 + 90 + i * 2.3));
  }
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const u = (x / L) * TAU;
      const v = (y / L) * TAU;
      const X = (x / L) * n + 0.16 * Math.sin(v * 2 + s0) + 0.08 * Math.sin(u * 3 + v);
      const Y = (y / L) * n + 0.16 * Math.sin(u * 2 - s0) + 0.08 * Math.sin(v * 3 - u);
      const cx = Math.floor(X);
      const cy = Math.floor(Y);
      let d1 = 9;
      let d2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const k = (((cy + j) % n + n) % n) * n + (((cx + i) % n + n) % n);
        const q = Math.hypot(cx + i + px[k] - X, cy + j + py[k] - Y);
        if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q;
      }
      const l = limita(1 - (d2 - d1) / 0.34);
      const o = (y * L + x) * 4;
      d.data[o] = 236; d.data[o + 1] = 255; d.data[o + 2] = 240;
      d.data[o + 3] = 255 * (0.75 * l * l * l + 0.25 * l);
    }
  }
  g.putImageData(d, 0, 0);
  return c;
}

/** Um raio de sol: claro no alto, some embaixo, sem borda dos lados. */
function raio() {
  const c = novaTela(64, 128);
  const g = ctx2d(c);
  const d = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++) {
    const f = y / 127;
    const alto = limita(f / 0.3) * Math.pow(1 - f, 1.1);
    for (let x = 0; x < 64; x++) {
      const l = 1 - Math.abs(x / 63 - 0.5) * 2;
      const o = (y * 64 + x) * 4;
      d.data[o] = 255; d.data[o + 1] = 246; d.data[o + 2] = 205;
      d.data[o + 3] = 255 * alto * l * l * (3 - 2 * l);
    }
  }
  g.putImageData(d, 0, 0);
  return c;
}

/** Os tres raios: angulo (rad, a partir da vertical), largura no pe, periodo (s) e fase. */
const RAIOS = [
  { a: -0.1, l: 0.3, p: 7, f: 0 },
  { a: 0.2, l: 0.36, p: 9, f: 2.1 },
  { a: 0.52, l: 0.42, p: 11, f: 4 },
];
const K = 0.5;
/** @type {{ camada: HTMLCanvasElement, areia: HTMLCanvasElement, raio: HTMLCanvasElement, t1: CanvasPattern, t2: CanvasPattern }|null} */
let L0 = null;
function pecas() {
  if (!L0) {
    const camada = novaTela(1, 1);
    const e = ctx2d(camada);
    L0 = {
      camada, areia: novaTela(1, 1), raio: raio(),
      t1: /** @type {CanvasPattern} */ (e.createPattern(teia(1.7, 4), 'repeat')),
      t2: /** @type {CanvasPattern} */ (e.createPattern(teia(6.4, 3), 'repeat')),
    };
  }
  return L0;
}
/** @param {HTMLCanvasElement} c @param {number} w @param {number} h */
function medida(c, w, h) {
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else ctx2d(c).clearRect(0, 0, w, h);
}

/**
 * Os dois ladrilhos da teia, um para cada lado: a soma abre e fecha. O caminho ja tem de estar no contexto `e`.
 * @param {CanvasRenderingContext2D} e @param {number} t @param {number} forca @param {number} sx @param {number} sy
 */
function encherDeTeia(e, t, forca, sx, sy) {
  const p = pecas();
  const m = new DOMMatrix([sx * K, 0, 0, sy * K, ((t * 6) % (128 * sx)) * K, 0]);
  p.t1.setTransform(m);
  p.t2.setTransform(new DOMMatrix([sx * 1.25 * K, 0, 0, sy * 1.25 * K, -((t * 9) % (160 * sx)) * K, 20 * sy * K]));
  e.globalAlpha = forca;
  e.fillStyle = p.t1;
  e.fill();
  e.fillStyle = p.t2;
  e.fill();
}

/**
 * A luz que se move, por cima do fundo e do painel e por baixo de tudo o que e do jogo.
 * @param {CanvasRenderingContext2D} g @param {number} W @param {number} H @param {string} nome @param {any} im o fundo
 * @param {number} t @param {Painel|null} painel
 */
function luzDaAgua(g, W, H, nome, im, t, painel) {
  if (typeof DOMMatrix === 'undefined') return;
  const M = mundo(nome);
  const p = pecas();
  const r = cobrir(im, W, H);
  const yA = Math.max(0, Math.floor(r.y + r.h * M.areia));
  const w = Math.ceil(W * K);
  // a areia, com perspectiva (achatada) e entrando aos poucos
  const hA = Math.ceil((H - yA) * K);
  if (hA > 1) {
    medida(p.areia, w, hA);
    const a = ctx2d(p.areia);
    a.globalCompositeOperation = 'source-over';
    a.beginPath();
    a.rect(0, 0, w, hA);
    encherDeTeia(a, t, 0.17 * M.teia, 1.1, 0.5);
    a.globalAlpha = 1;
    a.globalCompositeOperation = 'destination-in';
    const gr = a.createLinearGradient(0, 0, 0, hA);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.45, 'rgba(0,0,0,1)');
    a.fillStyle = gr;
    a.fillRect(0, 0, w, hA);
  }
  g.save();
  g.globalCompositeOperation = 'lighter';
  if (ritmo.lento) {
    if (hA > 1) g.drawImage(p.areia, 0, yA, W, H - yA);
    g.restore();
    return;
  }
  const h = Math.ceil(H * K);
  medida(p.camada, w, h);
  const e = ctx2d(p.camada);
  e.globalCompositeOperation = 'source-over';
  if (M.raios > 0) {
    // saem do sol da imagem (alto, a esquerda)
    const cx = (r.x + r.w * 0.27) * K;
    const comp = H * 1.05 * K;
    for (const q of RAIOS) {
      const f = 0.5 + 0.5 * Math.sin((t / q.p) * Math.PI * 2 + q.f);
      e.globalAlpha = (0.08 + 0.12 * f) * M.raios;
      e.setTransform(1, 0, 0, 1, Math.max(0, cx), -H * 0.03 * K);
      e.rotate(-q.a - 0.03 * Math.sin((t / (q.p * 1.7)) * Math.PI * 2 + q.f));
      const lg = q.l * Math.min(W, H) * K;
      e.drawImage(p.raio, -lg / 2, 0, lg, comp);
    }
    e.setTransform(1, 0, 0, 1, 0, 0);
  }
  if (painel) {
    e.beginPath();
    caminho(e, painel.x * K, painel.y * K, painel.w * K, painel.h * K, painel.r * K);
    // o vidro do painel fica na frente dos raios: tapa deles o que tapa do fundo
    e.globalAlpha = painel.opaco;
    e.globalCompositeOperation = 'destination-out';
    e.fillStyle = '#000';
    e.fill();
    e.globalCompositeOperation = 'source-over';
    encherDeTeia(e, t, 0.1 * M.teia, 1.5, 1.5);
  }
  e.globalAlpha = 1;
  e.globalCompositeOperation = 'lighter';
  if (hA > 1) e.drawImage(p.areia, 0, yA * K);
  g.drawImage(p.camada, 0, 0, W, H);
  g.restore();
}

/** Retangulo de canto redondo no caminho atual. @param {CanvasRenderingContext2D} g */
function caminho(g, x, y, w, h, r) {
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// ------------------------------------------------------------------ sombra das perolas
/** @type {HTMLCanvasElement|null} */
let mancha = null;
/** Sombra macia de uma perola centrada em (X, Y). @param {CanvasRenderingContext2D} g @param {number} d diametro */
export function sombra(g, X, Y, d) {
  if (!mancha) {
    mancha = novaTela(64, 64);
    const e = ctx2d(mancha);
    const gr = e.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(3, 14, 38, 0.62)');
    gr.addColorStop(0.72, 'rgba(3, 14, 38, 0.56)');
    gr.addColorStop(0.86, 'rgba(3, 14, 38, 0.26)');
    gr.addColorStop(1, 'rgba(3, 14, 38, 0)');
    e.fillStyle = gr;
    e.fillRect(0, 0, 64, 64);
  }
  const s = d * 1.2;
  g.drawImage(mancha, X + d * 0.08 - s / 2, Y + d * 0.09 - s / 2, s, s);
}

/** @type {HTMLCanvasElement|null} */
let telaSombras = null;
let chaveSombras = 0;
/**
 * As sombras das perolas paradas, numa camada refeita so quando a grade muda.
 * @param {CanvasRenderingContext2D} g @param {import('../jogo/grade.js').Grade} grade
 * @param {number} ox @param {number} oy canto do tabuleiro (px) @param {number} k px por unidade @param {number} d
 */
export function sombrasDaGrade(g, grade, ox, oy, k, d) {
  let h = 2166136261;
  let baixo = 0;
  cada(grade, (_p, r, c) => {
    const q = posicao(grade, r, c);
    h = Math.imul(h ^ ((q.x * 4) | 0) ^ (r << 10), 16777619);
    if (q.y > baixo) baixo = q.y;
  });
  if (!baixo) return;
  h = Math.imul(h ^ Math.round(k * 64), 16777619) >>> 0;
  const w = Math.ceil((LARG + 1) * k);
  if (!telaSombras || h !== chaveSombras) {
    chaveSombras = h;
    if (!telaSombras) telaSombras = novaTela(1, 1);
    medida(telaSombras, w, Math.ceil((baixo + 2 * R) * k));
    const e = ctx2d(telaSombras);
    cada(grade, (_p, r, c) => {
      const q = posicao(grade, r, c);
      sombra(e, (q.x + 0.5) * k, q.y * k, d);
    });
  }
  g.drawImage(telaSombras, ox - 0.5 * k, oy);
}
