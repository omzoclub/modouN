import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PendingAccountNotice } from "@/components/dashboard/AccountGate";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { MedicineImageUpload } from "@/components/dashboard/MedicineImageUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAccess } from "@/hooks/useAccess";
import { createMedicine } from "@/lib/medicines.functions";
import { generateToken } from "@/lib/notice-shared";

export const Route = createFileRoute("/_authenticated/dashboard/medicaments/nouveau")({
  head: () => ({
    meta: [
      { title: "Nouveau médicament — Espace professionnel | SPIS" },
      {
        name: "description",
        content: "Créez une fiche médicament et générez son QR code de notice numérique.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewMedicinePage,
});

const FIELDS = [
  { key: "name", label: "Nom commercial", required: true },
  { key: "generic_name", label: "Dénomination commune (DCI)" },
  { key: "dosage", label: "Dosage" },
  { key: "form", label: "Forme pharmaceutique" },
  { key: "presentation", label: "Présentation" },
  { key: "manufacturer", label: "Fabricant" },
  { key: "distributor", label: "Distributeur" },
  { key: "reference", label: "Référence interne" },
  { key: "version", label: "Version" },
] as const;

function NewMedicinePage() {
  const access = useAccess();
  const canManage = access.data?.canManageMedicines ?? false;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useServerFn(createMedicine);
  const [token, setToken] = useState(generateToken);
  const [values, setValues] = useState<Record<string, string>>({ version: "1.0" });
  const [imagePath, setImagePath] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, string>) =>
      create({
        data: {
          name: payload['name'] ?? "",
          generic_name: payload['generic_name'] ?? "",
          dosage: payload['dosage'] ?? "",
          form: payload['form'] ?? "",
          presentation: payload['presentation'] ?? "",
          manufacturer: payload['manufacturer'] ?? "",
          distributor: payload['distributor'] ?? "",
          reference: payload['reference'] ?? "",
          version: payload['version'] || "1.0",
          token,
          image_url: imagePath,
        },
      }),
    onSuccess: (inserted) => {
      void queryClient.invalidateQueries({ queryKey: ["medicines"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      toast.success("Médicament créé", { description: `Code QR : ${token}` });
      void navigate({ to: "/dashboard/medicaments/$id", params: { id: inserted.id } });
    },
    onError: (error: Error) => toast.error("Création impossible", { description: error.message }),
  });

  return (
    <DashboardShell title="Nouveau médicament" description="Fiche produit et code QR">
      <Button asChild variant="ghost" size="sm" className="mb-6">
        <Link to="/dashboard/medicaments">
          <ArrowLeft className="size-4" /> Retour
        </Link>
      </Button>

      {!access.isPending && !canManage ? (
        <div className="max-w-3xl">
          <PendingAccountNotice status={access.data?.status ?? "en_attente"} />
        </div>
      ) : (
      <form
        className="max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-soft"
        onSubmit={(e) => {
          e.preventDefault();
          if (!values['name'] || values['name'].trim().length < 2) {
            toast.error("Le nom commercial est requis");
            return;
          }
          mutation.mutate(values);
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key}>
                {field.label}
                {"required" in field ? " *" : ""}
              </Label>
              <Input
                id={field.key}
                value={values[field.key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
              />
            </div>
          ))}
        </div>

        <div className="mt-6">
          <MedicineImageUpload previewUrl={null} onUploaded={setImagePath} />
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl bg-muted/60 p-4">
          <div className="space-y-2">
            <Label htmlFor="token">Code QR</Label>
            <Input
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value.toUpperCase().slice(0, 6))}
              className="w-32 font-mono"
            />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setToken(generateToken())}>
            <RefreshCw className="size-4" /> Régénérer
          </Button>
          <p className="text-xs text-muted-foreground">
            La notice sera accessible via /m/{token || "XXXXXX"}
          </p>
        </div>

        <Button type="submit" className="mt-6" disabled={mutation.isPending}>
          {mutation.isPending ? "Création…" : "Créer le médicament"}
        </Button>
      </form>
      )}
    </DashboardShell>
  );
}
