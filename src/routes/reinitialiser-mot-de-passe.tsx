import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reinitialiser-mot-de-passe")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Nouveau mot de passe | SPIS" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

const MIN_PASSWORD = 12;

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // The recovery link signs the user in with a short-lived session.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) setReady(true);
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function save() {
    if (
      password.length < MIN_PASSWORD ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      toast.error("Mot de passe trop faible", {
        description: "12 caractères minimum, avec minuscules, majuscules et chiffres.",
      });
      return;
    }
    if (password !== confirm) {
      toast.error("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast.error("Modification impossible", {
        description: "Le lien a peut-être expiré. Demandez-en un nouveau.",
      });
      return;
    }
    // Sign out everywhere so an attacker holding an old session is cut off.
    await supabase.auth.signOut({ scope: "global" });
    toast.success("Mot de passe modifié", {
      description: "Connectez-vous avec votre nouveau mot de passe.",
    });
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <AuthLayout title="Nouveau mot de passe">
      <div className="rounded-3xl bg-card p-6 shadow-soft md:p-8">
        {!ready ? (
          <p className="text-muted-foreground">
            Ouvrez cette page depuis le lien reçu par e-mail. Lien expiré ?{" "}
            <Link to="/auth" className="font-medium text-primary hover:underline">
              Demandez-en un nouveau
            </Link>
            .
          </p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="new-password">Nouveau mot de passe</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                12 caractères minimum, avec minuscules, majuscules et chiffres.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmer</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Enregistrer
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
