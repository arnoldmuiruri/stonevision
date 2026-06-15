import { vi } from "vitest";

// Mock Prisma client for unit tests
vi.mock("@/lib/db/client", () => ({
  db: {
    lead: { create: vi.fn(), findMany: vi.fn() },
    material: { create: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    tenant: { findFirst: vi.fn() },
  },
}));
