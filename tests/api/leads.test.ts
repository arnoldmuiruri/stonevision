import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST, GET } from "@/app/api/leads/route";
import { db } from "@/lib/db/client";
import { NextRequest } from "next/server";

vi.mock("@/lib/email/resend", () => ({
  sendLeadNotification: vi.fn().mockResolvedValue(undefined),
}));

const mockLead = {
  id: "lead-1",
  name: "Jane Smith",
  email: "jane@example.com",
  phone: null,
  materialId: null,
  uploadedImageUrl: "https://r2.example.com/uploads/test.jpg",
  renderedImageUrl: null,
  notes: null,
  tenantId: "default",
  createdAt: new Date(),
  updatedAt: new Date(),
  material: null,
  tenant: { notificationEmail: "admin@example.com" },
};

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DEFAULT_TENANT_ID = "default";
});

describe("POST /api/leads", () => {
  it("creates a lead and returns 201", async () => {
    vi.mocked(db.lead.create).mockResolvedValue(mockLead as never);

    const req = new NextRequest("http://localhost/api/leads", {
      method: "POST",
      body: JSON.stringify({
        name: "Jane Smith",
        email: "jane@example.com",
        uploadedImageUrl: "https://r2.example.com/uploads/test.jpg",
      }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.id).toBe("lead-1");
  });

  it("returns 400 for invalid payload", async () => {
    const req = new NextRequest("http://localhost/api/leads", {
      method: "POST",
      body: JSON.stringify({ name: "Jane" }), // missing email + uploadedImageUrl
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

describe("GET /api/leads", () => {
  it("returns leads array", async () => {
    vi.mocked(db.lead.findMany).mockResolvedValue([mockLead] as never);

    const req = new NextRequest("http://localhost/api/leads");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body[0].id).toBe("lead-1");
  });
});
