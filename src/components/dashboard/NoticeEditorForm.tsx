import { Minus, Plus } from "lucide-react";
import type { Dispatch, ReactNode, SetStateAction } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { LangCode, NoticeRow } from "@/lib/notice-shared";

const TEXT_SECTIONS: { key: keyof NoticeRow; label: string; hint?: string; rows: number }[] = [
  { key: "indications", label: "À quoi il sert", rows: 3 },
  { key: "usage", label: "Comment l'utiliser", rows: 3 },
  {
    key: "posology",
    label: "Posologie détaillée",
    hint: "Texte complet : âges, adaptations, durée du traitement.",
    rows: 4,
  },
  { key: "precautions", label: "Précautions", rows: 3 },
  { key: "side_effects", label: "Effets indésirables", rows: 3 },
  { key: "storage", label: "Conservation", rows: 2 },
  { key: "description", label: "Description", rows: 3 },
];

const SLOTS = [
  { key: "dose_morning", label: "Matin", tint: "bg-amber-soft" },
  { key: "dose_noon", label: "Midi", tint: "bg-emerald-soft" },
  { key: "dose_evening", label: "Soir", tint: "bg-indigo-soft" },
] as const;

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-3xl bg-card p-5 shadow-soft md:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 aria-hidden="true" className="text-lg font-semibold">
          {title}
        </h3>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function toIntOrNull(value: string, max: number) {
  if (value.trim() === "") return null;
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), max) : null;
}

export function NoticeEditorForm({
  lang,
  draft,
  setDraft,
  locked,
  saving,
  onSave,
}: {
  lang: LangCode;
  draft: NoticeRow;
  setDraft: Dispatch<SetStateAction<NoticeRow>>;
  locked: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  const id = (name: string) => `${name}-${lang}`;
  const set = <K extends keyof NoticeRow>(key: K, value: NoticeRow[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <Group title="Vidéo et audio" hint="Liens https:// — YouTube, Vimeo, Google Drive ou fichier">
        <div className="space-y-2">
          <Label htmlFor={id("video")}>Vidéo explicative</Label>
          <Input
            id={id("video")}
            type="url"
            inputMode="url"
            disabled={locked}
            value={draft.video_url ?? ""}
            placeholder="https://…"
            onChange={(e) => set("video_url", e.target.value.trim() || null)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={id("audio")}>Notice audio (MP3, M4A)</Label>
          <Input
            id={id("audio")}
            type="url"
            inputMode="url"
            disabled={locked}
            value={draft.audio_url ?? ""}
            placeholder="https://…/notice.mp3"
            aria-describedby={id("audio-hint")}
            onChange={(e) => set("audio_url", e.target.value.trim() || null)}
          />
          <p id={id("audio-hint")} className="text-xs text-muted-foreground">
            Une voix humaine qui lit l'essentiel : dose, interdits, effets à surveiller.
          </p>
        </div>
      </Group>

      <Group title="Votre journée" hint="Ce que le patient voit en images">
        <div className="grid gap-3 sm:grid-cols-3">
          {SLOTS.map((slot) => {
            const value = draft[slot.key] ?? 0;
            return (
              <div key={slot.key} className={`rounded-2xl p-3 ${slot.tint}`}>
                <Label htmlFor={id(slot.key)} className="font-semibold">
                  {slot.label}
                </Label>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={locked || value <= 0}
                    aria-label={`Retirer une prise, ${slot.label.toLowerCase()}`}
                    onClick={() => set(slot.key, Math.max(0, value - 1))}
                  >
                    <Minus />
                  </Button>
                  <Input
                    id={id(slot.key)}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={6}
                    disabled={locked}
                    value={value}
                    onChange={(e) =>
                      set(
                        slot.key,
                        Math.min(6, Math.max(0, Math.round(Number(e.target.value) || 0))),
                      )
                    }
                    className="h-11 w-16 bg-white text-center font-serif text-2xl md:text-2xl"
                  />
                  <Button
                    type="button"
                    variant="night"
                    size="icon"
                    disabled={locked || value >= 6}
                    aria-label={`Ajouter une prise, ${slot.label.toLowerCase()}`}
                    onClick={() => set(slot.key, Math.min(6, value + 1))}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor={id("unit")}>Unité</Label>
            <Input
              id={id("unit")}
              disabled={locked}
              maxLength={60}
              placeholder="comprimé, gélule, mesure de 5 ml…"
              value={draft.dose_unit}
              onChange={(e) => set("dose_unit", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={id("interval")}>Intervalle minimum (heures)</Label>
            <Input
              id={id("interval")}
              type="number"
              inputMode="numeric"
              min={1}
              max={48}
              disabled={locked}
              value={draft.min_interval_hours ?? ""}
              onChange={(e) => set("min_interval_hours", toIntOrNull(e.target.value, 48))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={id("max")}>Maximum par jour</Label>
            <Input
              id={id("max")}
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              disabled={locked}
              value={draft.max_per_day ?? ""}
              onChange={(e) => set("max_per_day", toIntOrNull(e.target.value, 24))}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={id("intake")}>Consigne de prise</Label>
          <Input
            id={id("intake")}
            disabled={locked}
            maxLength={300}
            placeholder="Avec un grand verre d'eau, pendant le repas."
            value={draft.intake_note}
            onChange={(e) => set("intake_note", e.target.value)}
          />
        </div>
      </Group>

      <Group title="Ne le prenez pas si…" hint="Une contre-indication par ligne">
        <Label htmlFor={id("contraindications")} className="sr-only">
          Contre-indications, une par ligne
        </Label>
        <Textarea
          id={id("contraindications")}
          disabled={locked}
          rows={4}
          maxLength={4000}
          value={draft.contraindications}
          onChange={(e) => set("contraindications", e.target.value)}
        />
      </Group>

      <Group title="Tout savoir">
        {TEXT_SECTIONS.map((section) => (
          <div key={section.key} className="space-y-2">
            <Label htmlFor={id(section.key)}>{section.label}</Label>
            <Textarea
              id={id(section.key)}
              disabled={locked}
              rows={section.rows}
              maxLength={4000}
              aria-describedby={section.hint ? id(`${section.key}-hint`) : undefined}
              value={String(draft[section.key] ?? "")}
              onChange={(e) =>
                setDraft((d) => ({ ...d, [section.key]: e.target.value }) as NoticeRow)
              }
            />
            {section.hint ? (
              <p id={id(`${section.key}-hint`)} className="text-xs text-muted-foreground">
                {section.hint}
              </p>
            ) : null}
          </div>
        ))}
      </Group>

      <div className="sticky bottom-3 z-10 flex justify-end">
        <Button
          type="submit"
          size="lg"
          variant="night"
          disabled={locked || saving}
          className="shadow-lift"
        >
          {saving ? "Enregistrement…" : "Enregistrer la notice"}
        </Button>
      </div>
    </form>
  );
}
