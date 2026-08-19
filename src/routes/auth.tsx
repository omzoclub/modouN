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
      { title: "Espace professionnel — Connexion | NoticeMed" },
      {
        name: "description",
        content:
          "Connectez-vous à l'espace professionnel NoticeMed pour gérer vos médicaments, notices multilingues et QR codes.",
      },
      { property: "og:title", content: "Espace professionnel — NoticeMed" },
      {
        property: "og:description",
        content: "Accès réservé aux laboratoires et distributeurs pharmaceutiques.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const DEMO_EMAIL = "demo@noticemed.app";
const DEMO_PASSWORD = "DemoNoticeMed2026!";

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");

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
      toast.error("Connexion impossible", { description: error.message });
      return;
    }
    toast.success("Bienvenue dans votre espace professionnel");
    void navigate({ to: "/dashboard", replace: true });
  }

  async function signUp() {
    setLoading("signup");
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { full_name: fullName, organization },
      },
    });
    setLoading(null);
    if (error) {
      toast.error("Inscription impossible", { description: error.message });
      return;
    }
    toast.success("Compte créé", {
      description: "Vérifiez votre boîte mail pour confirmer votre adresse.",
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
            Notice<span className="text-primary">Med</span>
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button className="w-full" disabled={loading !== null} onClick={() => void signUp()}>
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

          <div className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-5">
            <p className="text-sm font-bold">Compte de démonstration</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Explorez le dashboard avec des données fictives.
            </p>
            <dl className="mt-3 space-y-1 text-xs">
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Identifiant :</dt>
                <dd className="font-medium">{DEMO_EMAIL}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Mot de passe :</dt>
                <dd className="font-medium">{DEMO_PASSWORD}</dd>
              </div>
            </dl>
            <Button
              size="sm"
              variant="secondary"
              className="mt-4 w-full"
              disabled={loading !== null}
              onClick={() => void signIn(DEMO_EMAIL, DEMO_PASSWORD)}
            >
              Se connecter au compte démo
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
