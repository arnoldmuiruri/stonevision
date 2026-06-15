import { z } from "zod";

export const leadSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().optional(),
  materialId: z.string().optional(),
  uploadedImageUrl: z.string().url(),
  renderedImageUrl: z.string().optional(), // data URI or https URL
});

export type LeadInput = z.infer<typeof leadSchema>;
