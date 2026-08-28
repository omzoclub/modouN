import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: profile }, { data: roles }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("full_name, organization, email, entity_type, account_status")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    ]);

    const roleList = (roles ?? []).map((r) => r.role);
    const isAdmin = roleList.includes("admin");
    const isEditor = roleList.includes("editeur");
    const status = profile?.account_status ?? "en_attente";

    return {
      profile: profile ?? null,
      roles: roleList,
      isAdmin,
      isEditor,
      status,
      canManageAccounts: status === "actif" && (isAdmin || isEditor),
      canManageMedicines: status === "actif" && (isAdmin || roleList.includes("laboratoire")),
    };
  });
