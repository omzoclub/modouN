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
  };
}

export function generateToken() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}
