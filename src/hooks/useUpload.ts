"use client";
import { useState, useCallback } from "react";

export type UploadStatus = "idle" | "uploading" | "done" | "error";

export function useUpload() {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(async (file: File): Promise<string | null> => {
    setStatus("uploading");
    setError(null);
    setPreviewUrl(URL.createObjectURL(file));

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Upload failed");
      }
      const { url } = await res.json();
      setUploadedUrl(url);
      setStatus("done");
      return url as string;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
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
