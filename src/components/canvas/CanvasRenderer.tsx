"use client";
import { useEffect, useRef, useCallback } from "react";
import type { Material } from "@/types";

interface CanvasRendererProps {
  imageUrl: string;
  maskUrl: string | null;
  material: Material | null;
  patternScale: number;
  onReady?: (canvas: HTMLCanvasElement) => void;
}

export function CanvasRenderer({
  imageUrl,
  maskUrl,
  material,
  patternScale,
  onReady,
}: CanvasRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const render = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Load base image
    const img = await loadImage(imageUrl);
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);

    if (!maskUrl || !material) {
      onReady?.(canvas);
      return;
    }

    const proxiedMask = maskUrl.includes("replicate")
      ? `/api/proxy?url=${encodeURIComponent(maskUrl)}`
      : maskUrl;

    // Load mask as alpha channel
    const mask = await loadImage(proxiedMask);
    const texture = await loadImage(material.textureUrl);

    // Draw texture tiled over mask region
    const offscreen = document.createElement("canvas");
    offscreen.width = canvas.width;
    offscreen.height = canvas.height;
    const offCtx = offscreen.getContext("2d")!;

    // Tile texture
    const tileSize = Math.round(512 * patternScale);
    const pattern = offCtx.createPattern(
      scaledTexture(texture, tileSize),
      "repeat"
    );
    if (!pattern) return;
    offCtx.fillStyle = pattern;
    offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

    // Mask the texture layer
    offCtx.globalCompositeOperation = "destination-in";
    offCtx.drawImage(mask, 0, 0, offscreen.width, offscreen.height);

    // Blend: multiply to preserve lighting
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(offscreen, 0, 0);

    // Restore alpha
    ctx.globalCompositeOperation = "source-over";

    // Darken pass to recover saturation
    const satOffscreen = document.createElement("canvas");
    satOffscreen.width = canvas.width;
    satOffscreen.height = canvas.height;
    const satCtx = satOffscreen.getContext("2d")!;
    satCtx.fillStyle = pattern;
    satCtx.fillRect(0, 0, satOffscreen.width, satOffscreen.height);
    satCtx.globalCompositeOperation = "destination-in";
    satCtx.drawImage(mask, 0, 0, satOffscreen.width, satOffscreen.height);

    ctx.globalAlpha = 0.35;
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(satOffscreen, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    onReady?.(canvas);
  }, [imageUrl, maskUrl, material, patternScale, onReady]);

  useEffect(() => {
    render().catch((err) => console.error("[CanvasRenderer] render error:", err));
  }, [render]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-contain rounded-xl"
    />
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src?.slice(0, 80)}`));
    img.src = src;
  });
}

function scaledTexture(img: HTMLImageElement, size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  c.getContext("2d")!.drawImage(img, 0, 0, size, size);
  return c;
}
