import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const statusSchema = z.enum(["en_attente", "actif", "suspendu"]);
const roleSchema = z.enum(["admin", "editeur", "laboratoire"]);

type Ctx = { supabase: any; userId: string };

async function getPermissions(context: Ctx) {
  const [{ data: roles }, { data: profile }] = await Promise.all([
    context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    context.supabase
      .from("profiles")
      .select("account_status")
      .eq("id", context.userId)
      .maybeSingle(),
  ]);
  const roleList = ((roles ?? []) as { role: string }[]).map((r) => r.role);
  const active = profile?.account_status === "actif";
  const isAdmin = roleList.includes("admin");
  const isEditor = roleList.includes("editeur");
  return { isAdmin, isEditor, canManageAccounts: active && (isAdmin || isEditor) };
}

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const perms = await getPermissions(context);
    if (!perms.canManageAccounts) throw new Error("Accès réservé aux administrateurs et éditeurs");

    const [{ data: profiles, error }, { data: roles }, { data: medicines }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id, full_name, organization, job_title, phone, email, entity_type, account_status, approved_at, created_at")
        .order("created_at", { ascending: false }),
      context.supabase.from("user_roles").select("user_id, role"),
      context.supabase.from("medicines").select("id, owner_id"),
    ]);
    if (error) throw new Error(error.message);

    const roleMap = new Map<string, string[]>();
    for (const r of roles ?? []) {
      roleMap.set(r.user_id, [...(roleMap.get(r.user_id) ?? []), r.role]);
    }
    const countMap = new Map<string, number>();
    for (const m of medicines ?? []) {
      countMap.set(m.owner_id, (countMap.get(m.owner_id) ?? 0) + 1);
    }

    return (profiles ?? []).map((p) => ({
      ...p,
      roles: roleMap.get(p.id) ?? [],
      medicineCount: countMap.get(p.id) ?? 0,
      isSelf: p.id === context.userId,
    }));
  });

export const setAccountStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ userId: z.string().uuid(), status: statusSchema }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const perms = await getPermissions(context);
    if (!perms.canManageAccounts) throw new Error("Accès réservé aux administrateurs et éditeurs");
    if (data.userId === context.userId) throw new Error("Vous ne pouvez pas modifier votre propre compte");

    if (!perms.isAdmin) {
      const { data: targetRoles } = await context.supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.userId);
      const targets = (targetRoles ?? []).map((r: { role: string }) => r.role);
      if (targets.includes("admin") || targets.includes("editeur")) {
        throw new Error("Seul un administrateur peut modifier ce compte");
      }
    }

    const { error } = await context.supabase
      .from("profiles")
      .update({
        account_status: data.status,
        approved_at: data.status === "actif" ? new Date().toISOString() : null,
        approved_by: data.status === "actif" ? context.userId : null,
      })
      .eq("id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setAccountRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ userId: z.string().uuid(), role: roleSchema, granted: z.boolean() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const perms = await getPermissions(context);
    if (!perms.canManageAccounts) throw new Error("Accès réservé aux administrateurs et éditeurs");
    if (data.userId === context.userId) throw new Error("Vous ne pouvez pas modifier vos propres attributions");
    if (!perms.isAdmin && data.role !== "laboratoire") {
      throw new Error("Un éditeur ne peut attribuer que le rôle laboratoire");
    }

    if (data.granted) {
      const { error } = await context.supabase
        .from("user_roles")
        .insert({ user_id: data.userId, role: data.role });
      if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    } else {
      const { error } = await context.supabase
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", data.role);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
