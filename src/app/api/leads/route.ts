import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { leadSchema } from "@/lib/validators/lead";
import { sendLeadNotification } from "@/lib/email/resend";

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID!;

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = leadSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const lead = await db.lead.create({
    data: {
      ...parsed.data,
      tenantId: DEFAULT_TENANT_ID,
    },
    include: { material: true, tenant: true },
  });

  await sendLeadNotification({
    adminEmail: lead.tenant.notificationEmail,
    leadName: lead.name,
    leadEmail: lead.email,
    leadPhone: lead.phone ?? undefined,
    materialName: lead.material?.name,
    renderedImageUrl: lead.renderedImageUrl ?? undefined,
  }).catch((err) => console.error("[leads] email send failed:", err));

  return NextResponse.json({ id: lead.id }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const leads = await db.lead.findMany({
    where: {
      tenantId: DEFAULT_TENANT_ID,
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    },
    include: { material: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(leads);
}
