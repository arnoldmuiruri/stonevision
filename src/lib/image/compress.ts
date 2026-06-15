import sharp from "sharp";

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export async function compressImage(
  input: Buffer,
  options: CompressOptions = {}
): Promise<Buffer> {
  const { maxWidth = 2048, maxHeight = 2048, quality = 85 } = options;

  return sharp(input)
    .rotate() // auto EXIF orientation
    .resize(maxWidth, maxHeight, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
}

export async function getImageDimensions(
  input: Buffer
): Promise<{ width: number; height: number }> {
  const meta = await sharp(input).metadata();
  return { width: meta.width ?? 0, height: meta.height ?? 0 };
}
