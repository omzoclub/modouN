import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "Contact — NoticeMed" },
      {
        name: "description",
        content:
          "Contactez l'équipe NoticeMed pour un partenariat, une démonstration ou la création d'un compte professionnel.",
      },
      { property: "og:title", content: "Contacter NoticeMed" },
      {
        property: "og:description",
        content: "Partenariats, démonstrations et comptes professionnels.",
      },
    ],
  }),
  component: ContactPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Veuillez indiquer votre nom").max(100),
  organization: z.string().trim().max(120).optional(),
  email: z.string().trim().email("Adresse e-mail invalide").max(255),
  message: z.string().trim().min(10, "Message trop court").max(1000),
});

function ContactPage() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const result = schema.safeParse({
      name: form.get("name"),
      organization: form.get("organization"),
      email: form.get("email"),
      message: form.get("message"),
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        fieldErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    e.currentTarget.reset();
    toast.success("Message enregistré (démonstration)", {
      description: "L'envoi réel des e-mails sera activé avec le backend.",
    });
  }

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Parlons de votre projet"
        subtitle="Laboratoires, distributeurs, pharmaciens, autorités sanitaires et partenaires institutionnels : écrivez-nous."
      />

      <section className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_380px]">
        <form onSubmit={onSubmit} className="rounded-3xl border border-border bg-card p-8 shadow-soft">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Nom complet</Label>
              <Input id="name" name="name" maxLength={100} placeholder="Votre nom" />
              {errors["name"] ? (
                <p className="text-xs text-destructive">{errors["name"]}</p>
              ) : null}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="organization">Organisation</Label>
              <Input
                id="organization"
                name="organization"
                maxLength={120}
                placeholder="Laboratoire, distributeur…"
              />
            </div>
          </div>
          <div className="mt-5 grid gap-2">
            <Label htmlFor="email">E-mail professionnel</Label>
            <Input
              id="email"
              name="email"
              type="email"
              maxLength={255}
              placeholder="nom@organisation.com"
            />
            {errors["email"] ? <p className="text-xs text-destructive">{errors["email"]}</p> : null}
          </div>
          <div className="mt-5 grid gap-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" name="message" rows={6} maxLength={1000} />
            {errors["message"] ? (
              <p className="text-xs text-destructive">{errors["message"]}</p>
            ) : null}
          </div>
          <Button type="submit" size="lg" className="mt-6">
            Envoyer le message
          </Button>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center gap-3">
              <Mail className="size-5 text-primary" />
              <h2 className="font-bold">Écrire à l'équipe</h2>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Le formulaire est actuellement en mode démonstration. La messagerie sera connectée
              lors de l'activation du backend.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center gap-3">
              <MapPin className="size-5 text-accent" />
              <h2 className="font-bold">Sénégal</h2>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Projet initié par Mamadou Mbacke NIANE, pharmacien.
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}
