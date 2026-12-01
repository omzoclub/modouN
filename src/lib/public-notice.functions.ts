import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

export const getPublicNotice = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ token: z.string().min(1).max(24) }).parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient<Database>(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_PUBLISHABLE_KEY"]!,
      { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
    );

    const { data: medicine, error } = await supabase
      .from("medicines")
      .select(
        "id, token, name, generic_name, dosage, form, presentation, manufacturer, distributor, reference, version, status, published_at, image_url",
      )
      .eq("token", data.token.toUpperCase())
      .eq("status", "publie")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!medicine) return null;

    const { data: notices, error: noticeError } = await supabase
      .from("notices")
      .select(
        "id, language, video_url, audio_url, description, indications, usage, posology, contraindications, precautions, side_effects, storage, is_published, dose_morning, dose_noon, dose_evening, dose_unit, min_interval_hours, max_per_day, intake_note",
      )
      .eq("medicine_id", medicine.id)
      .eq("is_published", true);

    if (noticeError) throw new Error(noticeError.message);

    let imageUrl: string | null = null;
    if (medicine.image_url) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: signed } = await supabaseAdmin.storage
        .from("medicine-images")
        .createSignedUrl(medicine.image_url, 60 * 60 * 24);
      imageUrl = signed?.signedUrl ?? null;
    }

    return { medicine, imageUrl, notices: notices ?? [] };
  });

export const recordScan = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({ medicineId: z.string().uuid(), language: z.enum(["fr", "wo", "en"]).nullable() })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const supabase = createClient<Database>(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_PUBLISHABLE_KEY"]!,
      { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
    );

    await supabase.from("scans").insert({ medicine_id: data.medicineId, language: data.language });
    return { ok: true };
  });
