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

function httpsUrl(label: string) {
  return z
    .string()
    .trim()
    .max(600)
    .url(`${label} doit être une adresse web valide`)
    .refine((u) => u.startsWith("https://"), `${label} doit être une adresse https://`)
    .nullable()
    .default(null);
}

const dose = z.number().int().min(0).max(6).nullable().default(null);

export const noticeFields = z.object({
  medicineId: z.string().uuid(),
  language: z.enum(["fr", "wo", "en"]),
  video_url: httpsUrl("La vidéo"),
  audio_url: httpsUrl("L'audio"),
  dose_morning: dose,
  dose_noon: dose,
  dose_evening: dose,
  dose_unit: z.string().trim().max(60).default(""),
  min_interval_hours: z.number().int().min(1).max(48).nullable().default(null),
  max_per_day: z.number().int().min(1).max(24).nullable().default(null),
  intake_note: z.string().trim().max(300).default(""),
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
