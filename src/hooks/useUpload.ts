"use client";
import { useState, useCallback } from "react";

export type UploadStatus = "idle" | "uploading" | "done" | "error";

const MAX_SIDE = 1920;
const JPEG_QUALITY = 0.85;

// Resize and compress entirely in the browser using Canvas.
// Returns a data URL (data:image/jpeg;base64,...) so no server round-trip is needed.
async function compressClientSide(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;

  let w = width;
  let h = height;
  if (w > MAX_SIDE || h > MAX_SIDE) {
    const ratio = Math.min(MAX_SIDE / w, MAX_SIDE / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error("Canvas toBlob failed")); return; }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      },
      "image/jpeg",
      JPEG_QUALITY
    );
  });
}

export function useUpload() {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(async (file: File): Promise<string | null> => {
    setStatus("uploading");
    setError(null);
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const dataUrl = await compressClientSide(file);
      setUploadedUrl(dataUrl);
      setStatus("done");
      return dataUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process image");
      setStatus("error");
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setStatus("idle");
    setUploadedUrl(null);
    setPreviewUrl(null);
    setError(null);
  }, [previewUrl]);

  return { status, uploadedUrl, previewUrl, error, upload, reset };
}
