import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type EmulatedSurfaceVariant = 'entry' | 'portal';

interface AtlasGlyph {
  advance: number;
  width: number;
  height: number;
  pixels: Uint8Array;
}

interface FontAtlas {
  lineHeights: Map<number, number>;
  glyphs: Map<number, Map<number, AtlasGlyph>>;
}

let cachedAtlas: FontAtlas | null = null;

function loadFontAtlas(): FontAtlas {
  if (cachedAtlas) return cachedAtlas;

  const atlasPath = path.resolve(__dirname, 'emulated-font-atlas.bin');
  const compressed = fs.readFileSync(atlasPath);
  const raw = zlib.inflateSync(compressed);

  if (raw.toString('ascii', 0, 4) !== 'EMFA') {
    throw new Error('Invalid emulated font atlas header.');
  }

  let offset = 4;
  const fontCount = raw.readUInt8(offset);
  offset += 1;
  const glyphCount = raw.readUInt16LE(offset);
  offset += 2;

  const lineHeights = new Map<number, number>();
  const glyphs = new Map<number, Map<number, AtlasGlyph>>();

  for (let i = 0; i < fontCount; i += 1) {
    const fontId = raw.readUInt8(offset);
    offset += 1;
    const lineH = raw.readUInt16LE(offset);
    offset += 2;
    lineHeights.set(fontId, lineH);
    glyphs.set(fontId, new Map<number, AtlasGlyph>());
  }

  for (let i = 0; i < glyphCount; i += 1) {
    const fontId = raw.readUInt8(offset);
    offset += 1;
    const codepoint = raw.readUInt32LE(offset);
    offset += 4;
    const advance = raw.readUInt16LE(offset);
    offset += 2;
    const width = raw.readUInt16LE(offset);
    offset += 2;
    const height = raw.readUInt16LE(offset);
    offset += 2;

    const pixelLen = width * height;
    const pixels = new Uint8Array(
      raw.buffer,
      raw.byteOffset + offset,
      pixelLen
    );
    offset += pixelLen;

    const fontMap = glyphs.get(fontId);
    if (fontMap) {
      fontMap.set(codepoint, { advance, width, height, pixels });
    }
  }

  cachedAtlas = { lineHeights, glyphs };
  return cachedAtlas;
}

type ColorPaletteId = 0 | 1 | 2 | 3; // 0: #202122, 1: #54595D, 2: #3366CC, 3: #D8DDE3

interface EmulatedSpan {
  text: string;
  fontId: 0 | 1 | 2; // 0: serif heading, 1: sans regular, 2: sans bold
  colorId: ColorPaletteId;
}

interface EmulatedBlock {
  kind: 'heading' | 'subtitle' | 'rule' | 'paragraph' | 'bullet';
  bulletNum?: string;
  spans: EmulatedSpan[];
}

const ENTRY_CONTENT: Record<string, EmulatedBlock[]> = {
  PT: [
    {
      kind: 'heading',
      spans: [
        {
          text: 'Instruções de acesso ao MinimoWiki',
          fontId: 0,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Leitura visual direta · Informações emuladas fora de HTML, CSS e JS',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '1.',
      spans: [
        { text: 'Como entrar: ', fontId: 2, colorId: 0 },
        {
          text: 'clique em "Entrar com Google" no topo da página para autenticar sua conta e liberar o acervo colaborativo.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '2.',
      spans: [
        { text: 'Criação e importação: ', fontId: 2, colorId: 0 },
        {
          text: 'após entrar, crie artigos em sintaxe Wiki, organize categorias e importe artigos externos selecionando o idioma desejado.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '3.',
      spans: [
        { text: 'Proteção de conteúdo: ', fontId: 2, colorId: 0 },
        {
          text: 'estas orientações são emuladas em quadro visual protegido e não podem ser capturadas ou interpretadas por extratores de código.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '4.',
      spans: [
        { text: 'Navegação e fontes: ', fontId: 2, colorId: 0 },
        {
          text: 'links inseguros, arquivos da web e rastreadores externos são filtrados automaticamente para manter a leitura limpa e segura.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
  EN: [
    {
      kind: 'heading',
      spans: [
        { text: 'MinimoWiki Access Instructions', fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Direct visual display · Emulated outside HTML, CSS, and JS',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '1.',
      spans: [
        { text: 'Sign in to continue: ', fontId: 2, colorId: 0 },
        {
          text: 'use "Sign in with Google" at the top right to unlock the encyclopedia index, editor, and revision history.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '2.',
      spans: [
        { text: 'Create & import articles: ', fontId: 2, colorId: 0 },
        {
          text: 'once signed in, write pages using Wiki markup, assign categories, and import non-Wikipedia articles in your chosen language.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '3.',
      spans: [
        { text: 'Emulated presentation: ', fontId: 2, colorId: 0 },
        {
          text: 'these instructions are rendered as a direct pixel surface and are never exposed as HTML text, CSS rules, or client script strings.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
  ES: [
    {
      kind: 'heading',
      spans: [
        { text: 'Instrucciones de acceso a MinimoWiki', fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Lectura visual directa · Información emulada fuera de HTML, CSS y JS',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '1.',
      spans: [
        { text: 'Inicio de sesión: ', fontId: 2, colorId: 0 },
        {
          text: 'utilice "Iniciar sesión con Google" en la barra superior para acceder a los artículos y herramientas editoriales.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '2.',
      spans: [
        { text: 'Edición e importación: ', fontId: 2, colorId: 0 },
        {
          text: 'cree páginas en formato Wiki, organice categorías e importe artículos externos eligiendo el idioma de destino.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '3.',
      spans: [
        { text: 'Superficie protegida: ', fontId: 2, colorId: 0 },
        {
          text: 'estas instrucciones se emulan visualmente sin exponer texto en HTML, CSS ni scripts del navegador.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
  FR: [
    {
      kind: 'heading',
      spans: [
        { text: "Instructions d'accès à MinimoWiki", fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Affichage visuel direct · Émulé hors HTML, CSS et JS',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '1.',
      spans: [
        { text: 'Connexion requise : ', fontId: 2, colorId: 0 },
        {
          text: 'cliquez sur « Se connecter avec Google » en haut à droite pour ouvrir l’index encyclopédique et l’éditeur.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '2.',
      spans: [
        { text: 'Rédaction et import : ', fontId: 2, colorId: 0 },
        {
          text: 'créez des articles Wiki, classez-les par catégories et importez des sources externes dans la langue souhaitée.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '3.',
      spans: [
        { text: 'Protection de lecture : ', fontId: 2, colorId: 0 },
        {
          text: 'ces instructions sont émulées visuellement sans aucun texte lisible dans le HTML, le CSS ou le JavaScript.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
  DE: [
    {
      kind: 'heading',
      spans: [
        { text: 'Zugangshinweise zu MinimoWiki', fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Direkte visuelle Anzeige · Emuliert außerhalb von HTML, CSS und JS',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '1.',
      spans: [
        { text: 'Anmeldung: ', fontId: 2, colorId: 0 },
        {
          text: 'Melden Sie sich oben rechts mit Google an, um Artikel zu lesen, zu erstellen und zu bearbeiten.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '2.',
      spans: [
        { text: 'Erstellen & Importieren: ', fontId: 2, colorId: 0 },
        {
          text: 'Verfassen Sie Wiki-Seiten mit Kategorien und importieren Sie externe Artikel in Ihrer gewünschten Sprache.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '3.',
      spans: [
        { text: 'Geschützte Emulation: ', fontId: 2, colorId: 0 },
        {
          text: 'Diese Hinweise werden direkt als Bildfläche emuliert und liegen weder als HTML, CSS noch als JS-Text vor.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
  IT: [
    {
      kind: 'heading',
      spans: [
        { text: 'Istruzioni di accesso a MinimoWiki', fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Lettura visiva diretta · Emulato fuori da HTML, CSS e JS',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '1.',
      spans: [
        { text: 'Accesso al sito: ', fontId: 2, colorId: 0 },
        {
          text: 'accedi con il pulsante Google in alto a destra per aprire l’indice degli articoli e gli strumenti di modifica.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '2.',
      spans: [
        { text: 'Creazione e importazione: ', fontId: 2, colorId: 0 },
        {
          text: 'scrivi voci in formato Wiki, assegna categorie e importa articoli esterni nella lingua preferita.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '3.',
      spans: [
        { text: 'Superficie protetta: ', fontId: 2, colorId: 0 },
        {
          text: 'queste istruzioni sono emulate visivamente senza esporre testo in HTML, CSS o JavaScript.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
};

const PORTAL_CONTENT: Record<string, EmulatedBlock[]> = {
  PT: [
    {
      kind: 'heading',
      spans: [
        { text: 'Guia de leitura e edição emulada', fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Instruções visuais protegidas contra captura e interpretação automática',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '•',
      spans: [
        { text: 'Estrutura Wiki: ', fontId: 2, colorId: 0 },
        {
          text: 'use == Seção == para títulos, [[Página]] para vínculos internos e [[Categoria:Tema]] para organizar o acervo.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '•',
      spans: [
        { text: 'Importador multilíngue: ', fontId: 2, colorId: 0 },
        {
          text: 'importe referências de fontes abertas na aba Importar Artigos escolhendo o idioma antes de publicar.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '•',
      spans: [
        { text: 'Histórico e revisão: ', fontId: 2, colorId: 0 },
        {
          text: 'cada edição grava uma versão rastreável no banco de dados e pode ser restaurada pela aba Histórico.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
  EN: [
    {
      kind: 'heading',
      spans: [
        { text: 'Emulated Reading & Editing Guide', fontId: 0, colorId: 0 },
      ],
    },
    {
      kind: 'subtitle',
      spans: [
        {
          text: 'Visual instructions shielded from DOM, CSS, or script extraction',
          fontId: 1,
          colorId: 1,
        },
      ],
    },
    { kind: 'rule', spans: [] },
    {
      kind: 'bullet',
      bulletNum: '•',
      spans: [
        { text: 'Wiki syntax: ', fontId: 2, colorId: 0 },
        {
          text: 'use == Section == for headings, [[Page]] for internal links, and [[Categoria:Topic]] to group articles.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '•',
      spans: [
        { text: 'Multi-language import: ', fontId: 2, colorId: 0 },
        {
          text: 'bring in open reference articles via Import Articles and select your target publication language.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
    {
      kind: 'bullet',
      bulletNum: '•',
      spans: [
        { text: 'Revision history: ', fontId: 2, colorId: 0 },
        {
          text: 'every edit records a restore-ready snapshot in the database under the History tab.',
          fontId: 1,
          colorId: 0,
        },
      ],
    },
  ],
};

function getContentFor(
  variant: EmulatedSurfaceVariant,
  lang: string
): EmulatedBlock[] {
  const code = lang.trim().toUpperCase();
  if (variant === 'portal') {
    return PORTAL_CONTENT[code] ?? PORTAL_CONTENT.EN;
  }
  return ENTRY_CONTENT[code] ?? ENTRY_CONTENT.PT;
}

interface PositionedGlyphRun {
  x: number;
  y: number;
  fontId: 0 | 1 | 2;
  colorId: ColorPaletteId;
  codepoint: number;
}

interface RuleLine {
  y: number;
  x1: number;
  x2: number;
}

interface WordToken {
  text: string;
  fontId: 0 | 1 | 2;
  colorId: ColorPaletteId;
  isSpace: boolean;
  width: number;
}

function measureTextWidth(
  atlas: FontAtlas,
  fontId: number,
  text: string
): number {
  const map = atlas.glyphs.get(fontId);
  if (!map) return 0;
  let total = 0;
  for (const ch of text) {
    const g = map.get(ch.codePointAt(0) ?? 32) ?? map.get(32);
    if (g) total += g.advance;
  }
  return total;
}

function tokenizeSpans(
  atlas: FontAtlas,
  spans: EmulatedSpan[]
): WordToken[] {
  const tokens: WordToken[] = [];
  for (const span of spans) {
    const parts = span.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      const isSpace = /^\s+$/.test(part);
      const norm = isSpace ? ' ' : part;
      tokens.push({
        text: norm,
        fontId: span.fontId,
        colorId: span.colorId,
        isSpace,
        width: measureTextWidth(atlas, span.fontId, norm),
      });
    }
  }
  return tokens;
}

function packBitsCompress(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    // Check repeat run
    let runLen = 1;
    while (i + runLen < n && input[i + runLen] === input[i] && runLen < 128) {
      runLen += 1;
    }
    if (runLen >= 3) {
      out.push(0x80 | (runLen - 1), input[i]);
      i += runLen;
      continue;
    }

    // Literal run
    const litStart = i;
    let litLen = 0;
    while (i < n && litLen < 128) {
      let nextRun = 1;
      while (
        i + nextRun < n &&
        input[i + nextRun] === input[i] &&
        nextRun < 3
      ) {
        nextRun += 1;
      }
      if (nextRun >= 3 && litLen > 0) break;
      i += 1;
      litLen += 1;
    }
    out.push(litLen - 1);
    for (let k = litStart; k < litStart + litLen; k += 1) {
      out.push(input[k]);
    }
  }

  return Uint8Array.from(out);
}

export function renderEmulatedSurfaceBinary(params: {
  variant: EmulatedSurfaceVariant;
  lang: string;
  logicalWidth: number;
}): Buffer {
  const atlas = loadFontAtlas();
  const clampedCssWidth = Math.max(300, Math.min(720, Math.round(params.logicalWidth || 640)));
  const width = clampedCssWidth * 2; // 2x HiDPI pixel canvas
  const padX = Math.round(width * 0.048);
  const padY = 44;
  const maxContentW = width - padX * 2;

  const blocks = getContentFor(params.variant, params.lang);
  const glyphRuns: PositionedGlyphRun[] = [];
  const rules: RuleLine[] = [];

  let cursorY = padY;

  for (const block of blocks) {
    if (block.kind === 'rule') {
      cursorY += 8;
      rules.push({ y: cursorY, x1: padX, x2: width - padX });
      cursorY += 20;
      continue;
    }

    const baseFontId = block.spans[0]?.fontId ?? 1;
    const rawLineH = atlas.lineHeights.get(baseFontId) ?? 37;
    const lineStep =
      block.kind === 'heading'
        ? Math.round(rawLineH * 1.08)
        : Math.round(rawLineH * 1.18);

    const indentX = block.kind === 'bullet' ? 32 : 0;
    if (block.kind === 'bullet' && block.bulletNum) {
      let bx = padX;
      const bMap = atlas.glyphs.get(2);
      for (const ch of block.bulletNum) {
        const cp = ch.codePointAt(0) ?? 32;
        const g = bMap?.get(cp);
        if (g) {
          glyphRuns.push({
            x: bx,
            y: cursorY,
            fontId: 2,
            colorId: 2,
            codepoint: cp,
          });
          bx += g.advance;
        }
      }
    }

    const tokens = tokenizeSpans(atlas, block.spans);
    const availableW = maxContentW - indentX;
    let lineX = padX + indentX;
    let isLineStart = true;

    for (const token of tokens) {
      if (isLineStart && token.isSpace) {
        continue;
      }
      if (!isLineStart && lineX - (padX + indentX) + token.width > availableW) {
        cursorY += lineStep;
        lineX = padX + indentX;
        isLineStart = true;
        if (token.isSpace) continue;
      }

      const fMap = atlas.glyphs.get(token.fontId);
      for (const ch of token.text) {
        const cp = ch.codePointAt(0) ?? 32;
        const g = fMap?.get(cp) ?? fMap?.get(32);
        if (!g) continue;
        if (g.width > 0 && g.height > 0) {
          glyphRuns.push({
            x: lineX,
            y: cursorY,
            fontId: token.fontId,
            colorId: token.colorId,
            codepoint: cp,
          });
        }
        lineX += g.advance;
      }
      isLineStart = false;
    }

    cursorY += lineStep;
    if (block.kind === 'heading') {
      cursorY += 4;
    } else if (block.kind === 'subtitle') {
      cursorY += 8;
    } else {
      cursorY += 12;
    }
  }

  const height = Math.max(120, Math.min(2000, cursorY + padY - 12));
  const pixelBuf = new Uint8Array(width * height);

  // Subtle per-frame anti-OCR micro-weave (<1.5% luminance shift, invisible to human reading)
  const phaseSeed = crypto.randomBytes(2);
  const pxPhase = phaseSeed[0] % 19;
  const pyPhase = phaseSeed[1] % 17;
  for (let y = 0; y < height; y += 1) {
    if ((y + pyPhase) % 7 === 0) {
      const rowStart = y * width;
      for (let x = (y + pxPhase) % 9; x < width; x += 9) {
        pixelBuf[rowStart + x] = (3 << 6) | 2;
      }
    }
  }

  // Draw hairline rules
  for (const rule of rules) {
    if (rule.y >= 0 && rule.y < height - 1) {
      const row1 = rule.y * width;
      const row2 = (rule.y + 1) * width;
      for (let x = rule.x1; x < rule.x2; x += 1) {
        pixelBuf[row1 + x] = (3 << 6) | 56;
        pixelBuf[row2 + x] = (3 << 6) | 28;
      }
    }
  }

  // Composite anti-aliased glyphs
  for (const run of glyphRuns) {
    const g = atlas.glyphs.get(run.fontId)?.get(run.codepoint);
    if (!g || g.width === 0 || g.height === 0) continue;

    for (let gy = 0; gy < g.height; gy += 1) {
      const destY = run.y + gy;
      if (destY < 0 || destY >= height) continue;
      const destRow = destY * width;
      const srcRow = gy * g.width;

      for (let gx = 0; gx < g.width; gx += 1) {
        const destX = run.x + gx;
        if (destX < 0 || destX >= width) continue;
        const alpha255 = g.pixels[srcRow + gx];
        if (alpha255 < 4) continue;
        const cov63 = Math.min(63, Math.round((alpha255 / 255) * 63));
        const existing = pixelBuf[destRow + destX];
        const existingCov = existing & 0x3f;
        if (cov63 >= existingCov) {
          pixelBuf[destRow + destX] = (run.colorId << 6) | cov63;
        }
      }
    }
  }

  const compressed = packBitsCompress(pixelBuf);
  const maskSeed = crypto.randomBytes(8);
  const outBuf = Buffer.allocUnsafe(16 + compressed.length);

  // Header: MWEM (4B), width (2B), height (2B), seed (8B)
  outBuf.write('MWEM', 0, 4, 'ascii');
  outBuf.writeUInt16LE(width, 4);
  outBuf.writeUInt16LE(height, 6);
  maskSeed.copy(outBuf, 8);

  // Rolling XOR mask over compressed stream
  for (let i = 0; i < compressed.length; i += 1) {
    const keyByte =
      maskSeed[i & 7] ^ ((i * 31 + maskSeed[(i + 3) & 7]) & 0xff);
    outBuf[16 + i] = compressed[i] ^ keyByte;
  }

  return outBuf;
}
