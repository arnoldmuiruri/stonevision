import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { materialSchema } from "@/lib/validators/material";

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID!;

export async function GET() {
  const materials = await db.material.findMany({
    where: { tenantId: DEFAULT_TENANT_ID, status: "ACTIVE" },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json(materials);
}

export async function POST(req: NextRequest) {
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
