import { describe, it, expect } from "vitest";
import { leadSchema } from "@/lib/validators/lead";
import { materialSchema } from "@/lib/validators/material";
import { MaterialCategory } from "@/generated/prisma/enums";

describe("leadSchema", () => {
  const valid = {
    name: "Jane Smith",
    email: "jane@example.com",
    uploadedImageUrl: "https://r2.example.com/uploads/abc.jpg",
  };

  it("accepts valid lead", () => {
    expect(leadSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts optional phone and materialId", () => {
    const result = leadSchema.safeParse({
      ...valid,
      phone: "555-1234",
      materialId: "clxxxxxxxxxxxxxxxxxx",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing name", () => {
    const result = leadSchema.safeParse({ ...valid, name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const result = leadSchema.safeParse({ ...valid, email: "notanemail" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid uploadedImageUrl", () => {
    const result = leadSchema.safeParse({ ...valid, uploadedImageUrl: "not-a-url" });
    expect(result.success).toBe(false);
  });
});

describe("materialSchema", () => {
  const valid = {
    name: "Calacatta Gold",
    category: MaterialCategory.MARBLE,
    textureUrl: "https://r2.example.com/textures/calacatta.jpg",
  };

  it("accepts valid material", () => {
    expect(materialSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects unknown category", () => {
    const result = materialSchema.safeParse({ ...valid, category: "WOOD" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid texture URL", () => {
    const result = materialSchema.safeParse({ ...valid, textureUrl: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("defaults sortOrder to 0", () => {
    const result = materialSchema.safeParse(valid);
    expect(result.success && result.data.sortOrder).toBe(0);
  });
});
