import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { medicineFields, noticeFields } from "@/lib/medicine-schemas";



export const listMedicines = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("medicines")
      .select("*")
      .eq("owner_id", context.userId)
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ids = (data ?? []).map((m) => m.id);
    const counts = new Map<string, number>();
    if (ids.length > 0) {
      const { data: scans } = await context.supabase
        .from("scans")
        .select("medicine_id")
        .in("medicine_id", ids);
      for (const scan of scans ?? []) {
        counts.set(scan.medicine_id, (counts.get(scan.medicine_id) ?? 0) + 1);
      }
    }

    return (data ?? []).map((m) => ({ ...m, scanCount: counts.get(m.id) ?? 0 }));
  });


export const getMedicine = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: medicine, error } = await context.supabase
      .from("medicines")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!medicine) return null;

    const [{ data: notices }, { data: versions }, { data: scans }] = await Promise.all([
      context.supabase.from("notices").select("*").eq("medicine_id", data.id),
      context.supabase
        .from("notice_versions")
        .select("*")
        .eq("medicine_id", data.id)
        .order("created_at", { ascending: false }),
      context.supabase.from("scans").select("id, language, created_at").eq("medicine_id", data.id),
    ]);

    let imageUrl: string | null = null;
    if (medicine.image_url) {
      const { data: signed } = await context.supabase.storage
        .from("medicine-images")
        .createSignedUrl(medicine.image_url, 3600);
      imageUrl = signed?.signedUrl ?? null;
    }

    return {
      medicine,
      imageUrl,
      notices: notices ?? [],
      versions: versions ?? [],
      scans: scans ?? [],
    };
  });

export const createMedicine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => medicineFields.extend({ token: z.string().length(6) }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: inserted, error } = await context.supabase
      .from("medicines")
      .insert({ ...data, token: data.token.toUpperCase(), owner_id: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const updateMedicine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    medicineFields.partial().extend({ id: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("medicines")
      .update({
        ...(data.name === undefined ? {} : { name: data.name }),
        ...(data.generic_name === undefined ? {} : { generic_name: data.generic_name }),
        ...(data.dosage === undefined ? {} : { dosage: data.dosage }),
        ...(data.form === undefined ? {} : { form: data.form }),
        ...(data.presentation === undefined ? {} : { presentation: data.presentation }),
        ...(data.manufacturer === undefined ? {} : { manufacturer: data.manufacturer }),
        ...(data.distributor === undefined ? {} : { distributor: data.distributor }),
        ...(data.reference === undefined ? {} : { reference: data.reference }),
        ...(data.version === undefined ? {} : { version: data.version }),
        ...(data.image_url === undefined ? {} : { image_url: data.image_url }),
      })
      .eq("id", data.id);


    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveNotice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => noticeFields.parse(data))
  .handler(async ({ data, context }) => {
    const { medicineId, ...fields } = data;
    const { error } = await context.supabase
      .from("notices")
      .upsert({ ...fields, medicine_id: medicineId }, { onConflict: "medicine_id,language" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setMedicineStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["brouillon", "soumis", "publie"]),
        version: z.string().max(20).optional(),
        note: z.string().max(400).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("medicines")
      .update({
        status: data.status,
        ...(data.version ? { version: data.version } : {}),
        published_at: data.status === "publie" ? new Date().toISOString() : null,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);

    if (data.status === "publie") {
      const { data: notices } = await context.supabase
        .from("notices")
        .select("*")
        .eq("medicine_id", data.id);
      await context.supabase.from("notice_versions").insert({
        medicine_id: data.id,
        version: data.version ?? "1.0",
        snapshot: { notices: notices ?? [] },
        note: data.note,
        created_by: context.userId,
      });
    }

    return { ok: true };
  });

export const deleteMedicine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("medicines").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getDashboardSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: medicines }, { data: profile }] = await Promise.all([
      context.supabase
        .from("medicines")
        .select("id, name, token, status, updated_at")
        .eq("owner_id", context.userId),
      context.supabase
        .from("profiles")
        .select("full_name, organization, job_title")
        .eq("id", context.userId)
        .maybeSingle(),
    ]);

    const ids = (medicines ?? []).map((m) => m.id);
    let notices: { id: string; language: string; is_published: boolean }[] = [];
    let scans: { id: string; language: string | null; created_at: string }[] = [];
    if (ids.length > 0) {
      const [{ data: n }, { data: s }] = await Promise.all([
        context.supabase.from("notices").select("id, language, is_published").in("medicine_id", ids),
        context.supabase.from("scans").select("id, language, created_at").in("medicine_id", ids),
      ]);
      notices = n ?? [];
      scans = s ?? [];
    }

    return {
      medicines: medicines ?? [],
      notices,
      scans,
      profile: profile ?? null,
    };
  });
