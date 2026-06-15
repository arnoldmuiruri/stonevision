"use client";
import { useRef, useEffect, useState, useCallback } from "react";

interface MaskEditorProps {
  imageUrl: string;
  maskUrl: string | null;
  onMaskChange: (maskUrl: string) => void;
}

type BrushMode = "add" | "erase";

export function MaskEditor({ imageUrl, maskUrl, onMaskChange }: MaskEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawing = useRef(false);
  const history = useRef<ImageData[]>([]);
  const [brushSize, setBrushSize] = useState(24);
  const [mode, setMode] = useState<BrushMode>("add");

  // Init: load image + mask onto canvases
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);

      // Init mask canvas
      const mc = document.createElement("canvas");
      mc.width = img.naturalWidth;
      mc.height = img.naturalHeight;
      maskRef.current = mc;

      if (maskUrl) {
        const mi = new Image();
        mi.crossOrigin = "anonymous";
        mi.onload = () => {
          mc.getContext("2d")!.drawImage(mi, 0, 0, mc.width, mc.height);
          drawOverlay(ctx, mc);
        };
        // Proxy Replicate URLs to add CORS headers for canvas use
        mi.src = maskUrl.includes("replicate")
          ? `/api/proxy?url=${encodeURIComponent(maskUrl)}`
          : maskUrl;
      }
    };
    img.src = imageUrl;
  }, [imageUrl, maskUrl]);

  const drawOverlay = (ctx: CanvasRenderingContext2D, mc: HTMLCanvasElement) => {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(img, 0, 0);

      // Build blue overlay clipped to mask shape — avoid putImageData which overwrites photo
      const off = document.createElement("canvas");
      off.width = mc.width;
      off.height = mc.height;
      const offCtx = off.getContext("2d")!;
      offCtx.fillStyle = "#3b82f6";
      offCtx.fillRect(0, 0, off.width, off.height);
      offCtx.globalCompositeOperation = "destination-in";
      offCtx.drawImage(mc, 0, 0);

      ctx.globalAlpha = 0.4;
      ctx.drawImage(off, 0, 0);
      ctx.globalAlpha = 1;
    };
    img.src = imageUrl;
  };

  const paint = useCallback(
    (x: number, y: number) => {
      const mc = maskRef.current;
      if (!mc) return;
      const mCtx = mc.getContext("2d")!;
      mCtx.globalCompositeOperation =
        mode === "add" ? "source-over" : "destination-out";
      mCtx.beginPath();
      mCtx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      mCtx.fillStyle = "white";
      mCtx.fill();

      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;
      drawOverlay(ctx, mc);
    },
    [mode, brushSize, imageUrl]
  );

  const getCoords = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    isDrawing.current = true;
    const mc = maskRef.current;
    if (mc) {
      history.current.push(mc.getContext("2d")!.getImageData(0, 0, mc.width, mc.height));
      if (history.current.length > 20) history.current.shift();
    }
    const coords = getCoords(e, canvasRef.current!);
    paint(coords.x, coords.y);
  };

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current) return;
    const coords = getCoords(e, canvasRef.current!);
    paint(coords.x, coords.y);
  };

  const handlePointerUp = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    const mc = maskRef.current;
    if (mc) onMaskChange(mc.toDataURL("image/png"));
  };

  const undo = () => {
    const mc = maskRef.current;
    if (!mc || !history.current.length) return;
    const prev = history.current.pop()!;
    mc.getContext("2d")!.putImageData(prev, 0, 0);
    const ctx = canvasRef.current!.getContext("2d")!;
    drawOverlay(ctx, mc);
    onMaskChange(mc.toDataURL("image/png"));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex rounded-lg overflow-hidden border border-stone-200">
          <button
            onClick={() => setMode("add")}
            className={`px-3 py-1.5 text-sm font-medium transition-colors ${mode === "add" ? "bg-blue-500 text-white" : "bg-white text-stone-600 hover:bg-stone-50"}`}
          >
            Add
          </button>
          <button
            onClick={() => setMode("erase")}
            className={`px-3 py-1.5 text-sm font-medium transition-colors ${mode === "erase" ? "bg-red-500 text-white" : "bg-white text-stone-600 hover:bg-stone-50"}`}
          >
            Erase
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm text-stone-600">
          Brush
          <input
            type="range"
            min={8}
            max={80}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-24"
          />
          <span className="w-6 text-right">{brushSize}</span>
        </label>
        <button
          onClick={undo}
          className="px-3 py-1.5 text-sm text-stone-600 border border-stone-200 rounded-lg hover:bg-stone-50"
        >
          Undo
        </button>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full rounded-xl cursor-crosshair touch-none"
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
      />
    </div>
  );
}
