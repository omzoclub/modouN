import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { clientError } from "@/lib/server-errors";

const statusSchema = z.enum(["en_attente", "actif", "suspendu"]);
const roleSchema = z.enum(["admin", "editeur", "laboratoire"]);

type Ctx = { supabase: SupabaseClient<Database>; userId: string };

/**
 * UX pre-check only: the database (RLS + admin_* functions) is the real
 * authority and refuses on its own if this check is bypassed.
 */
async function getPermissions(context: Ctx) {
  const [{ data: roles }, { data: profile }] = await Promise.all([
    context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    context.supabase
      .from("profiles")
      .select("account_status")
      .eq("id", context.userId)
      .maybeSingle(),
  ]);
  const roleList = (roles ?? []).map((r) => r.role);
  const active = profile?.account_status === "actif";
  const isAdmin = active && roleList.includes("admin");
  const isEditor = active && roleList.includes("editeur");
  return { isAdmin, isEditor, canManageAccounts: isAdmin || isEditor };
}

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const perms = await getPermissions(context);
    if (!perms.canManageAccounts) throw new Error("Accès réservé aux administrateurs et éditeurs");

    const [{ data: profiles, error }, { data: roles }, { data: medicines }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select(
          "id, full_name, organization, job_title, phone, email, entity_type, account_status, approved_at, created_at",
        )
        .order("created_at", { ascending: false }),
      context.supabase.from("user_roles").select("user_id, role"),
      context.supabase.from("medicines").select("id, owner_id"),
    ]);
    if (error) throw clientError(error);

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
  .validator((data: unknown) =>
    z.object({ userId: z.string().uuid(), status: statusSchema }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("admin_set_account_status", {
      _target: data.userId,
      _status: data.status,
    });
    if (error) throw clientError(error);
    return { ok: true };
  });

export const setAccountRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) =>
    z.object({ userId: z.string().uuid(), role: roleSchema, granted: z.boolean() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("admin_set_role", {
      _target: data.userId,
      _role: data.role,
      _granted: data.granted,
    });
    if (error) throw clientError(error);
    return { ok: true };
  });

export const listAuditLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const perms = await getPermissions(context);
    if (!perms.isAdmin) throw new Error("Journal réservé aux administrateurs");

    const { data: entries, error } = await context.supabase
      .from("admin_audit_log")
      .select("id, action, actor_id, target_user_id, target_medicine_id, details, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw clientError(error);

    const userIds = [
      ...new Set(
        (entries ?? [])
          .flatMap((e) => [e.actor_id, e.target_user_id])
          .filter((v): v is string => !!v),
      ),
    ];
    const medicineIds = [
      ...new Set((entries ?? []).map((e) => e.target_medicine_id).filter((v): v is string => !!v)),
    ];
    const [{ data: people }, { data: meds }] = await Promise.all([
      userIds.length
        ? context.supabase
            .from("profiles")
            .select("id, full_name, organization, email")
            .in("id", userIds)
        : Promise.resolve({
            data: [] as { id: string; full_name: string; organization: string; email: string }[],
          }),
      medicineIds.length
        ? context.supabase.from("medicines").select("id, name").in("id", medicineIds)
        : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    ]);
    const who = new Map(
      (people ?? []).map((p) => [p.id, p.full_name || p.organization || p.email || "Compte"]),
    );
    const what = new Map((meds ?? []).map((m) => [m.id, m.name]));

    return (entries ?? []).map((e) => ({
      ...e,
      actor: e.actor_id ? (who.get(e.actor_id) ?? "Compte supprimé") : "Système",
      targetUser: e.target_user_id ? (who.get(e.target_user_id) ?? "Compte supprimé") : null,
      targetMedicine: e.target_medicine_id
        ? (what.get(e.target_medicine_id) ?? "Médicament supprimé")
        : null,
    }));
  });
