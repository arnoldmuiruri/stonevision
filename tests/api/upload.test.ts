import { describe, it, expect, vi } from "vitest";
import { POST } from "@/app/api/upload/route";
import { NextRequest } from "next/server";

vi.mock("@/lib/image/compress", () => ({
  compressImage: vi.fn().mockResolvedValue(Buffer.from("compressed")),
}));

vi.mock("@/lib/storage/r2", () => ({
  uploadToR2: vi.fn().mockResolvedValue("https://r2.example.com/uploads/test.jpg"),
}));

vi.mock("nanoid", () => ({ nanoid: () => "test-id" }));

function makeFormData(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  return fd;
}

describe("POST /api/upload", () => {
  it("returns url for valid JPEG", async () => {
    const file = new File([new Uint8Array(100)], "photo.jpg", { type: "image/jpeg" });
    const req = new NextRequest("http://localhost/api/upload", {
      method: "POST",
      body: makeFormData(file),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.url).toBe("https://r2.example.com/uploads/test.jpg");
  });

  it("rejects unsupported file type", async () => {
    const file = new File([new Uint8Array(100)], "doc.pdf", { type: "application/pdf" });
    const req = new NextRequest("http://localhost/api/upload", {
      method: "POST",
      body: makeFormData(file),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects file exceeding 15 MB", async () => {
    const big = new Uint8Array(16 * 1024 * 1024);
    const file = new File([big], "huge.jpg", { type: "image/jpeg" });
    const req = new NextRequest("http://localhost/api/upload", {
      method: "POST",
      body: makeFormData(file),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when no file provided", async () => {
    const req = new NextRequest("http://localhost/api/upload", {
      method: "POST",
      body: new FormData(),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
