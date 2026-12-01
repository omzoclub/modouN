/**
 * Types et constantes partagés (client + serveur) pour les notices.
 */

export type LangCode = "fr" | "wo" | "en";
export type MedicineStatus = "brouillon" | "soumis" | "publie";

export const LANGUAGES: { code: LangCode; flag: string; label: string }[] = [
  { code: "fr", flag: "🇫🇷", label: "Français" },
  { code: "wo", flag: "🇸🇳", label: "Wolof" },
  { code: "en", flag: "🇬🇧", label: "English" },
];

export const STATUS_LABEL: Record<MedicineStatus, string> = {
  brouillon: "Brouillon",
  soumis: "En validation",
  publie: "Publié",
};

export type NoticeRow = {
  id: string;
  language: LangCode;
  video_url: string | null;
  description: string;
  indications: string;
  usage: string;
  posology: string;
  contraindications: string;
  precautions: string;
  side_effects: string;
  storage: string;
  is_published: boolean;
  audio_url: string | null;
  dose_morning: number | null;
  dose_noon: number | null;
  dose_evening: number | null;
  dose_unit: string;
  min_interval_hours: number | null;
  max_per_day: number | null;
  intake_note: string;
};

export type MedicineRow = {
  id: string;
  token: string;
  name: string;
  generic_name: string;
  dosage: string;
  form: string;
  presentation: string;
  manufacturer: string;
  distributor: string;
  reference: string;
  status: MedicineStatus;
  version: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export const NOTICE_SECTIONS: { key: keyof NoticeRow; label: string; long?: boolean }[] = [
  { key: "description", label: "Description", long: true },
  { key: "indications", label: "Indications", long: true },
  { key: "usage", label: "Mode d'utilisation", long: true },
  { key: "posology", label: "Posologie", long: true },
  { key: "contraindications", label: "Contre-indications", long: true },
  { key: "precautions", label: "Précautions", long: true },
  { key: "side_effects", label: "Effets indésirables", long: true },
  { key: "storage", label: "Conservation" },
];

export function emptyNotice(language: LangCode): NoticeRow {
  return {
    id: "",
    language,
    video_url: null,
    description: "",
    indications: "",
    usage: "",
    posology: "",
    contraindications: "",
    precautions: "",
    side_effects: "",
    storage: "",
    is_published: false,
    audio_url: null,
    dose_morning: null,
    dose_noon: null,
    dose_evening: null,
    dose_unit: "",
    min_interval_hours: null,
    max_per_day: null,
    intake_note: "",
  };
}

/** True when the notice has at least one structured dose to draw. */
export function hasStructuredPosology(
  n: Pick<NoticeRow, "dose_morning" | "dose_noon" | "dose_evening">,
) {
  return [n.dose_morning, n.dose_noon, n.dose_evening].some((d) => typeof d === "number" && d > 0);
}

/** Splits a free-text list (one item per line or per "; ") into short items. */
export function toItems(text: string) {
  return text
    .split(/\n|;\s+|•/)
    .map((t) => t.replace(/^[\s\-–•*]+/, "").trim())
    .filter(Boolean);
}

/** Native names: each language is named in its own language. */
export const LANGUAGE_NATIVE: Record<LangCode, { label: string; html: string }> = {
  fr: { label: "Français", html: "fr" },
  wo: { label: "Wolof", html: "wo" },
  en: { label: "English", html: "en" },
};
