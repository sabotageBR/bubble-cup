// Carrega a arte (WebP do Grok recortada em src/arte) com progresso, e prepara a peca derivada: o anel de
// gelo (o centro da perola congelada vazado, para pousar sobre qualquer cor). As perolas com desenho (arco-iris e
// pedra) sao separadas em corpo, que gira na queda, e brilho, que fica no alto. Mais a boca de cada canhao.

export const CORES_ARTE = ['perola-vermelho', 'perola-amarelo', 'perola-azul', 'perola-verde', 'perola-violeta', 'perola-laranja'];
export const SKINS_ARTE = ['baiacu', 'polvo', 'tartaruga', 'caranguejo', 'lula', 'lanterna', 'narval', 'foca', 'axolote'];
export const RIVAIS_ARTE = ['pingo', 'garra', 'mel', 'lulu', 'rabisco', 'tata', 'faisca', 'estrela', 'bigode', 'duda', 'sombra', 'tuba'];
export const FUNDOS = ['estadio', 'jardim', 'algas', 'navio', 'fossa'];

/** Arquivos que entram ja na primeira tela (o resto carrega em seguida, sem travar). */
const PRIMEIROS = [
  ...CORES_ARTE, 'perola-arco', 'perola-bomba', 'perola-pedra', 'perola-gelo', 'peixe-1', 'peixe-2', 'peixe-3',
  'brilho', 'respingo', 'bolha', 'concha', 'estrela', 'canhao-baiacu', 'rival-pingo', 'rival-mel', 'rival-garra',
];

/** @type {Record<string, HTMLImageElement|HTMLCanvasElement>} */
export const IMG = {};
/**
 * Boca de cada canhao (o "O" escuro do desenho), em fracao da largura e da altura do sprite: achada pela maior
 * bolha escura e redonda abaixo dos olhos (arte/recortes/canhoes-b) e conferida a olho; lula, foca e axolote
 * ajustados a mao. A perola da vez boia logo a frente desse ponto.
 */
export const BOCA = /** @type {Record<string, { x: number, y: number }>} */ ({
  baiacu: { x: 0.784, y: 0.533 }, polvo: { x: 0.707, y: 0.543 }, tartaruga: { x: 0.83, y: 0.475 },
  caranguejo: { x: 0.626, y: 0.596 }, lula: { x: 0.745, y: 0.615 }, lanterna: { x: 0.702, y: 0.68 },
  narval: { x: 0.823, y: 0.584 }, foca: { x: 0.8, y: 0.5 }, axolote: { x: 0.66, y: 0.556 },
});

/** @param {string} nome */
function carregar(nome) {
  return new Promise((ok) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { IMG[nome] = im; ok(true); };
    im.onerror = () => ok(false);
    im.src = `src/arte/${nome}.webp`;
  });
}

/** @param {boolean} retrato */
function listaFundos(retrato) {
  return FUNDOS.map((f) => `fundo-${f}-${retrato ? '9x16' : '16x9'}`);
}

/**
 * Carrega a primeira leva (com progresso) e devolve a promessa do resto.
 * @param {(f: number) => void} progresso
 * @param {boolean} retrato
 */
export async function carregarArte(progresso, retrato) {
  const primeira = [...PRIMEIROS, listaFundos(retrato)[0]];
  let feitos = 0;
  await Promise.all(primeira.map((n) => carregar(n).then(() => { feitos++; progresso(feitos / primeira.length); })));
  derivar();
  const resto = [
    ...listaFundos(retrato).slice(1), ...listaFundos(!retrato),
    ...SKINS_ARTE.map((s) => `canhao-${s}`), ...RIVAIS_ARTE.map((r) => `rival-${r}`),
    'trofeu-taca-bronze', 'trofeu-taca-prata', 'trofeu-taca-ouro', 'trofeu-taca-diamante', 'trofeu-taca-coral',
    'trofeu-medalha', 'trofeu-perola-grande', 'trofeu-ancora', 'trofeu-tridente',
    'emblema-bronze', 'emblema-prata', 'emblema-ouro', 'emblema-diamante', 'bau', 'mapa',
  ].filter((n) => !IMG[n]);
  const tudo = Promise.all(resto.map(carregar)).then(() => { derivar(); return true; });
  return { resto: tudo };
}

/** Anel de gelo (uma vez). */
function derivar() {
  const gelo = IMG['perola-gelo'];
  if (gelo && !IMG['anel-gelo']) {
    const c = document.createElement('canvas');
    c.width = gelo.width;
    c.height = gelo.height;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    g.drawImage(gelo, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.345, 0, Math.PI * 2);
    g.fill();
    IMG['anel-gelo'] = c;
  }
  if (IMG['perola-arco'] && !IMG['corpo-arco']) separar('arco');
  if (IMG['perola-pedra'] && !IMG['corpo-pedra']) separar('pedra');
  if (!IMG.veio) IMG.veio = fazerVeio();
}

/**
 * Separa uma perola em `corpo-<nome>` (sem reflexo e sem lado claro) e `brilho-<nome>` (a luz, que nao gira). Os dois
 * juntos, sem giro, dao a imagem original. @param {string} nome
 */
function separar(nome) {
  const im = IMG[`perola-${nome}`];
  const w = im.width;
  const h = im.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true }));
  g.drawImage(im, 0, 0);
  /** @type {ImageData} */
  let d;
  try { d = g.getImageData(0, 0, w, h); } catch { return; } // sem leitura: a perola gira inteira, como antes
  const a = d.data;
  const orig = new Uint8ClampedArray(a);
  const cx = w / 2;
  const cy = h / 2;
  const raio = Math.min(w, h) * 0.43; // a borda escura fica de fora
  // 1. o reflexo branco do arco-iris vira buraco e e preenchido de fora para dentro com as cores vizinhas
  if (nome === 'arco') {
    let falta = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (Math.hypot(x - cx, y - cy) < raio && Math.min(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]) > 112) {
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) falta[(y + v) * w + x + u] = 1;
      }
    }
    for (let volta = 0; volta < 24; volta++) {
      const novo = falta.slice();
      let resta = 0;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (!falta[i]) continue;
        const s = [0, 0, 0];
        let n = 0;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
          const q = i + v * w + u;
          if (falta[q]) continue;
          n++;
          for (let k = 0; k < 3; k++) s[k] += a[q * 4 + k];
        }
        if (!n) { resta++; continue; }
        for (let k = 0; k < 3; k++) a[i * 4 + k] = s[k] / n;
        novo[i] = 0;
      }
      falta = novo;
      if (!resta) break;
    }
  } else {
    // 2. a pedra tem um lado claro e um escuro: tira o plano de luz (minimos quadrados) e deixa so a textura
    let n = 0;
    let sL = 0;
    let sX = 0;
    let sY = 0;
    let sXX = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (Math.hypot(x - cx, y - cy) > raio) continue;
      const i = (y * w + x) * 4;
      const l = (a[i] + a[i + 1] + a[i + 2]) / 3;
      n++;
      sL += l;
      sX += l * (x - cx);
      sY += l * (y - cy);
      sXX += (x - cx) * (x - cx);
    }
    const m = sL / n;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const f = m / Math.max(m * 0.4, m + (sX / sXX) * (x - cx) + (sY / sXX) * (y - cy));
      for (let k = 0; k < 3; k++) a[i + k] = Math.min(255, a[i + k] * f);
    }
  }
  g.putImageData(d, 0, 0);
  // a luz e a diferenca: branco onde o original e mais claro que o corpo, preto onde e mais escuro
  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const e = /** @type {CanvasRenderingContext2D} */ (b.getContext('2d'));
  const o = e.createImageData(w, h);
  for (let i = 0; i < w * h * 4; i += 4) {
    if (orig[i + 3] < 200) continue;
    const l0 = (orig[i] + orig[i + 1] + orig[i + 2]) / 3;
    const l1 = (a[i] + a[i + 1] + a[i + 2]) / 3;
    const claro = l0 > l1;
    o.data[i] = o.data[i + 1] = o.data[i + 2] = claro ? 255 : 0;
    o.data[i + 3] = 255 * (claro ? (l0 - l1) / Math.max(1, 255 - l1) : (l1 - l0) / Math.max(1, l1));
  }
  e.putImageData(o, 0, 0);
  IMG[`corpo-${nome}`] = c;
  IMG[`brilho-${nome}`] = b;
}

/** O veio claro de nacar que aparece nas perolas lisas quando elas rolam: sem ele nao se ve que giram. */
function fazerVeio() {
  const c = document.createElement('canvas');
  c.width = c.height = 112;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.beginPath();
  g.arc(56, 56, 47, 0, Math.PI * 2);
  g.clip();
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  for (const [lw, al] of [[20, 0.1], [13, 0.12], [6, 0.14]]) {
    g.lineWidth = lw;
    g.globalAlpha = al;
    g.beginPath();
    g.moveTo(2, 74);
    g.bezierCurveTo(34, 98, 44, 20, 72, 34);
    g.bezierCurveTo(90, 42, 88, 66, 112, 58);
    g.stroke();
  }
  return c;
}

/** Fundo pelo nome e a orientacao (cai no que tiver). @param {string} nome @param {boolean} retrato */
export function fundo(nome, retrato) {
  return IMG[`fundo-${nome}-${retrato ? '9x16' : '16x9'}`] || IMG[`fundo-${nome}-${retrato ? '16x9' : '9x16'}`] || IMG['fundo-estadio-9x16'] || IMG['fundo-estadio-16x9'] || null;
}
