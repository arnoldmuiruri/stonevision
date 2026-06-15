import { NextRequest, NextResponse } from "next/server";
import { compressImage } from "@/lib/image/compress";
import { nanoid } from "nanoid";
import { writeFile } from "fs/promises";
import { join } from "path";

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
  const filename = `${nanoid()}.jpg`;

  // Vercel Blob in production
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`uploads/${filename}`, compressed, {
      access: "public",
      contentType: "image/jpeg",
    });
    return NextResponse.json({ url: blob.url, key: blob.pathname });
  }

  // Local dev fallback
  const dest = join(process.cwd(), "public", "uploads", filename);
  await writeFile(dest, compressed);
  const url = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/uploads/${filename}`;
  return NextResponse.json({ url, key: `uploads/${filename}` });
}
