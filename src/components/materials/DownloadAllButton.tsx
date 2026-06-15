"use client";
import { useState } from "react";
import type { Material } from "@/types";

interface DownloadAllButtonProps {
  imageUrl: string;
  maskUrl: string | null;
  materials: Material[];
  patternScale: number;
}

// Proxy Replicate URLs through our server so canvas can use them cross-origin
function proxyUrl(url: string): string {
  if (url.startsWith("data:") || url.startsWith("/")) return url;
  try {
    const host = new URL(url).hostname;
    if (host.endsWith("replicate.delivery") || host.endsWith("replicate.com")) {
      return `/api/proxy?url=${encodeURIComponent(url)}`;
    }
  } catch { /* ignore */ }
  return url;
}

export function DownloadAllButton({
  imageUrl,
  maskUrl,
  materials,
  patternScale,
}: DownloadAllButtonProps) {
  const [status, setStatus] = useState<"idle" | "generating" | "done">("idle");
  const [progress, setProgress] = useState(0);

  const handleDownload = async () => {
    if (!maskUrl || materials.length === 0) return;
    const proxiedMaskUrl = proxyUrl(maskUrl);
    setStatus("generating");
    setProgress(0);

    const COLS = 2;
    const THUMB_W = 600;
    const THUMB_H = 450;
    const LABEL_H = 36;
    const PAD = 12;
    const ROWS = Math.ceil((materials.length + 1) / COLS); // +1 for original
    const totalW = COLS * (THUMB_W + PAD) + PAD;
    const totalH = ROWS * (THUMB_H + LABEL_H + PAD) + PAD;

    const sheet = document.createElement("canvas");
    sheet.width = totalW;
    sheet.height = totalH;
    const sheetCtx = sheet.getContext("2d")!;
    sheetCtx.fillStyle = "#f8f7f5";
    sheetCtx.fillRect(0, 0, totalW, totalH);

    const baseImg = await loadImage(imageUrl);

    const drawCell = async (
      label: string,
      textureUrl: string | null,
      index: number
    ) => {
      const col = index % COLS;
      const row = Math.floor(index / COLS);
      const x = PAD + col * (THUMB_W + PAD);
      const y = PAD + row * (THUMB_H + LABEL_H + PAD);

      // Render cell canvas
      const cell = document.createElement("canvas");
      cell.width = THUMB_W;
      cell.height = THUMB_H;
      const ctx = cell.getContext("2d")!;

      ctx.drawImage(baseImg, 0, 0, THUMB_W, THUMB_H);

      if (textureUrl && proxiedMaskUrl) {
        try {
          const [mask, texture] = await Promise.all([
            loadImage(proxiedMaskUrl),
            loadImage(textureUrl),
          ]);

          const tileSize = Math.round(256 * patternScale);
          const off = document.createElement("canvas");
          off.width = THUMB_W;
          off.height = THUMB_H;
          const offCtx = off.getContext("2d")!;
          const scaled = scaledCanvas(texture, tileSize);
          const pattern = offCtx.createPattern(scaled, "repeat");
          if (pattern) {
            offCtx.fillStyle = pattern;
            offCtx.fillRect(0, 0, THUMB_W, THUMB_H);
            offCtx.globalCompositeOperation = "destination-in";
            offCtx.drawImage(mask, 0, 0, THUMB_W, THUMB_H);

            ctx.globalCompositeOperation = "multiply";
            ctx.drawImage(off, 0, 0);
            ctx.globalAlpha = 0.3;
            ctx.globalCompositeOperation = "screen";
            ctx.drawImage(off, 0, 0);
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = "source-over";
          }
        } catch {
          // render without texture on error
        }
      }

      // Paste cell onto sheet
      sheetCtx.drawImage(cell, x, y, THUMB_W, THUMB_H);

      // Label
      sheetCtx.fillStyle = "#292524";
      sheetCtx.font = "bold 15px system-ui, sans-serif";
      sheetCtx.textAlign = "center";
      sheetCtx.fillText(label, x + THUMB_W / 2, y + THUMB_H + 22, THUMB_W - 16);
    };

    // Draw original first
    await drawCell("Original", null, 0);
    setProgress(1);

    for (let i = 0; i < materials.length; i++) {
      await drawCell(
        `${materials[i].name} · ${materials[i].category.charAt(0) + materials[i].category.slice(1).toLowerCase()}`,
        materials[i].textureUrl,
        i + 1
      );
      setProgress(i + 2);
    }

    // Download
    sheet.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "stonevision-all-options.png";
      a.click();
      URL.revokeObjectURL(a.href);
      setStatus("done");
      setTimeout(() => setStatus("idle"), 3000);
    }, "image/png");
  };

  const total = materials.length + 1;

  return (
    <button
      onClick={handleDownload}
      disabled={!maskUrl || status === "generating"}
      className="flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 bg-white text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors disabled:opacity-40"
    >
      {status === "generating" ? (
        <>
          <svg className="animate-spin h-4 w-4 text-stone-400" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {progress}/{total}
        </>
      ) : status === "done" ? (
        "Downloaded!"
      ) : (
        <>
          <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 1v9M4 7l4 4 4-4M2 12v1a2 2 0 002 2h8a2 2 0 002-2v-1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Download all options
        </>
      )}
    </button>
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed: ${src.slice(0, 60)}`));
    img.src = src;
  });
}

function scaledCanvas(img: HTMLImageElement, size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  c.getContext("2d")!.drawImage(img, 0, 0, size, size);
  return c;
}
