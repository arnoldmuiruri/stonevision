import { NextRequest, NextResponse } from "next/server";
import { compressImage } from "@/lib/image/compress";
import { uploadToR2 } from "@/lib/storage/r2";
import { nanoid } from "nanoid";
import { writeFile } from "fs/promises";
import { join } from "path";

const MAX_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/heic", "image/heif"];
const IS_LOCAL_DEV = !process.env.R2_ACCESS_KEY_ID;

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

  if (IS_LOCAL_DEV) {
    const dest = join(process.cwd(), "public", "uploads", filename);
    await writeFile(dest, compressed);
    const url = `${process.env.NEXT_PUBLIC_APP_URL}/uploads/${filename}`;
    return NextResponse.json({ url, key: `uploads/${filename}` });
  }

  const key = `uploads/${filename}`;
  const url = await uploadToR2(key, compressed, "image/jpeg");
  return NextResponse.json({ url, key });
}
