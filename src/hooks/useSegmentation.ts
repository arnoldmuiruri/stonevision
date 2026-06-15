"use client";
import { useState, useCallback } from "react";
import type { SegmentationResult } from "@/types";

export type SegmentStatus = "idle" | "running" | "done" | "error" | "fallback";

export function useSegmentation() {
  const [status, setStatus] = useState<SegmentStatus>("idle");
  const [result, setResult] = useState<SegmentationResult | null>(null);

  const segment = useCallback(async (imageUrl: string, point?: { x: number; y: number }) => {
    setStatus("running");
    setResult(null);

    try {
      const res = await fetch("/api/segment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl, pointX: point?.x, pointY: point?.y }),
      });
      const data: SegmentationResult = await res.json();

      if (!res.ok || data.fallback) {
        setStatus("fallback");
        setResult(null);
        return;
      }

      setResult(data);
      setStatus("done");
    } catch {
      setStatus("fallback");
    }
  }, []);

  const reset = useCallback(() => {
    setStatus("idle");
    setResult(null);
  }, []);

  return { status, result, segment, reset };
}
