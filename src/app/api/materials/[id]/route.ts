import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { z } from "zod";

const patchSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  name: z.string().min(1).optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const material = await db.material.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json(material);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await db.material.update({
    where: { id },
    data: { status: "INACTIVE" },
  });
  return new NextResponse(null, { status: 204 });
}
