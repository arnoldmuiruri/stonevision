import type { MaterialModel } from "@/generated/prisma/models/Material";
import type { LeadModel } from "@/generated/prisma/models/Lead";
import type { TenantModel } from "@/generated/prisma/models/Tenant";

export type Material = MaterialModel;
export type Lead = LeadModel;
export type Tenant = TenantModel;

export interface SegmentationResult {
  maskUrl: string;
  maskData: number[][];
  confidence: number;
  fallback?: boolean;
}

export interface RenderState {
  originalImageUrl: string;
  maskData: number[][] | null;
  selectedMaterial: Material | null;
  patternScale: number;
}

export interface UploadState {
  file: File | null;
  previewUrl: string | null;
  uploadedUrl: string | null;
  status: "idle" | "uploading" | "done" | "error";
}
