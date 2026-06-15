import { NextRequest, NextResponse } from "next/server";
import { STATIC_MATERIALS } from "@/lib/db/static-materials";

const HAS_DB = Boolean(process.env.DATABASE_URL);

export async function GET() {
  if (!HAS_DB) {
    return NextResponse.json(STATIC_MATERIALS);
  }

  const { db } = await import("@/lib/db/client");
  const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID!;
  const materials = await db.material.findMany({
    where: { tenantId: DEFAULT_TENANT_ID, status: "ACTIVE" },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json(materials);
}

export async function POST(req: NextRequest) {
  if (!HAS_DB) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const { db } = await import("@/lib/db/client");
  const { materialSchema } = await import("@/lib/validators/material");
  const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID!;

  const body = await req.json();
  const parsed = materialSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const material = await db.material.create({
    data: { ...parsed.data, tenantId: DEFAULT_TENANT_ID },
  });

  return NextResponse.json(material, { status: 201 });
}
