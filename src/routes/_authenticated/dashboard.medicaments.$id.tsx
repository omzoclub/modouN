import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  History,
  Lock,
  ScanLine,
  Send,
  ShieldCheck,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { MedicineImageUpload } from "@/components/dashboard/MedicineImageUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { NoticeEditorForm } from "@/components/dashboard/NoticeEditorForm";
import { NoticeView, type NoticeContent } from "@/components/notice/NoticeView";
import { useAccess } from "@/hooks/useAccess";
import {
  deleteMedicine,
  getMedicine,
  saveNotice,
  setMedicineStatus,
  updateMedicine,
} from "@/lib/medicines.functions";
import { reviewMedicine } from "@/lib/review.functions";
import {
  emptyNotice,
  LANGUAGE_NATIVE,
  LANGUAGES,
  STATUS_LABEL,
  type LangCode,
  type MedicineStatus,
  type NoticeRow,
} from "@/lib/notice-shared";

export const Route = createFileRoute("/_authenticated/dashboard/medicaments/$id")({
  head: () => ({
    meta: [
      { title: "Fiche médicament — Espace professionnel | SPIS" },
      {
        name: "description",
        content:
          "Éditez les notices multilingues, la vidéo, le QR code et le statut de publication.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MedicineDetailPage,
});

function MedicineDetailPage() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchMedicine = useServerFn(getMedicine);
  const persistNotice = useServerFn(saveNotice);
  const changeStatus = useServerFn(setMedicineStatus);
  const removeMedicine = useServerFn(deleteMedicine);
  const patchMedicine = useServerFn(updateMedicine);
  const decide = useServerFn(reviewMedicine);
  const access = useAccess();
  const isAdmin = access.data?.isAdmin === true && access.data.status === "actif";
  const [reviewNote, setReviewNote] = useState("");

  const { data, isPending } = useQuery({
    queryKey: ["medicine", id],
    queryFn: () => fetchMedicine({ data: { id } }),
  });

  const [lang, setLang] = useState<LangCode>("fr");
  const [draft, setDraft] = useState<NoticeRow>(() => emptyNotice("fr"));
  const [pdfLoading, setPdfLoading] = useState(false);
  const [name, setName] = useState("");
  useEffect(() => {
    if (data?.medicine.name) setName(data.medicine.name);
  }, [data?.medicine.name]);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const existing = (data?.notices ?? []).find((n) => n.language === lang) as
      NoticeRow | undefined;
    // Merge over an empty notice so fields added later always have a value.
    setDraft(existing ? { ...emptyNotice(lang), ...existing } : emptyNotice(lang));
  }, [data, lang]);

  const save = useMutation({
    mutationFn: () =>
      persistNotice({
        data: {
          medicineId: id,
          language: lang,
          video_url: draft.video_url,
          description: draft.description,
          indications: draft.indications,
          usage: draft.usage,
          posology: draft.posology,
          contraindications: draft.contraindications,
          precautions: draft.precautions,
          side_effects: draft.side_effects,
          storage: draft.storage,
          is_published: false,
          audio_url: draft.audio_url,
          dose_morning: draft.dose_morning,
          dose_noon: draft.dose_noon,
          dose_evening: draft.dose_evening,
          dose_unit: draft.dose_unit,
          min_interval_hours: draft.min_interval_hours,
          max_per_day: draft.max_per_day,
          intake_note: draft.intake_note,
        },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["medicine", id] });
      toast.success("Notice enregistrée");
    },
    onError: (error: Error) =>
      toast.error("Enregistrement impossible", { description: error.message }),
  });

  const status = useMutation({
    mutationFn: (next: "brouillon" | "soumis") => changeStatus({ data: { id, status: next } }),
    onSuccess: (_res, next) => {
      void queryClient.invalidateQueries({ queryKey: ["medicine", id] });
      void queryClient.invalidateQueries({ queryKey: ["medicines"] });
      toast.success(next === "soumis" ? "Envoyé en validation" : "Repassé en brouillon");
    },
    onError: (error: Error) =>
      toast.error("Mise à jour impossible", { description: error.message }),
  });

  const review = useMutation({
    mutationFn: (decision: "publie" | "refuse") =>
      decide({ data: { id, decision, note: reviewNote.trim() } }),
    onSuccess: (_res, decision) => {
      setReviewNote("");
      void queryClient.invalidateQueries({ queryKey: ["medicine", id] });
      void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
      toast.success(
        decision === "publie" ? "Notice publiée" : "Correction demandée au laboratoire",
      );
    },
    onError: (error: Error) =>
      toast.error("Décision non enregistrée", { description: error.message }),
  });

  const image = useMutation({
    mutationFn: (path: string | null) => patchMedicine({ data: { id, image_url: path } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["medicine", id] });
    },
    onError: (error: Error) => toast.error("Image non enregistrée", { description: error.message }),
  });

  const rename = useMutation({
    mutationFn: () => patchMedicine({ data: { id, name: name.trim() } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["medicine", id] });
      void queryClient.invalidateQueries({ queryKey: ["medicines"] });
      toast.success("Nom mis à jour");
    },
    onError: (error: Error) =>
      toast.error("Modification impossible", { description: error.message }),
  });

  const destroy = useMutation({
    mutationFn: () => removeMedicine({ data: { id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["medicines"] });
      toast.success("Médicament supprimé");
      window.location.assign("/dashboard/medicaments");
    },
  });

  if (isPending) {
    return (
      <DashboardShell title="Fiche médicament">
        <Skeleton className="h-64 w-full" />
      </DashboardShell>
    );
  }

  if (!data) {
    return (
      <DashboardShell title="Introuvable">
        <p className="text-sm text-muted-foreground">Ce médicament n'existe pas ou plus.</p>
        <Button asChild className="mt-6" size="sm">
          <Link to="/dashboard/medicaments">Retour à la liste</Link>
        </Button>
      </DashboardShell>
    );
  }

  const { medicine, versions, scans } = data;
  const locked = medicine.status !== "brouillon" && !isAdmin;
  const noticeUrl = `${typeof window === "undefined" ? "" : window.location.origin}/m/${medicine.token}`;

  function qrSvgElement() {
    return qrRef.current?.querySelector("svg") ?? null;
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadSvg() {
    const svg = qrSvgElement();
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "1024");
    clone.setAttribute("height", "1024");
    const data = new XMLSerializer().serializeToString(clone);
    downloadBlob(new Blob([data], { type: "image/svg+xml" }), `qr-spis-${medicine.token}.svg`);
    toast.success("QR code SVG téléchargé");
  }

  async function handleDownloadPng() {
    const svg = qrSvgElement();
    if (!svg) return;
    try {
      const canvas = await qrToCanvas(svg, 1024);
      canvas.toBlob((blob) => {
        if (blob) {
          downloadBlob(blob, `qr-spis-${medicine.token}.png`);
          toast.success("QR code PNG téléchargé");
        }
      }, "image/png");
    } catch (error) {
      toast.error("Génération du PNG impossible", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  }

  async function handleDownloadPdf() {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;
    setPdfLoading(true);
    try {
      const { jsPDF } = await import("jspdf");
      const canvas = await qrToCanvas(svg, 1024);

      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(20);
      pdf.text("SPIS — Notice électronique", pageWidth / 2, 28, { align: "center" });
      pdf.setFontSize(15);
      pdf.text(medicine.name, pageWidth / 2, 40, { align: "center" });
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      const details = [
        medicine.generic_name ? `DCI : ${medicine.generic_name}` : "",
        medicine.dosage ? `Dosage : ${medicine.dosage}` : "",
        medicine.form ? `Forme : ${medicine.form}` : "",
        `Version : ${medicine.version}`,
      ].filter(Boolean);
      pdf.text(details.join("  ·  "), pageWidth / 2, 49, { align: "center" });

      const qrSize = 100;
      pdf.addImage(
        canvas.toDataURL("image/png"),
        "PNG",
        (pageWidth - qrSize) / 2,
        60,
        qrSize,
        qrSize,
      );

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(16);
      pdf.text(medicine.token, pageWidth / 2, 172, { align: "center" });
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.text(noticeUrl, pageWidth / 2, 180, { align: "center" });
      pdf.setFontSize(9);
      pdf.text(
        "Scannez ce QR code pour consulter la notice multilingue. Ce document ne remplace pas la notice papier.",
        pageWidth / 2,
        192,
        { align: "center", maxWidth: pageWidth - 40 },
      );

      pdf.save(`qr-spis-${medicine.token}.pdf`);
      toast.success("PDF téléchargé");
    } catch (error) {
      toast.error("Génération du PDF impossible", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <DashboardShell
      title={medicine.name}
      description={`Code QR ${medicine.token} · ${STATUS_LABEL[medicine.status as MedicineStatus]}`}
      actions={
        medicine.status === "brouillon" ? (
          <Button size="sm" disabled={status.isPending} onClick={() => status.mutate("soumis")}>
            <Send className="size-4" /> Envoyer en validation
          </Button>
        ) : medicine.status === "soumis" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={status.isPending}
            onClick={() => status.mutate("brouillon")}
          >
            <Undo2 className="size-4" /> Retirer de la validation
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={status.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "La notice ne sera plus visible par les patients jusqu'à sa nouvelle validation. Continuer ?",
                )
              )
                status.mutate("brouillon");
            }}
          >
            <Undo2 className="size-4" /> Dépublier pour modifier
          </Button>
        )
      }
    >
      <Button asChild variant="ghost" size="sm" className="mb-6">
        <Link to="/dashboard/medicaments">
          <ArrowLeft className="size-4" /> Retour
        </Link>
      </Button>

      {medicine.status === "brouillon" && medicine.review_note ? (
        <div className="mb-6 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <p className="font-semibold">Correction demandée par le validateur</p>
          <p className="mt-1 whitespace-pre-line">{medicine.review_note}</p>
        </div>
      ) : null}

      {locked ? (
        <div className="mb-6 flex gap-3 rounded-2xl border border-border bg-muted/60 p-4 text-sm">
          <Lock className="mt-0.5 size-4 shrink-0" />
          <p>
            {medicine.status === "soumis"
              ? "Notice en cours de validation : elle ne peut pas être modifiée. Retirez-la de la validation pour la corriger."
              : "Notice publiée : pour la modifier, dépubliez-la. Elle repassera par la validation."}
          </p>
        </div>
      ) : null}

      {isAdmin && medicine.status === "soumis" ? (
        <div className="mb-6 rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-4 text-primary" /> Décision du validateur
          </p>
          <Label htmlFor="review-note" className="mt-3 block">
            Commentaire pour le laboratoire (obligatoire pour une correction)
          </Label>
          <Textarea
            id="review-note"
            rows={3}
            maxLength={1000}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            className="mt-2"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" disabled={review.isPending} onClick={() => review.mutate("publie")}>
              Publier la version {medicine.version}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={review.isPending || reviewNote.trim().length === 0}
              onClick={() => review.mutate("refuse")}
            >
              Demander une correction
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <div className="space-y-2 rounded-2xl border border-border bg-card p-6 shadow-soft">
            <Label htmlFor="med-name">Nom du médicament</Label>
            <div className="flex gap-2">
              <Input
                id="med-name"
                disabled={locked}
                value={name}
                maxLength={160}
                onChange={(e) => setName(e.target.value)}
              />
              <Button
                disabled={
                  locked ||
                  rename.isPending ||
                  name.trim().length < 2 ||
                  name.trim() === medicine.name
                }
                onClick={() => rename.mutate()}
              >
                {rename.isPending ? "…" : "Enregistrer"}
              </Button>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
            {locked ? (
              data.imageUrl ? (
                <img
                  src={data.imageUrl}
                  alt={`Photo du médicament ${medicine.name}`}
                  className="size-24 rounded-lg border border-border object-cover"
                />
              ) : (
                <p className="text-sm text-muted-foreground">Aucune photo.</p>
              )
            ) : (
              <MedicineImageUpload
                previewUrl={data.imageUrl ?? null}
                onUploaded={(path) => image.mutate(path)}
              />
            )}
          </div>
          <Tabs value={lang} onValueChange={(v) => setLang(v as LangCode)}>
            <TabsList aria-label="Langue de la notice" className="h-12 rounded-xl">
              {LANGUAGES.map((l) => (
                <TabsTrigger
                  key={l.code}
                  value={l.code}
                  lang={LANGUAGE_NATIVE[l.code].html}
                  className="px-4"
                >
                  {LANGUAGE_NATIVE[l.code].label}
                  {data.notices.some((n) => n.language === l.code) ? null : (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                      · à rédiger
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
            {LANGUAGES.map((l) => (
              <TabsContent key={l.code} value={l.code} className="mt-4">
                <NoticeEditorForm
                  lang={l.code}
                  draft={draft}
                  setDraft={setDraft}
                  locked={locked}
                  saving={save.isPending}
                  onSave={() => save.mutate()}
                />
              </TabsContent>
            ))}
          </Tabs>
        </div>

        <aside
          aria-label="Aperçu, QR code et historique"
          className="space-y-5 xl:sticky xl:top-6 xl:self-start"
        >
          <section aria-labelledby="preview-title">
            <h2
              id="preview-title"
              className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              Aperçu patient, en direct
            </h2>
            <div className="mx-auto max-w-[340px] rounded-[2.6rem] bg-night p-2.5 shadow-lift">
              <div
                className="h-[560px] overflow-y-auto overscroll-contain rounded-[2.1rem]"
                tabIndex={0}
                aria-label="Aperçu de la notice"
              >
                <NoticeView
                  mode="preview"
                  language={lang}
                  onLanguageChange={setLang}
                  verified={medicine.status === "publie"}
                  imageUrl={data.imageUrl ?? null}
                  medicine={{ ...medicine, published_at: medicine.published_at }}
                  notices={[
                    ...data.notices
                      .filter((n) => n.language !== lang)
                      .map((n) => n as unknown as NoticeContent),
                    { ...draft, language: lang },
                  ]}
                />
              </div>
            </div>
          </section>
          <div className="rounded-2xl border border-border bg-card p-5 text-center shadow-soft">
            <h2 className="font-bold">QR code</h2>
            <div ref={qrRef} className="mt-4 flex justify-center rounded-xl bg-white p-4">
              <QRCodeSVG value={noticeUrl} size={148} />
            </div>
            <p className="mt-3 font-mono text-sm">{medicine.token}</p>
            <Button asChild variant="outline" size="sm" className="mt-4 w-full">
              <a href={`/m/${medicine.token}`} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" /> Voir la notice publique
              </a>
            </Button>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={handleDownloadPng}>
                <Download className="size-4" /> PNG
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadSvg}>
                <Download className="size-4" /> SVG
              </Button>
            </div>
            {medicine.status === "publie" ? (
              <Button
                variant="default"
                size="sm"
                className="mt-2 w-full"
                disabled={pdfLoading}
                onClick={handleDownloadPdf}
              >
                <Download className="size-4" />
                {pdfLoading ? "Génération…" : "Télécharger le QR (PDF)"}
              </Button>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Publiez la notice pour télécharger le QR code en PDF.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-bold">
              <ScanLine className="size-4 text-primary" /> Consultations
            </h2>
            <p className="font-display mt-2 text-3xl font-extrabold">{scans.length}</p>
            <p className="text-xs text-muted-foreground">Scans enregistrés (anonymes)</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-bold">
              <History className="size-4 text-primary" /> Versions
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {versions.length === 0 ? (
                <li className="text-muted-foreground">Aucune version publiée.</li>
              ) : (
                versions.map((v) => (
                  <li key={v.id} className="flex justify-between gap-3">
                    <span className="font-medium">v{v.version}</span>
                    <span className="text-muted-foreground">
                      {new Date(v.created_at).toLocaleDateString("fr-FR")}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="w-full text-destructive"
            disabled={destroy.isPending}
            onClick={() => {
              if (window.confirm("Supprimer définitivement ce médicament ?")) destroy.mutate();
            }}
          >
            <Trash2 className="size-4" /> Supprimer
          </Button>
        </aside>
      </div>
    </DashboardShell>
  );
}

async function qrToCanvas(svg: SVGSVGElement, size: number) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const svgData = new XMLSerializer().serializeToString(clone);
  const url = `data:image/svg+xml;base64,${window.btoa(unescape(encodeURIComponent(svgData)))}`;
  const img = new Image();
  img.width = size;
  img.height = size;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("QR illisible"));
    img.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);
  return canvas;
}
