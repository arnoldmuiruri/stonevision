import { NextRequest, NextResponse } from "next/server";
import { segmentationProvider } from "@/lib/providers/replicate";
import { z } from "zod";
import { readFile } from "fs/promises";
import { join } from "path";

const bodySchema = z.object({
  imageUrl: z.string().url(),
  pointX: z.number().min(0).max(1).optional(),
  pointY: z.number().min(0).max(1).optional(),
});

async function resolveImageInput(imageUrl: string): Promise<string> {
  const url = new URL(imageUrl);
  // Local dev: Replicate can't reach localhost — convert to base64 data URI
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    const filePath = join(process.cwd(), "public", url.pathname);
    const buffer = await readFile(filePath);
    const base64 = buffer.toString("base64");
    return `data:image/jpeg;base64,${base64}`;
  }
  return imageUrl;
}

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
    const imageInput = await resolveImageInput(imageUrl);
    const point = pointX !== undefined && pointY !== undefined
      ? { x: pointX, y: pointY }
      : undefined;
    const result = await segmentationProvider.segment(imageInput, point);
    console.log("[segment] maskUrl:", String(result.maskUrl).slice(0, 80));
    return NextResponse.json(result);
  } catch (err) {
    console.error("[segment] error:", err);
    return NextResponse.json(
      { error: "Segmentation failed", fallback: true },
      { status: 500 }
    );
  }
}
