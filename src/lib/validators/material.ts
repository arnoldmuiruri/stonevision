import { z } from "zod";
import { MaterialCategory } from "@/generated/prisma/enums";

export const materialSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.nativeEnum(MaterialCategory),
  textureUrl: z.string().url(),
  sourceImageUrl: z.string().url().optional(),
  sortOrder: z.number().int().default(0),
});

export type MaterialInput = z.infer<typeof materialSchema>;
