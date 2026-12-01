/**
 * Données de DÉMONSTRATION uniquement — contenus fictifs.
 * Aucun contenu médical réel : un médicament et une posologie inventés,
 * affichés sur /exemple avec un bandeau « exemple fictif ».
 */
import type { NoticeContent, NoticeMedicine } from "@/components/notice/NoticeView";

export const DEMO_MEDICINE: NoticeMedicine = {
  name: "Démocène 500 mg",
  generic_name: "Substance de démonstration",
  dosage: "500 mg",
  form: "Comprimé pelliculé",
  presentation: "Boîte de 20 comprimés",
  manufacturer: "Laboratoire de démonstration",
  version: "1.2",
  published_at: "2026-07-14T10:00:00Z",
  token: "EXEMPLE1",
};

const base = {
  video_url: null,
  audio_url: null,
  dose_morning: 1,
  dose_noon: 1,
  dose_evening: 1,
  min_interval_hours: 4,
  max_per_day: 3,
};

export const DEMO_NOTICES: NoticeContent[] = [
  {
    ...base,
    language: "fr",
    dose_unit: "comprimé",
    intake_note: "Avec un grand verre d'eau, pendant le repas.",
    description: "Exemple fictif : cette fiche montre la présentation d'une notice sur SPIS.",
    indications: "Exemple fictif : soulage les douleurs légères et fait baisser la fièvre.",
    usage: "Avaler le comprimé entier, sans le croquer.",
    posology: "Exemple fictif : 1 comprimé matin, midi et soir, 3 comprimés maximum par jour.",
    contraindications:
      "Vous êtes allergique à l'un des composants\nVous avez une maladie grave du foie\nVous prenez déjà un médicament contenant la même substance",
    precautions:
      "Demandez conseil si vous êtes enceinte, si vous allaitez ou si vous buvez de l'alcool régulièrement.",
    side_effects: "Rarement : réaction de la peau. Arrêtez et consultez si une éruption apparaît.",
    storage: "À l'abri de la chaleur et de l'humidité, hors de portée des enfants.",
  },
  {
    ...base,
    language: "en",
    dose_unit: "tablet",
    intake_note: "With a full glass of water, during a meal.",
    description: "Fictional example showing how a notice looks on SPIS.",
    indications: "Fictional example: relieves mild pain and lowers fever.",
    usage: "Swallow the tablet whole, do not chew.",
    posology: "Fictional example: 1 tablet morning, noon and evening, 3 tablets a day at most.",
    contraindications:
      "You are allergic to any of the ingredients\nYou have a serious liver disease\nYou already take a medicine with the same substance",
    precautions: "Ask for advice if you are pregnant, breastfeeding or drink alcohol regularly.",
    side_effects: "Rarely: skin reaction. Stop and see a doctor if a rash appears.",
    storage: "Keep away from heat and moisture, out of the reach of children.",
  },
];
