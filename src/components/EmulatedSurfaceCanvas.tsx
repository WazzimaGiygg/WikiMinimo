import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { hasServerApiRuntime } from '../lib/archiveGuard';

export type EmulatedSurfaceVariant = 'entry' | 'portal';

interface EmulatedSurfaceCanvasProps {
  variant: EmulatedSurfaceVariant;
  lang: string;
  retryLabel?: string;
  className?: string;
}

const PAPER_RGB: readonly [number, number, number] = [248, 249, 250];

const PALETTE_RGB: readonly (readonly [number, number, number])[] = [
  [32, 33, 34],    // 0: #202122
  [84, 89, 93],    // 1: #54595D
  [51, 102, 204],  // 2: #3366CC
  [216, 221, 227], // 3: #D8DDE3
];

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

function decodeAndBlitSurface(
  payload: ArrayBuffer,
  canvas: HTMLCanvasElement
): boolean {
  if (payload.byteLength < 16) return false;
  const view = new DataView(payload);
  const raw = new Uint8Array(payload);

  // Magic header: 'MWEM'
  if (
    raw[0] !== 0x4d ||
    raw[1] !== 0x57 ||
    raw[2] !== 0x45 ||
    raw[3] !== 0x4d
  ) {
    return false;
  }

  const width = view.getUint16(4, true);
  const height = view.getUint16(6, true);
  if (width <= 0 || width > 2048 || height <= 0 || height > 4096) {
    return false;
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

  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) return false;

  canvas.width = width;
  canvas.height = height;

  const imgData = ctx.createImageData(width, height);
  const rgba = imgData.data;

  const bgR = PAPER_RGB[0];
  const bgG = PAPER_RGB[1];
  const bgB = PAPER_RGB[2];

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

    const pal = PALETTE_RGB[(b >> 6) & 0x03];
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
  retryLabel = 'Recarregar',
  className = '',
}: EmulatedSurfaceCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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

        const ok = decodeAndBlitSurface(buf, canvasRef.current);
        if (!ok) {
          throw new Error('Surface decode failure');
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

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`border border-[#EAECF0] bg-[#F8F9FA] select-none overflow-hidden ${className}`}
    >
      {status === 'loading' && (
        <div className="p-6 sm:p-8 space-y-3" aria-hidden="true">
          <div className="h-5 w-64 bg-[#EAECF0] animate-pulse" />
          <div className="h-3 w-48 bg-[#EAECF0]/80 animate-pulse" />
          <div className="h-px w-full bg-[#EAECF0] my-4" />
          <div className="h-3.5 w-full bg-[#EAECF0]/70 animate-pulse" />
          <div className="h-3.5 w-11/12 bg-[#EAECF0]/70 animate-pulse" />
          <div className="h-3.5 w-4/5 bg-[#EAECF0]/70 animate-pulse" />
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
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0]/40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
