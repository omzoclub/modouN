import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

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
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-border bg-background">
        <div className="container-page flex h-16 items-center">
          <Link to="/" className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="size-5 text-primary" />
            SP<span className="text-primary">IS</span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-soft">
          <h1 className="font-display text-2xl font-extrabold">Nouveau mot de passe</h1>
          {!ready ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Ouvrez cette page depuis le lien reçu par e-mail. Lien expiré ?{" "}
              <Link to="/auth" className="font-medium text-primary hover:underline">
                Demandez-en un nouveau
              </Link>
              .
            </p>
          ) : (
            <div className="mt-5 space-y-4">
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
              <Button className="w-full" disabled={saving} onClick={() => void save()}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                Enregistrer
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
