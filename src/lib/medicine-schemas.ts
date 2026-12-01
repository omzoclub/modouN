import { z } from "zod";

/** Images live in the uploader's own folder: <userId>/<uuid>.<ext> */
export function imagePathFor(userId: string) {
  return new RegExp(`^${userId}/[0-9a-f-]{36}\\.(jpg|jpeg|png|webp)$`);
}

export const medicineFields = z.object({
  name: z.string().min(2).max(160),
  generic_name: z.string().max(160).default(""),
  dosage: z.string().max(80).default(""),
  form: z.string().max(80).default(""),
  presentation: z.string().max(160).default(""),
  manufacturer: z.string().max(160).default(""),
  distributor: z.string().max(160).default(""),
  reference: z.string().max(80).default(""),
  version: z.string().max(20).default("1.0"),
  image_url: z.string().max(400).nullable().default(null),
});

export const noticeFields = z.object({
  medicineId: z.string().uuid(),
  language: z.enum(["fr", "wo", "en"]),
  video_url: z
    .string()
    .max(600)
    .url()
    .refine((u) => u.startsWith("https://"), "La vidéo doit être une adresse https://")
    .nullable()
    .default(null),
  description: z.string().max(4000).default(""),
  indications: z.string().max(4000).default(""),
  usage: z.string().max(4000).default(""),
  posology: z.string().max(4000).default(""),
  contraindications: z.string().max(4000).default(""),
  precautions: z.string().max(4000).default(""),
  side_effects: z.string().max(4000).default(""),
  storage: z.string().max(4000).default(""),
  is_published: z.boolean().default(false),
});
