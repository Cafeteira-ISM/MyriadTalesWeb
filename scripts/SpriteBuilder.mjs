import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

/**
 * PALETA MESTRE MICRO PIXEL
 * Mantém a identidade visual, contraste e contornos consistentes para todo o jogo.
 */
export const MICRO_PIXEL_PALETTE = {
  // Transparência e Contornos Universais
  '.': [0, 0, 0, 0],              // Totalmente Transparente
  'K': [18, 16, 26, 255],          // Outline universal escuro e sólido (Dark Ink)
  'k': [32, 28, 44, 255],          // Outline secundário / Sombra profunda

  // Metais & Armaduras (Aço Frio)
  'W': [255, 255, 255, 255],       // Brilho máximo (Highlight puro)
  'H': [210, 225, 240, 255],       // Aço claro / Reflexo de lâmina
  'M': [135, 150, 175, 255],       // Aço intermediário
  'D': [65, 75, 95, 255],          // Aço sombra / Placa escura

  // Ouro & Bronze & Luz Quente
  'Y': [255, 224, 90, 255],        // Ouro highlight
  'G': [235, 175, 45, 255],        // Ouro base
  'g': [160, 105, 25, 255],        // Bronze / Ouro sombra

  // Couro & Madeira & Corda
  'L': [210, 155, 105, 255],       // Couro claro
  'S': [160, 100, 60, 255],        // Couro / Madeira base
  's': [100, 60, 35, 255],         // Couro sombra

  // Tons de Pele & Rostos
  'F': [255, 205, 160, 255],       // Pele clara
  'f': [215, 150, 110, 255],       // Pele sombra / Média
  'E': [40, 30, 45, 255],          // Olho / Detalhe facial

  // Rubro, Sangue, Capas & Plumas
  'P': [240, 80, 90, 255],         // Vermelho highlight
  'R': [185, 35, 45, 255],         // Vermelho carmesim base
  'r': [115, 20, 30, 255],         // Vermelho sombra profunda

  // Verde Natureza / Capuz / Veneno
  'Q': [115, 200, 75, 255],        // Verde claro / Arqueiro
  'V': [60, 140, 45, 255],         // Verde floresta base
  'v': [30, 80, 30, 255],          // Verde sombra

  // Arcano / Magia / Cosmos
  'A': [180, 130, 255, 255],       // Violeta arcano claro
  'C': [120, 60, 215, 255],        // Violeta arcano base
  'c': [65, 25, 125, 255]          // Violeta sombra
};

/**
 * Codificador PNG sem dependências externas (puro Node.js via zlib e buffers)
 */
function createPNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8);   // bit depth 8
  ihdrData.writeUInt8(6, 9);   // color type RGBA (6)
  ihdrData.writeUInt8(0, 10);  // compression 0
  ihdrData.writeUInt8(0, 11);  // filter 0
  ihdrData.writeUInt8(0, 12);  // interlace 0

  const ihdrChunk = makeChunk('IHDR', ihdrData);

  const scanlineLength = width * 4 + 1;
  const rawData = Buffer.alloc(height * scanlineLength);

  for (let y = 0; y < height; y++) {
    const rowStart = y * scanlineLength;
    rawData[rowStart] = 0; // Filter: None
    const srcRowStart = y * width * 4;
    rgbaBuffer.copy(rawData, rowStart + 1, srcRowStart, srcRowStart + width * 4);
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuf = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(crcData);

  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);

  return Buffer.concat([length, typeBuf, data, crcBuf]);
}

// Tabela e cálculo rápido de CRC32 para chunk de PNG
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xedb88320 ^ (c >>> 1);
    else c = c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Validador de integridade dos frames
 */
export function validateFrame(frameRows, expectedWidth, expectedHeight, frameIndex = 0) {
  if (frameRows.length !== expectedHeight) {
    throw new Error(`Frame ${frameIndex}: Altura esperada ${expectedHeight}, mas recebeu ${frameRows.length} linhas.`);
  }

  for (let y = 0; y < frameRows.length; y++) {
    const row = frameRows[y];
    if (row.length !== expectedWidth) {
      throw new Error(`Frame ${frameIndex}, Linha ${y}: Largura esperada ${expectedWidth}, mas recebeu ${row.length} colunas.`);
    }
  }

  return true;
}

/**
 * Construtor universal de spritesheets
 * Recebe o objeto de definição do sprite e compila o PNG final.
 */
export function buildSpritesheet(spriteDef, customPalette = {}) {
  const { id, frameWidth, frameHeight, frames } = spriteDef;
  const palette = { ...MICRO_PIXEL_PALETTE, ...customPalette };

  if (!frames || frames.length === 0) {
    throw new Error(`Nenhum frame fornecido para o sprite ${id}`);
  }

  // Validação
  frames.forEach((frame, idx) => validateFrame(frame, frameWidth, frameHeight, idx));

  const totalFrames = frames.length;
  const sheetWidth = frameWidth * totalFrames;
  const sheetHeight = frameHeight;
  const buffer = Buffer.alloc(sheetWidth * sheetHeight * 4);

  frames.forEach((frame, frameIdx) => {
    const xOffset = frameIdx * frameWidth;

    for (let y = 0; y < frameHeight; y++) {
      const row = frame[y];
      for (let x = 0; x < frameWidth; x++) {
        const char = row[x];
        const color = palette[char];

        if (!color) {
          throw new Error(`Caractere desconhecido na paleta: '${char}' em [Frame ${frameIdx}, Y=${y}, X=${x}]`);
        }

        const targetX = xOffset + x;
        const targetIdx = (y * sheetWidth + targetX) * 4;

        buffer[targetIdx + 0] = color[0];
        buffer[targetIdx + 1] = color[1];
        buffer[targetIdx + 2] = color[2];
        buffer[targetIdx + 3] = color[3];
      }
    }
  });

  const pngBuffer = createPNG(sheetWidth, sheetHeight, buffer);
  return {
    id,
    sheetWidth,
    sheetHeight,
    totalFrames,
    frameWidth,
    frameHeight,
    pngBuffer
  };
}

/**
 * Gera um visualizador HTML interativo para o spritesheet
 */
export function generateHTMLPreview(spriteDef, relativePngPath) {
  const { id, frameWidth, frameHeight, frames, animations = {} } = spriteDef;
  const totalFrames = frames.length;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Preview: ${id} (${frameWidth}x${frameHeight})</title>
  <style>
    body {
      background: #0d0e12;
      color: #e5e7eb;
      font-family: monospace;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 30px;
    }
    h1 { margin-bottom: 8px; color: #f43f5e; }
    .meta { color: #94a3b8; margin-bottom: 24px; font-size: 14px; }
    .viewport {
      background: #181920;
      border: 2px solid #334155;
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 20px;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    canvas {
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      background: repeating-conic-gradient(#1e222d 0% 25%, #161822 0% 50%) 50% / 16px 16px;
      border: 1px solid #475569;
    }
    .controls {
      display: flex;
      gap: 16px;
      align-items: center;
      margin-bottom: 24px;
    }
    button {
      background: #2563eb;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: bold;
    }
    button:hover { background: #1d4ed8; }
    .sheet-view {
      margin-top: 20px;
      text-align: center;
    }
    .sheet-img {
      image-rendering: pixelated;
      transform: scale(3);
      transform-origin: top center;
      margin-top: 15px;
      border: 1px solid #475569;
    }
  </style>
</head>
<body>
  <h1>${id.toUpperCase()} - MICRO PIXEL</h1>
  <div class="meta">Tamanho Frame: ${frameWidth}x${frameHeight} | Total: ${totalFrames} Frames</div>

  <div class="viewport">
    <canvas id="stage" width="${frameWidth * 8}" height="${frameHeight * 8}"></canvas>
  </div>

  <div class="controls">
    <button id="btnPlay">Pausar</button>
    <label>FPS: <input type="range" id="fpsSlider" min="1" max="30" value="8"> <span id="fpsVal">8</span></label>
    <label>Frame Atual: <span id="frameNum">0</span></label>
  </div>

  <div class="sheet-view">
    <p>Spritesheet Bruto:</p>
    <img src="${relativePngPath}" class="sheet-img" alt="${id}">
  </div>

  <script>
    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const img = new Image();
    img.src = "${relativePngPath}";

    const fw = ${frameWidth};
    const fh = ${frameHeight};
    const total = ${totalFrames};
    const scale = 8;

    let currentFrame = 0;
    let isPlaying = true;
    let fps = 8;
    let lastTime = 0;

    img.onload = () => {
      requestAnimationFrame(loop);
    };

    function loop(time) {
      if (isPlaying) {
        if (!lastTime) lastTime = time;
        const interval = 1000 / fps;
        if (time - lastTime >= interval) {
          currentFrame = (currentFrame + 1) % total;
          document.getElementById('frameNum').innerText = currentFrame + 1;
          lastTime = time;
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, currentFrame * fw, 0, fw, fh, 0, 0, fw * scale, fh * scale);
      requestAnimationFrame(loop);
    }

    document.getElementById('btnPlay').onclick = (e) => {
      isPlaying = !isPlaying;
      e.target.innerText = isPlaying ? 'Pausar' : 'Play';
    };

    document.getElementById('fpsSlider').oninput = (e) => {
      fps = parseInt(e.target.value);
      document.getElementById('fpsVal').innerText = fps;
    };
  </script>
</body>
</html>`;
}
