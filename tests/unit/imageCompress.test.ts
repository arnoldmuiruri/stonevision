import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { compressImage, getImageDimensions } from "@/lib/image/compress";

// Create a minimal 1x1 JPEG buffer for testing
async function makeTestJpeg(): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  return sharp({
    create: { width: 200, height: 150, channels: 3, background: { r: 128, g: 64, b: 32 } },
  })
    .jpeg()
    .toBuffer();
}

describe("compressImage", () => {
  it("returns a buffer", async () => {
    const input = await makeTestJpeg();
    const out = await compressImage(input);
    expect(out).toBeInstanceOf(Buffer);
    expect(out.length).toBeGreaterThan(0);
  });

  it("does not upscale images smaller than maxWidth", async () => {
    const input = await makeTestJpeg();
    const { width: inW } = await getImageDimensions(input);
    const out = await compressImage(input, { maxWidth: 1000 });
    const { width: outW } = await getImageDimensions(out);
    expect(outW).toBeLessThanOrEqual(inW);
  });

  it("resizes images exceeding maxWidth", async () => {
    const sharp = (await import("sharp")).default;
    const big = await sharp({
      create: { width: 4000, height: 3000, channels: 3, background: { r: 200, g: 200, b: 200 } },
    })
      .jpeg()
      .toBuffer();

    const out = await compressImage(big, { maxWidth: 800 });
    const { width } = await getImageDimensions(out);
    expect(width).toBeLessThanOrEqual(800);
  });
});

describe("getImageDimensions", () => {
  it("returns correct dimensions", async () => {
    const input = await makeTestJpeg();
    const { width, height } = await getImageDimensions(input);
    expect(width).toBe(200);
    expect(height).toBe(150);
  });
});
