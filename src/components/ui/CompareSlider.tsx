"use client";
import { useRef, useState, useCallback } from "react";

interface CompareSliderProps {
  beforeUrl: string;
  afterCanvas: HTMLCanvasElement | null;
}

export function CompareSlider({ beforeUrl, afterCanvas }: CompareSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const dragging = useRef(false);

  const updatePosition = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setPosition(pct);
  }, []);

  const onMouseDown = () => { dragging.current = true; };
  const onMouseMove = (e: React.MouseEvent) => { if (dragging.current) updatePosition(e.clientX); };
  const onMouseUp = () => { dragging.current = false; };
  const onTouchMove = (e: React.TouchEvent) => updatePosition(e.touches[0].clientX);

  const afterSrc = afterCanvas?.toDataURL("image/jpeg", 0.92) ?? null;

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-xl select-none cursor-col-resize"
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onTouchMove={onTouchMove}
    >
      {/* After (rendered) — full width */}
      {afterSrc && (
        <img src={afterSrc} alt="After" className="w-full block" draggable={false} />
      )}

      {/* Before (original) — clipped to left side */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${position}%` }}
      >
        <img src={beforeUrl} alt="Before" className="w-full block absolute inset-0" draggable={false} style={{ width: containerRef.current?.offsetWidth ?? "100%" }} />
      </div>

      {/* Divider */}
      <div
        className="absolute inset-y-0 w-0.5 bg-white shadow-lg pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center">
          <svg className="w-4 h-4 text-stone-500" viewBox="0 0 16 16" fill="currentColor">
            <path d="M5 3l-3 5 3 5M11 3l3 5-3 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Labels */}
      <span className="absolute top-3 left-3 text-xs font-semibold text-white bg-black/40 rounded px-1.5 py-0.5 pointer-events-none">Before</span>
      <span className="absolute top-3 right-3 text-xs font-semibold text-white bg-black/40 rounded px-1.5 py-0.5 pointer-events-none">After</span>
    </div>
  );
}
