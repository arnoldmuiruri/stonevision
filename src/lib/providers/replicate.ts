import Replicate from "replicate";
import type { SegmentationProvider, SegmentationResult } from "./segmentation";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
  useFileOutput: false, // return plain URL strings, not FileOutput wrapper objects
});

// meta/sam-2 — lower thresholds to capture large flat surfaces (countertops)
// Output: { combined_mask: string, individual_masks: string[] }
const SAM2_MODEL = "meta/sam-2:fe97b453a6455861e3bac769b441ca1f1086110da7466dbb65cf1eecfd60dc83";

export class ReplicateSegmentationProvider implements SegmentationProvider {
  async segment(imageInput: string, point?: { x: number; y: number }): Promise<SegmentationResult> {
    const output = await replicate.run(SAM2_MODEL, {
      input: {
        image: imageInput,
        points_per_side: 32,
        pred_iou_thresh: 0.5,
        stability_score_thresh: 0.7,
        use_m2m: false,
      },
    }) as Record<string, unknown>;

    console.log("[replicate] output keys:", Object.keys(output ?? {}));

    // meta/sam-2 returns { combined_mask, individual_masks }
    const maskUrls: string[] = (output?.individual_masks as string[]) ?? [];

    if (!maskUrls || maskUrls.length === 0) {
      throw new Error("SAM2 returned no masks");
    }

    const best = await pickBestMask(maskUrls, point);
    console.log(`[replicate] selected: ${best.slice(best.lastIndexOf("/") + 1)}`);

    return {
      maskUrl: best,
      maskData: [],
      confidence: 1,
    };
  }
}

const THUMB = 64;

async function pickBestMask(
  urls: string[],
  point?: { x: number; y: number }
): Promise<string> {
  try {
    const { default: sharp } = await import("sharp");

    // Phase 1: HEAD all masks to get file sizes (fast, no body download)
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

    // Take top 20 candidates by file size (larger = more white pixels = bigger mask)
    const candidates = sized
      .filter((s) => s.size > 0)
      .sort((a, b) => b.size - a.size)
      .slice(0, 20)
      .map((s) => s.url);

    console.log(`[masks] total=${urls.length} candidates=${candidates.length}`);

    // Phase 2: Download candidates at 64x64 for analysis
    const analyses = await Promise.all(
      candidates.map(async (url) => {
        try {
          const res = await fetch(url);
          const buf = Buffer.from(await res.arrayBuffer());
          const { data } = await sharp(buf)
            .resize(THUMB, THUMB, { fit: "fill" })
            .greyscale()
            .raw()
            .toBuffer({ resolveWithObject: true });

          let white = 0;
          let lowerWhite = 0;
          for (let i = 0; i < data.length; i++) {
            if (data[i] > 128) {
              white++;
              const row = Math.floor(i / THUMB);
              if (row >= THUMB * 0.45) lowerWhite++;
            }
          }

          const total = THUMB * THUMB;
          const coverage = white / total;
          const lowerRatio = white > 0 ? lowerWhite / white : 0;

          // Does this mask contain the clicked point?
          let hasPoint = false;
          if (point) {
            const px = Math.floor(point.x * THUMB);
            const py = Math.floor(point.y * THUMB);
            const idx = py * THUMB + px;
            hasPoint = idx >= 0 && idx < data.length && data[idx] > 128;
          }

          const idx = url.match(/mask_(\d+)/)?.[1] ?? "?";
          console.log(
            `[mask ${idx}] cov=${(coverage * 100).toFixed(1)}% lower=${(lowerRatio * 100).toFixed(0)}% hasPoint=${hasPoint}`
          );
          return { url, coverage, lowerRatio, hasPoint };
        } catch {
          return { url, coverage: 0, lowerRatio: 0, hasPoint: false };
        }
      })
    );

    // Strategy 1: if user clicked a point, find masks containing that pixel
    if (point) {
      const withPoint = analyses.filter((a) => a.hasPoint);
      console.log(`[masks] point=(${point.x.toFixed(2)},${point.y.toFixed(2)}) masks-with-point=${withPoint.length}`);

      if (withPoint.length > 0) {
        // Among masks containing the point, prefer:
        // - Coverage < 85% (not the entire image background)
        // - Most white pixels in lower half (countertops sit low)
        const scored = withPoint
          .filter((a) => a.coverage < 0.85)
          .map((a) => ({
            ...a,
            score: a.coverage * (0.3 + 0.7 * a.lowerRatio),
          }))
          .sort((a, b) => b.score - a.score);

        if (scored.length > 0) {
          console.log(`[masks] winner (point-guided): ${scored[0].url.match(/mask_(\d+)/)?.[1]}`);
          return scored[0].url;
        }
        // All containing masks cover full image — return the first one anyway
        return withPoint[0].url;
      }
    }

    // Strategy 2: heuristic — 10-80% coverage, concentrated in lower half
    const heuristic = analyses
      .filter((a) => a.coverage >= 0.10 && a.coverage <= 0.80)
      .map((a) => ({ ...a, score: a.coverage * (0.3 + 0.7 * a.lowerRatio) }))
      .sort((a, b) => b.score - a.score);

    if (heuristic.length > 0) {
      console.log(`[masks] winner (heuristic): mask_${heuristic[0].url.match(/mask_(\d+)/)?.[1]}`);
      return heuristic[0].url;
    }

    // Fallback: largest mask under 85%
    const fallback = analyses
      .filter((a) => a.coverage < 0.85)
      .sort((a, b) => b.coverage - a.coverage);
    return fallback.length > 0 ? fallback[0].url : urls[0];
  } catch {
    return urls[0];
  }
}

export const segmentationProvider: SegmentationProvider =
  new ReplicateSegmentationProvider();
