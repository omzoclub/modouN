import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Espace professionnel — Connexion | SPIS" },
      {
        name: "description",
        content:
          "Connectez-vous à l'espace professionnel SPIS pour gérer vos médicaments, notices multilingues et QR codes.",
      },
      { property: "og:title", content: "Espace professionnel — SPIS" },
      {
        property: "og:description",
        content: "Accès réservé aux laboratoires et distributeurs pharmaceutiques.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const MIN_PASSWORD = 12;

/** Same rule as the Supabase Auth password policy (set it there too). */
function passwordProblem(password: string, email: string) {
  if (password.length < MIN_PASSWORD) return `Au moins ${MIN_PASSWORD} caractères.`;
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password))
    return "Mélangez minuscules, majuscules et chiffres.";
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  if (local.length >= 4 && password.toLowerCase().includes(local))
    return "Le mot de passe ne doit pas contenir votre adresse e-mail.";
  return null;
}

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function signIn(mail: string, pass: string) {
    setLoading("signin");
    const { error } = await supabase.auth.signInWithPassword({ email: mail, password: pass });
    setLoading(null);
    if (error) {
      // Same message whatever the cause, so the form does not reveal which e-mails have an account.
      const unconfirmed = error.message.toLowerCase().includes("not confirmed");
      toast.error("Connexion impossible", {
        description: unconfirmed
          ? "Confirmez d'abord votre adresse avec le lien reçu par e-mail."
          : "E-mail ou mot de passe incorrect.",
      });
      return;
    }
    toast.success("Bienvenue dans votre espace professionnel");
    void navigate({ to: "/dashboard", replace: true });
  }

  async function sendReset() {
    if (!email.includes("@")) {
      toast.error("Saisissez d'abord votre adresse e-mail.");
      return;
    }
    setLoading("reset");
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
    });
    setLoading(null);
    // Always the same answer, whether or not the address has an account.
    setResetSent(true);
  }

  async function signUp() {
    const problem = passwordProblem(password, email);
    if (problem) {
      toast.error("Mot de passe trop faible", { description: problem });
      return;
    }
    if (fullName.trim().length < 2 || organization.trim().length < 2) {
      toast.error("Indiquez votre nom et votre laboratoire ou société.");
      return;
    }
    setLoading("signup");
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { full_name: fullName.trim(), organization: organization.trim() },
      },
    });
    setLoading(null);
    if (error) {
      toast.error("Inscription impossible", {
        description: error.message.toLowerCase().includes("password")
          ? "Mot de passe refusé : choisissez-en un plus long et moins courant."
          : "Réessayez dans quelques minutes.",
      });
      return;
    }
    toast.success("Demande enregistrée", {
      description:
        "Si l'adresse est valide, vous recevrez un e-mail de confirmation. Votre compte sera ensuite examiné par l'équipe SPIS.",
    });
  }

  async function signInWithGoogle() {
    setLoading("google");
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setLoading(null);
      toast.error("Connexion Google impossible");
      return;
    }
    if (result.redirected) return;
    setLoading(null);
    void navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-border bg-background">
        <div className="container-page flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="size-5 text-primary" />
            SP<span className="text-primary">IS</span>
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">Retour au site</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-extrabold">Espace professionnel</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Réservé aux laboratoires, fabricants et distributeurs pharmaceutiques.
          </p>

          <div className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-soft">
            <Tabs defaultValue="signin">
              <TabsList className="w-full">
                <TabsTrigger value="signin" className="flex-1">
                  Connexion
                </TabsTrigger>
                <TabsTrigger value="signup" className="flex-1">
                  Créer un compte
                </TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Adresse e-mail professionnelle</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@laboratoire.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button
                  className="w-full"
                  disabled={loading !== null}
                  onClick={() => void signIn(email, password)}
                >
                  {loading === "signin" ? <Loader2 className="size-4 animate-spin" /> : null}
                  Se connecter
                </Button>
                {resetSent ? (
                  <p className="text-xs text-muted-foreground" role="status">
                    Si un compte existe pour cette adresse, un lien de réinitialisation vient d'être
                    envoyé.
                  </p>
                ) : (
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline"
                    disabled={loading !== null}
                    onClick={() => void sendReset()}
                  >
                    Mot de passe oublié ?
                  </button>
                )}
              </TabsContent>

              <TabsContent value="signup" className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Nom et prénom</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="organization">Laboratoire / société</Label>
                  <Input
                    id="organization"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-up">Adresse e-mail professionnelle</Label>
                  <Input
                    id="email-up"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-up">Mot de passe</Label>
                  <Input
                    id="password-up"
                    type="password"
                    autoComplete="new-password"
                    minLength={MIN_PASSWORD}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-describedby="password-rule"
                  />
                  <p id="password-rule" className="text-xs text-muted-foreground">
                    12 caractères minimum, avec minuscules, majuscules et chiffres.
                  </p>
                </div>
                <Button
                  className="w-full"
                  disabled={loading !== null}
                  onClick={() => void signUp()}
                >
                  {loading === "signup" ? <Loader2 className="size-4 animate-spin" /> : null}
                  Créer mon compte
                </Button>
                <p className="text-xs text-muted-foreground">
                  Toute publication de notice reste soumise au processus de vérification et de
                  validation réglementaire applicable.
                </p>
              </TabsContent>
            </Tabs>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              ou
              <span className="h-px flex-1 bg-border" />
            </div>

            <Button
              variant="outline"
              className="w-full"
              disabled={loading !== null}
              onClick={() => void signInWithGoogle()}
            >
              {loading === "google" ? <Loader2 className="size-4 animate-spin" /> : null}
              Continuer avec Google
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
