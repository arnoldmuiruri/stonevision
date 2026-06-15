import Replicate from "replicate";
import type { SegmentationProvider, SegmentationResult } from "./segmentation";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
  useFileOutput: false,
});

// meta/sam-2 — point-guided mode returns 1-3 masks at the clicked location.
// Auto mode (points_per_side) returns many masks; point mode is faster + more accurate.
const SAM2_MODEL = "meta/sam-2:fe97b453a6455861e3bac769b441ca1f1086110da7466dbb65cf1eecfd60dc83";

export class ReplicateSegmentationProvider implements SegmentationProvider {
  async segment(imageInput: string, point?: { x: number; y: number }): Promise<SegmentationResult> {
    let input: Record<string, unknown>;

    if (point) {
      // Point-guided: SAM2 returns the mask(s) at the clicked pixel — no analysis needed.
      // input_points expects [[x_fraction, y_fraction]] (0..1 range or pixel coords?)
      // The meta/sam-2 model accepts normalised 0-1 coords for input_points.
      input = {
        image: imageInput,
        input_points: [[point.x, point.y]],
        input_labels: [1], // 1 = foreground
        multimask_output: false, // return single best mask
      };
    } else {
      // Fallback auto mode when no point provided
      input = {
        image: imageInput,
        points_per_side: 32,
        pred_iou_thresh: 0.5,
        stability_score_thresh: 0.7,
        use_m2m: false,
      };
    }

    const output = await replicate.run(SAM2_MODEL, { input }) as Record<string, unknown>;
    console.log("[replicate] output keys:", JSON.stringify(Object.keys(output ?? {})));

    // Point-guided mode: output may be a single mask URL string or { mask, ... }
    // Auto mode: { combined_mask, individual_masks: string[] }
    let maskUrl: string | null = null;

    if (point) {
      // Point-guided output formats vary by version:
      // - string (URL)
      // - { mask: string }
      // - { masks: string[], scores: number[] }
      // - array of strings
      if (typeof output === "string") {
        maskUrl = output;
      } else if (Array.isArray(output)) {
        maskUrl = (output as string[])[0] ?? null;
      } else {
        maskUrl =
          (output?.mask as string) ??
          (output?.masks as string[])?.[0] ??
          (output?.combined_mask as string) ??
          (output?.individual_masks as string[])?.[0] ??
          null;
      }
    } else {
      // Auto mode — pick best mask by size heuristic (no sharp needed)
      const maskUrls: string[] = (output?.individual_masks as string[]) ?? [];
      if (maskUrls.length === 0) throw new Error("SAM2 returned no masks");
      maskUrl = await pickBestMaskBySize(maskUrls);
    }

    if (!maskUrl) throw new Error("SAM2 returned no usable mask");

    console.log("[replicate] selected mask:", maskUrl.slice(maskUrl.lastIndexOf("/") + 1));
    return { maskUrl, maskData: [], confidence: 1 };
  }
}

// Lightweight heuristic: pick the mask with the largest file size that's
// not too big (< 85% image coverage). File size correlates with number of
// white pixels — no image decoding needed.
async function pickBestMaskBySize(urls: string[]): Promise<string> {
  const sized = await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { method: "HEAD" });
        return { url, size: Number(res.headers.get("content-length") ?? 0) };
      } catch {
        return { url, size: 0 };
      }
    })
  );

  const sorted = sized.filter((s) => s.size > 0).sort((a, b) => b.size - a.size);
  if (sorted.length === 0) return urls[0];

  const maxSize = sorted[0].size;
  // Skip masks that are too large (likely the full-image background)
  const filtered = sorted.filter((s) => s.size < maxSize * 0.85);
  return (filtered[0] ?? sorted[0]).url;
}

export const segmentationProvider: SegmentationProvider =
  new ReplicateSegmentationProvider();
