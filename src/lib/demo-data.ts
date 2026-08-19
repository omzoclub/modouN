/**
 * Données de DÉMONSTRATION uniquement — contenus fictifs.
 * Aucun contenu médical réel : tout contenu publié doit être vérifié et validé
 * conformément au processus réglementaire applicable.
 */

export type LangCode = "fr" | "wo" | "en";

export const LANGUAGES: { code: LangCode; flag: string; label: string; native: string }[] = [
  { code: "fr", flag: "🇫🇷", label: "Français", native: "Français" },
  { code: "wo", flag: "🇸🇳", label: "Wolof", native: "Wolof" },
  { code: "en", flag: "🇬🇧", label: "English", native: "English" },
];

export type NoticeContent = {
  language: LangCode;
  videoUrl: string | null;
  description: string;
  indications: string;
  usage: string;
  posology: string;
  contraindications: string;
  precautions: string;
  sideEffects: string;
  storage: string;
};

export type DemoMedicine = {
  token: string;
  name: string;
  genericName: string;
  dosage: string;
  form: string;
  presentation: string;
  manufacturer: string;
  distributor: string;
  reference: string;
  version: string;
  updatedAt: string;
  contents: NoticeContent[];
};

const DEMO_VIDEO = "https://cdn.jsdelivr.net/gh/mediaelement/mediaelement-files/big_buck_bunny.mp4";

export const DEMO_MEDICINES: DemoMedicine[] = [
  {
    token: "8F72K9",
    name: "DÉMOCÈNE 500 mg",
    genericName: "Substance de démonstration",
    dosage: "500 mg",
    form: "Comprimé pelliculé",
    presentation: "Boîte de 20 comprimés",
    manufacturer: "Laboratoire de démonstration",
    distributor: "Distributeur de démonstration",
    reference: "DEMO-0001",
    version: "1.2",
    updatedAt: "2026-07-14",
    contents: [
      {
        language: "fr",
        videoUrl: DEMO_VIDEO,
        description:
          "Contenu de démonstration. Cette fiche illustre la présentation d'une notice numérique sur la plateforme.",
        indications: "Exemple de rubrique « Indications » — contenu de démonstration.",
        usage: "Exemple de rubrique « Mode d'utilisation » — contenu de démonstration.",
        posology:
          "Exemple de rubrique « Posologie » — aucune posologie réelle n'est indiquée ici.",
        contraindications: "Exemple de rubrique « Contre-indications » — contenu de démonstration.",
        precautions: "Exemple de rubrique « Précautions » — contenu de démonstration.",
        sideEffects: "Exemple de rubrique « Effets indésirables » — contenu de démonstration.",
        storage: "Exemple de rubrique « Conservation » — contenu de démonstration.",
      },
      {
        language: "wo",
        videoUrl: DEMO_VIDEO,
        description: "Xibaar bu ñu wone ci misaal — contenu de démonstration en wolof.",
        indications: "Misaal — contenu de démonstration.",
        usage: "Misaal — contenu de démonstration.",
        posology: "Misaal — contenu de démonstration.",
        contraindications: "Misaal — contenu de démonstration.",
        precautions: "Misaal — contenu de démonstration.",
        sideEffects: "Misaal — contenu de démonstration.",
        storage: "Misaal — contenu de démonstration.",
      },
    ],
  },
];

export function findDemoMedicine(token: string) {
  return DEMO_MEDICINES.find((m) => m.token.toLowerCase() === token.toLowerCase());
}
