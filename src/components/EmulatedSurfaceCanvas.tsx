import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { hasServerApiRuntime } from '../lib/archiveGuard';
import type { WikiThemeId } from '../types/wiki';

export type EmulatedSurfaceVariant = 'entry' | 'portal';

interface EmulatedSurfaceCanvasProps {
  variant: EmulatedSurfaceVariant;
  lang: string;
  theme?: WikiThemeId;
  retryLabel?: string;
  className?: string;
}

type RgbTriplet = readonly [number, number, number];

interface SurfaceThemeColors {
  paper: RgbTriplet;
  palette: readonly RgbTriplet[];
}

const THEME_SURFACE_COLORS: Record<WikiThemeId, SurfaceThemeColors> = {
  editorial: {
    paper: [248, 249, 250],
    palette: [
      [32, 33, 34],
      [84, 89, 93],
      [51, 102, 204],
      [216, 221, 227],
    ],
  },
  archival: {
    paper: [244, 239, 230],
    palette: [
      [28, 25, 23],
      [87, 83, 78],
      [30, 58, 138],
      [214, 204, 185],
    ],
  },
  slate: {
    paper: [237, 241, 245],
    palette: [
      [31, 41, 55],
      [75, 85, 99],
      [37, 87, 167],
      [203, 213, 225],
    ],
  },
  dark: {
    paper: [30, 34, 41],
    palette: [
      [230, 232, 235],
      [168, 176, 186],
      [115, 163, 255],
      [68, 76, 92],
    ],
  },
  win1: {
    paper: [255, 255, 255],
    palette: [
      [0, 0, 0],
      [31, 45, 45],
      [0, 0, 170],
      [111, 143, 143],
    ],
  },
  win31: {
    paper: [255, 255, 255],
    palette: [
      [0, 0, 0],
      [38, 38, 38],
      [0, 0, 128],
      [128, 128, 128],
    ],
  },
  win95: {
    paper: [255, 255, 255],
    palette: [
      [0, 0, 0],
      [34, 40, 40],
      [0, 0, 128],
      [128, 128, 128],
    ],
  },
  win98: {
    paper: [255, 255, 255],
    palette: [
      [11, 19, 32],
      [38, 50, 66],
      [10, 79, 153],
      [137, 150, 168],
    ],
  },
  winme: {
    paper: [255, 255, 255],
    palette: [
      [22, 22, 20],
      [47, 47, 43],
      [24, 71, 133],
      [154, 150, 140],
    ],
  },
  win2k: {
    paper: [255, 255, 255],
    palette: [
      [0, 0, 0],
      [41, 40, 37],
      [10, 36, 106],
      [140, 137, 130],
    ],
  },
  stardew: {
    paper: [255, 249, 232],
    palette: [
      [59, 35, 20],
      [99, 64, 41],
      [29, 116, 48],
      [201, 158, 99],
    ],
  },
  genshin: {
    paper: [252, 251, 250],
    palette: [
      [31, 38, 56],
      [74, 85, 110],
      [37, 111, 184],
      [181, 148, 82],
    ],
  },
  repo: {
    paper: [21, 26, 32],
    palette: [
      [219, 232, 224],
      [140, 166, 152],
      [74, 222, 128],
      [44, 58, 52],
    ],
  },
  halflife: {
    paper: [31, 33, 38],
    palette: [
      [237, 230, 218],
      [168, 160, 149],
      [255, 140, 26],
      [72, 66, 60],
    ],
  },
  mario: {
    paper: [255, 255, 255],
    palette: [
      [22, 34, 56],
      [56, 78, 108],
      [214, 40, 40],
      [21, 128, 61],
    ],
  },
};

interface DecodedSurfaceData {
  width: number;
  height: number;
  pixels: Uint8Array;
}

const lockedNodes = new WeakSet<object>();

function lockCanvasCaptureSurface(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): void {
  if (!lockedNodes.has(canvas)) {
    lockedNodes.add(canvas);
    const noopDataUrl = () => 'data:image/png;base64,';
    const noopBlob = (cb: BlobCallback) => {
      if (typeof cb === 'function') cb(null);
    };
    const noopStream = () => new MediaStream();

    try {
      Object.defineProperty(canvas, 'toDataURL', {
        value: noopDataUrl,
        writable: false,
        configurable: false,
      });
      Object.defineProperty(canvas, 'toBlob', {
        value: noopBlob,
        writable: false,
        configurable: false,
      });
      if ('captureStream' in canvas) {
        Object.defineProperty(canvas, 'captureStream', {
          value: noopStream,
          writable: false,
          configurable: false,
        });
      }
    } catch {
      // Ignore non-configurable runtime environments
    }
  }

  if (!lockedNodes.has(ctx)) {
    lockedNodes.add(ctx);
    const blankImageData = (
      _sx: number,
      _sy: number,
      sw: number,
      sh: number
    ) => new ImageData(Math.max(1, sw || 1), Math.max(1, sh || 1));

    try {
      Object.defineProperty(ctx, 'getImageData', {
        value: blankImageData,
        writable: false,
        configurable: false,
      });
    } catch {
      // Ignore non-configurable runtime environments
    }
  }
}

function decodeSurfacePayload(payload: ArrayBuffer): DecodedSurfaceData | null {
  if (payload.byteLength < 16) return null;
  const view = new DataView(payload);
  const raw = new Uint8Array(payload);

  // Magic header: 'MWEM'
  if (
    raw[0] !== 0x4d ||
    raw[1] !== 0x57 ||
    raw[2] !== 0x45 ||
    raw[3] !== 0x4d
  ) {
    return null;
  }

  const width = view.getUint16(4, true);
  const height = view.getUint16(6, true);
  if (width <= 0 || width > 2048 || height <= 0 || height > 4096) {
    return null;
  }

  const seed = raw.subarray(8, 16);
  const compLen = raw.length - 16;
  const unmasked = new Uint8Array(compLen);

  for (let i = 0; i < compLen; i += 1) {
    const keyByte = seed[i & 7] ^ ((i * 31 + seed[(i + 3) & 7]) & 0xff);
    unmasked[i] = raw[16 + i] ^ keyByte;
  }

  const totalPixels = width * height;
  const pixels = new Uint8Array(totalPixels);
  let src = 0;
  let dst = 0;

  while (src < unmasked.length && dst < totalPixels) {
    const header = unmasked[src];
    src += 1;
    if ((header & 0x80) !== 0) {
      const runLen = (header & 0x7f) + 1;
      if (src >= unmasked.length) break;
      const val = unmasked[src];
      src += 1;
      const end = Math.min(totalPixels, dst + runLen);
      pixels.fill(val, dst, end);
      dst = end;
    } else {
      const litLen = header + 1;
      const copyCount = Math.min(
        litLen,
        unmasked.length - src,
        totalPixels - dst
      );
      pixels.set(unmasked.subarray(src, src + copyCount), dst);
      src += litLen;
      dst += copyCount;
    }
  }

  return { width, height, pixels };
}

function blitSurface(
  surface: DecodedSurfaceData,
  canvas: HTMLCanvasElement,
  theme: WikiThemeId
): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) return false;

  const { width, height, pixels } = surface;
  const totalPixels = width * height;
  canvas.width = width;
  canvas.height = height;

  const imgData = ctx.createImageData(width, height);
  const rgba = imgData.data;

  const colors = THEME_SURFACE_COLORS[theme] ?? THEME_SURFACE_COLORS.editorial;
  const bgR = colors.paper[0];
  const bgG = colors.paper[1];
  const bgB = colors.paper[2];

  for (let i = 0; i < totalPixels; i += 1) {
    const b = pixels[i];
    const off = i * 4;
    const cov63 = b & 0x3f;

    if (cov63 === 0) {
      rgba[off] = bgR;
      rgba[off + 1] = bgG;
      rgba[off + 2] = bgB;
      rgba[off + 3] = 255;
      continue;
    }

    const pal = colors.palette[(b >> 6) & 0x03];
    const alpha = cov63 / 63;
    rgba[off] = Math.round(bgR + (pal[0] - bgR) * alpha);
    rgba[off + 1] = Math.round(bgG + (pal[1] - bgG) * alpha);
    rgba[off + 2] = Math.round(bgB + (pal[2] - bgB) * alpha);
    rgba[off + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  lockCanvasCaptureSurface(canvas, ctx);
  return true;
}

export function EmulatedSurfaceCanvas({
  variant,
  lang,
  theme = 'editorial',
  retryLabel = 'Recarregar',
  className = '',
}: EmulatedSurfaceCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const decodedRef = useRef<DecodedSurfaceData | null>(null);
  const themeRef = useRef<WikiThemeId>(theme);
  themeRef.current = theme;

  const [logicalWidth, setLogicalWidth] = useState<number>(640);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const updateWidth = (rawW: number) => {
      const clamped = Math.max(300, Math.min(720, Math.round(rawW)));
      setLogicalWidth((prev) => (Math.abs(prev - clamped) >= 16 ? clamped : prev));
    };

    updateWidth(el.getBoundingClientRect().width || 640);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => updateWidth(w), 120);
    });
    observer.observe(el);

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadSurface = async () => {
      setStatus('loading');
      try {
        const nonce = `${Date.now().toString(36)}-${reloadNonce}`;
        const normLang = (lang || 'PT').trim().toUpperCase();
        const staticLang =
          variant === 'portal'
            ? normLang === 'PT'
              ? 'PT'
              : 'EN'
            : ['PT', 'EN', 'ES', 'FR', 'DE', 'IT'].includes(normLang)
              ? normLang
              : 'PT';
        const bucketWidth = logicalWidth < 480 ? 360 : 672;
        const staticUrl = `/mwem/${variant}-${staticLang}-${bucketWidth}.mwem`;
        const primaryUrl = hasServerApiRuntime()
          ? `/api/emulated-surface?variant=${encodeURIComponent(
              variant
            )}&lang=${encodeURIComponent(lang)}&w=${logicalWidth}&n=${nonce}`
          : staticUrl;

        let res = await fetch(primaryUrl, {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
          signal: controller.signal,
        });

        if (!res.ok && primaryUrl !== staticUrl) {
          res = await fetch(staticUrl, {
            method: 'GET',
            cache: 'no-store',
            credentials: 'same-origin',
            signal: controller.signal,
          });
        }

        if (!res.ok) {
          throw new Error('Surface unavailable');
        }

        const buf = await res.arrayBuffer();
        if (!active || !canvasRef.current) return;

        const decoded = decodeSurfacePayload(buf);
        if (!decoded) {
          throw new Error('Surface decode failure');
        }
        decodedRef.current = decoded;

        const ok = blitSurface(decoded, canvasRef.current, themeRef.current);
        if (!ok) {
          throw new Error('Surface blit failure');
        }
        setStatus('ready');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (active) {
          setStatus('error');
        }
      }
    };

    void loadSurface();

    return () => {
      active = false;
      controller.abort();
    };
  }, [variant, lang, logicalWidth, reloadNonce]);

  useEffect(() => {
    if (status === 'ready' && decodedRef.current && canvasRef.current) {
      blitSurface(decodedRef.current, canvasRef.current, theme);
    }
  }, [theme, status]);

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] select-none overflow-hidden ${className}`}
    >
      {status === 'loading' && (
        <div className="p-6 sm:p-8 space-y-3" aria-hidden="true">
          <div className="h-5 w-64 bg-[var(--wiki-surface-hover)] animate-pulse" />
          <div className="h-3 w-48 bg-[var(--wiki-surface-hover)] animate-pulse" />
          <div className="h-px w-full bg-[var(--wiki-border)] my-4" />
          <div className="h-3.5 w-full bg-[var(--wiki-surface-hover)] animate-pulse" />
          <div className="h-3.5 w-11/12 bg-[var(--wiki-surface-hover)] animate-pulse" />
          <div className="h-3.5 w-4/5 bg-[var(--wiki-surface-hover)] animate-pulse" />
        </div>
      )}

      <canvas
        ref={canvasRef}
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        onCopy={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`w-full h-auto select-none pointer-events-none ${
          status === 'ready' ? 'block' : 'hidden'
        }`}
      />

      {status === 'error' && (
        <div className="p-6 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
