import { NextRequest, NextResponse } from "next/server";
import { compressImage } from "@/lib/image/compress";

const MAX_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/heic", "image/heif"];

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "File exceeds 15 MB limit" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const compressed = await compressImage(buffer);

  // Return as base64 data URL — works in both dev and prod, no storage needed.
  // Replicate accepts data URIs directly as image input.
  const base64 = compressed.toString("base64");
  const url = `data:image/jpeg;base64,${base64}`;

  return NextResponse.json({ url, key: null });
}
