import type { LangCode } from "@/lib/notice-shared";

/**
 * Interface text of the patient notice, in the notice's own language.
 * Wolof: no validated translation yet, so it falls back to French and the
 * fallback text is marked lang="fr" for screen readers. Add a "wo" entry
 * here once a translator has validated it.
 */
const fr = {
  uiLang: "fr",
  enlarge: "Agrandir le texte",
  normalSize: "Texte normal",
  languageGroup: "Langue de la notice",
  unavailable: "non disponible",
  verified: "Notice vérifiée",
  verifiedBy: "par un pharmacien",
  version: "version",
  preview: "Aperçu — cette notice n'est pas encore validée.",
  listen: "Écouter la notice",
  pause: "Mettre la notice audio en pause",
  play: "Écouter la notice audio",
  seek: "Position dans la notice audio",
  audioError: "L'audio ne peut pas être lu sur cet appareil.",
  openFile: "Ouvrir le fichier",
  video: "Notice en vidéo",
  videoTitle: "Notice vidéo de",
  yourDay: "Votre journée",
  howToTake: "Comment le prendre",
  morning: "Matin",
  noon: "Midi",
  evening: "Soir",
  dose: "prise",
  minBetween: "minimum entre deux prises",
  maxPerDay: "maximum par jour",
  important: "Important",
  doNotTake: "Ne le prenez pas si…",
  everything: "Tout savoir",
  sections: {
    indications: "À quoi il sert",
    usage: "Comment l'utiliser",
    posology: "Posologie détaillée",
    precautions: "Précautions",
    side_effects: "Effets indésirables possibles",
    storage: "Conservation",
    description: "Description",
  },
  helpTitle: "Un doute, un effet inattendu ?",
  helpBody:
    "Votre pharmacien vous conseille gratuitement. Si un effet vous inquiète, arrêtez le traitement et parlez-en à un pharmacien ou à un médecin. En cas d'urgence, appelez les secours.",
  disclaimer: "Ces informations ne remplacent pas l'avis d'un professionnel de santé.",
  boxCode: "Code de la boîte :",
  missingTitle: "Pas encore disponible dans cette langue",
  existsIn: "Cette notice existe en :",
  empty: "Cette notice n'a encore aucun contenu.",
};

export type NoticeStrings = typeof fr;

const en: NoticeStrings = {
  uiLang: "en",
  enlarge: "Larger text",
  normalSize: "Normal text",
  languageGroup: "Notice language",
  unavailable: "not available",
  verified: "Verified notice",
  verifiedBy: "by a pharmacist",
  version: "version",
  preview: "Preview — this notice has not been validated yet.",
  listen: "Listen to the notice",
  pause: "Pause the audio notice",
  play: "Play the audio notice",
  seek: "Position in the audio notice",
  audioError: "The audio cannot be played on this device.",
  openFile: "Open the file",
  video: "Video notice",
  videoTitle: "Video notice for",
  yourDay: "Your day",
  howToTake: "How to take it",
  morning: "Morning",
  noon: "Noon",
  evening: "Evening",
  dose: "dose",
  minBetween: "at least between two doses",
  maxPerDay: "maximum per day",
  important: "Important",
  doNotTake: "Do not take it if…",
  everything: "Full notice",
  sections: {
    indications: "What it is for",
    usage: "How to use it",
    posology: "Detailed dosage",
    precautions: "Precautions",
    side_effects: "Possible side effects",
    storage: "Storage",
    description: "Description",
  },
  helpTitle: "A doubt, an unexpected effect?",
  helpBody:
    "Your pharmacist can advise you for free. If an effect worries you, stop the treatment and talk to a pharmacist or a doctor. In an emergency, call emergency services.",
  disclaimer: "This information does not replace the advice of a health professional.",
  boxCode: "Box code:",
  missingTitle: "Not available in this language yet",
  existsIn: "This notice exists in:",
  empty: "This notice has no content yet.",
};

const STRINGS: Partial<Record<LangCode, NoticeStrings>> = { fr, en };

export function noticeStrings(lang: LangCode): NoticeStrings {
  return STRINGS[lang] ?? fr;
}
