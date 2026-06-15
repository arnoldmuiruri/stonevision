import { NextRequest, NextResponse } from "next/server";
import { leadSchema } from "@/lib/validators/lead";
import { sendLeadNotification } from "@/lib/email/resend";

const HAS_DB = Boolean(process.env.DATABASE_URL);
const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID ?? "default";
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL ?? "arnold.muiruri@aebetancourt.com";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = leadSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (HAS_DB) {
    const { db } = await import("@/lib/db/client");
    const lead = await db.lead.create({
      data: { ...data, tenantId: DEFAULT_TENANT_ID },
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

  // No DB — just email the notification
  const { STATIC_MATERIALS: materialList } = await import("@/lib/db/static-materials");
  const material = materialList.find((m) => m.id === data.materialId);

  await sendLeadNotification({
    adminEmail: NOTIFICATION_EMAIL,
    leadName: data.name,
    leadEmail: data.email,
    leadPhone: data.phone ?? undefined,
    materialName: material?.name,
    renderedImageUrl: data.renderedImageUrl ?? undefined,
  }).catch((err) => console.error("[leads] email send failed:", err));

  return NextResponse.json({ id: "no-db" }, { status: 201 });
}

export async function GET(req: NextRequest) {
  if (!HAS_DB) {
    return NextResponse.json([]);
  }

  const { db } = await import("@/lib/db/client");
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
