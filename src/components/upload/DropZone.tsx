"use client";
import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import type { UploadStatus } from "@/hooks/useUpload";

interface DropZoneProps {
  onFile: (file: File) => void;
  status: UploadStatus;
}

const ACCEPT = {
  "image/jpeg": [],
  "image/png": [],
  "image/heic": [],
  "image/heif": [],
};

export function DropZone({ onFile, status }: DropZoneProps) {
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted[0]) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPT,
    maxSize: 15 * 1024 * 1024,
    multiple: false,
    disabled: status === "uploading",
  });

  return (
    <div
      {...getRootProps()}
      className={[
        "flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-12 transition-colors cursor-pointer select-none",
        isDragActive
          ? "border-stone-500 bg-stone-50"
          : "border-stone-300 hover:border-stone-400 hover:bg-stone-50",
        status === "uploading" ? "opacity-60 cursor-not-allowed" : "",
      ].join(" ")}
    >
      <input {...getInputProps()} />
      <UploadIcon />
      <div className="text-center">
        <p className="text-base font-medium text-stone-700">
          {isDragActive ? "Drop your photo here" : "Upload a kitchen or bathroom photo"}
        </p>
        <p className="mt-1 text-sm text-stone-400">
          JPEG, PNG, or HEIC · up to 15 MB
        </p>
      </div>
      {status === "uploading" && (
        <p className="text-sm text-stone-500 animate-pulse">Uploading…</p>
      )}
    </div>
  );
}

function UploadIcon() {
  return (
    <svg
      className="h-12 w-12 text-stone-300"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
      />
    </svg>
  );
}
