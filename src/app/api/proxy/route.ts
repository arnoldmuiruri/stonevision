import { NextRequest, NextResponse } from "next/server";

// Proxy external URLs to add CORS headers (used by canvas download for Replicate mask URLs)
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "Missing url" }, { status: 400 });

  // Only allow proxying known safe hosts
  const allowed = ["replicate.delivery", "pbxt.replicate.delivery", "replicate.com"];
  try {
    const host = new URL(url).hostname;
    if (!allowed.some((h) => host.endsWith(h))) {
      return NextResponse.json({ error: "Host not allowed" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  const upstream = await fetch(url);
  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
  const body = await upstream.arrayBuffer();

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
