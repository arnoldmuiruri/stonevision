import { NextRequest, NextResponse } from "next/server";
import { segmentationProvider } from "@/lib/providers/replicate";
import { z } from "zod";

// Accept both https:// URLs and data: URIs (base64-encoded uploads)
const imageUrlSchema = z.string().refine(
  (v) => v.startsWith("data:image/") || /^https?:\/\//.test(v),
  "Must be an http(s) URL or data: URI"
);

const bodySchema = z.object({
  imageUrl: imageUrlSchema,
  pointX: z.number().min(0).max(1).optional(),
  pointY: z.number().min(0).max(1).optional(),
});

export async function POST(req: NextRequest) {
  if (!process.env.REPLICATE_API_TOKEN) {
    return NextResponse.json({ fallback: true }, { status: 500 });
  }

  const body = await req.json();
  const parsed = bodySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { imageUrl, pointX, pointY } = parsed.data;

  try {
    const imageInput = imageUrl; // already a data URI or public https URL
    const point = pointX !== undefined && pointY !== undefined
      ? { x: pointX, y: pointY }
      : undefined;
    const result = await segmentationProvider.segment(imageInput, point);
    console.log("[segment] maskUrl:", String(result.maskUrl).slice(0, 80));
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error
      ? `${err.name}: ${err.message}\n${err.stack?.slice(0, 300)}`
      : String(err);
    console.error("[segment] error:", msg);
    return NextResponse.json(
      { error: msg.slice(0, 200), fallback: true },
      { status: 500 }
    );
  }
}
