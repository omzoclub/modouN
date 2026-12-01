import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

const IMAGE_URL_TTL_SECONDS = 60 * 10;
const OWNED_IMAGE_PATH = /^([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/;

export function isOwnedImagePath(path: string, ownerId: string): boolean {
  const match = OWNED_IMAGE_PATH.exec(path);
  return match !== null && match[1] === ownerId;
}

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
        "id, token, name, generic_name, dosage, form, presentation, manufacturer, distributor, reference, version, status, published_at, image_url, owner_id",
      )
      .eq("token", data.token.toUpperCase())
      .eq("status", "publie")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!medicine) return null;

    const { data: notices, error: noticeError } = await supabase
      .from("notices")
      .select(
        // "*" so the page keeps working whether or not the posology/audio
        // migration has been applied yet (every notices column is public content).
        "*",
      )
      .eq("medicine_id", medicine.id)
      .eq("is_published", true);

    if (noticeError) throw new Error(noticeError.message);

    // The signing client bypasses storage policies, so only sign a path that
    // sits in the medicine owner's own folder (<owner_id>/<uuid>.<ext>), and
    // keep the link short-lived so an unpublished image stops being reachable.
    const { owner_id: ownerId, ...publicMedicine } = medicine;
    let imageUrl: string | null = null;
    if (medicine.image_url && isOwnedImagePath(medicine.image_url, ownerId)) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: signed } = await supabaseAdmin.storage
        .from("medicine-images")
        .createSignedUrl(medicine.image_url, IMAGE_URL_TTL_SECONDS);
      imageUrl = signed?.signedUrl ?? null;
    }

    return { medicine: publicMedicine, imageUrl, notices: notices ?? [] };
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
