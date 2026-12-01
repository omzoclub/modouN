import { AlertTriangle, BadgeCheck, ChevronDown, Clock, Droplets, Type } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";

import { LogoMark } from "@/components/brand/Logo";
import { NoticeAudioPlayer } from "@/components/notice/NoticeAudioPlayer";
import { NoticeVideoPlayer } from "@/components/notice/NoticeVideoPlayer";
import {
  hasStructuredPosology,
  LANGUAGE_NATIVE,
  LANGUAGES,
  toItems,
  type LangCode,
  type NoticeRow,
} from "@/lib/notice-shared";
import { noticeStrings, type NoticeStrings } from "@/lib/notice-i18n";
import { cn } from "@/lib/utils";

export type NoticeMedicine = {
  name: string;
  generic_name: string;
  dosage: string;
  form: string;
  presentation: string;
  manufacturer: string;
  version: string;
  published_at: string | null;
  token: string;
};

export type NoticeContent = Pick<
  NoticeRow,
  | "language"
  | "video_url"
  | "audio_url"
  | "description"
  | "indications"
  | "usage"
  | "posology"
  | "contraindications"
  | "precautions"
  | "side_effects"
  | "storage"
  | "dose_morning"
  | "dose_noon"
  | "dose_evening"
  | "dose_unit"
  | "min_interval_hours"
  | "max_per_day"
  | "intake_note"
>;

const LANG_KEY = "spis.lang";
const SIZE_KEY = "spis.textsize";

function readPref(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writePref(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode or storage disabled: the choice simply isn't remembered */
  }
}

function pickInitialLanguage(available: LangCode[]): LangCode | null {
  if (available.length === 0) return null;
  const saved = readPref(LANG_KEY) as LangCode | null;
  if (saved && available.includes(saved)) return saved;
  const nav = typeof navigator === "undefined" ? "" : navigator.language.slice(0, 2);
  const fromDevice = (["fr", "wo", "en"] as const).find((l) => l === nav);
  if (fromDevice && available.includes(fromDevice)) return fromDevice;
  return available.includes("fr") ? "fr" : (available[0] ?? null);
}

const DETAIL_SECTIONS = [
  "indications",
  "usage",
  "posology",
  "precautions",
  "side_effects",
  "storage",
  "description",
] as const;

function plural(n: number, unit: string, fallback: string) {
  const u = unit.trim() || fallback;
  if (n <= 1 || u.endsWith("s") || u.endsWith("x")) return `${n} ${u}`;
  return `${n} ${u.replace(/^(\S+)/, "$1s")}`;
}

/**
 * The patient-facing notice. Used on the public QR page (mode "public") and
 * as the live preview in the lab editor (mode "preview", language controlled).
 */
export function NoticeView({
  medicine,
  notices,
  imageUrl,
  mode = "public",
  language,
  onLanguageChange,
  verified = true,
}: {
  medicine: NoticeMedicine;
  notices: NoticeContent[];
  imageUrl: string | null;
  mode?: "public" | "preview";
  language?: LangCode | undefined;
  onLanguageChange?: ((lang: LangCode) => void) | undefined;
  verified?: boolean;
}) {
  const available = LANGUAGES.map((l) => l.code).filter((c) =>
    notices.some((n) => n.language === c),
  );
  const [ownLang, setOwnLang] = useState<LangCode | null>(null);
  const [large, setLarge] = useState(false);
  const headingId = useId();

  useEffect(() => {
    if (mode !== "public") return;
    setOwnLang(pickInitialLanguage(available));
    setLarge(readPref(SIZE_KEY) === "large");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  const lang = mode === "preview" ? (language ?? "fr") : (ownLang ?? available[0] ?? "fr");
  const content = notices.find((n) => n.language === lang);
  const native = LANGUAGE_NATIVE[lang];
  const t = noticeStrings(lang);

  useEffect(() => {
    if (mode === "public" && ownLang && onLanguageChange) onLanguageChange(ownLang);
  }, [mode, ownLang, onLanguageChange]);

  function choose(code: LangCode) {
    if (mode === "preview") {
      onLanguageChange?.(code);
      return;
    }
    setOwnLang(code);
    writePref(LANG_KEY, code);
  }

  function toggleSize() {
    const next = !large;
    setLarge(next);
    if (mode === "public") writePref(SIZE_KEY, next ? "large" : "normal");
  }

  const contraindications = content ? toItems(content.contraindications) : [];
  const details = content
    ? DETAIL_SECTIONS.filter((key) => {
        if (key === "posology" && !hasStructuredPosology(content)) return false;
        return String(content[key] ?? "").trim().length > 0;
      })
    : [];
  const details_meta = [medicine.generic_name, medicine.dosage, medicine.form]
    .filter(Boolean)
    .join(" · ");
  const published = medicine.published_at
    ? new Date(medicine.published_at).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : null;

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "bg-surface text-foreground",
        mode === "preview"
          ? large
            ? "text-[16px]"
            : "text-[13.5px]"
          : large
            ? "text-[19px]"
            : "text-[16px]",
      )}
    >
      {/* ——— Hero ——— */}
      <section className="on-night relative overflow-hidden bg-night-glow px-[1.15em] pb-[4.2em] pt-[1em] text-on-night">
        <div
          aria-hidden="true"
          className="grid-lines pointer-events-none absolute inset-0 opacity-60"
        />
        <div className="relative mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <LogoMark className="size-[1.9em]" />
              <span className="text-[1.1em] font-bold tracking-tight">SPIS</span>
            </span>
            <button
              type="button"
              onClick={toggleSize}
              aria-pressed={large}
              className="flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 text-[0.9em] font-semibold"
            >
              <Type className="size-[1.1em]" aria-hidden="true" />
              <span lang={t.uiLang}>{large ? t.normalSize : t.enlarge}</span>
            </button>
          </div>

          <div
            role="group"
            aria-label={t.languageGroup}
            className="mt-[1em] grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/[0.07] p-1"
          >
            {LANGUAGES.map((l) => {
              const active = l.code === lang;
              const missing = !available.includes(l.code);
              return (
                <button
                  key={l.code}
                  type="button"
                  lang={LANGUAGE_NATIVE[l.code].html}
                  aria-pressed={active}
                  onClick={() => choose(l.code)}
                  className={cn(
                    "min-h-11 rounded-xl px-2 text-[0.95em] font-semibold transition-colors",
                    active
                      ? "bg-white text-night shadow-sm"
                      : "text-on-night-muted hover:bg-white/10 hover:text-on-night",
                  )}
                >
                  {LANGUAGE_NATIVE[l.code].label}
                  {missing ? (
                    <span className="sr-only" lang={t.uiLang}>
                      {" "}
                      ({t.unavailable})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-[1.6em] flex animate-fade-up items-center gap-[1.1em]">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`Boîte de ${medicine.name}`}
                className="size-[6.2em] shrink-0 rounded-2xl bg-white object-cover shadow-deep"
              />
            ) : (
              <PackShot name={medicine.name} dosage={medicine.dosage} />
            )}
            <div className="min-w-0">
              <h1
                id={headingId}
                className="font-serif text-[2.35em] font-normal leading-[0.98] tracking-normal"
              >
                {medicine.name}
              </h1>
              {details_meta ? (
                <p className="mt-2 text-[0.92em] text-on-night-muted">{details_meta}</p>
              ) : null}
              {medicine.manufacturer ? (
                <p className="text-[0.92em] text-on-night-muted">{medicine.manufacturer}</p>
              ) : null}
            </div>
          </div>

          {verified ? (
            <p className="mt-[1.1em] flex items-start gap-2.5 rounded-2xl border border-mint/30 bg-mint/10 px-3.5 py-2.5 text-[0.88em] text-on-night">
              <BadgeCheck className="mt-px size-[1.3em] shrink-0 text-mint" aria-hidden="true" />
              <span lang={t.uiLang}>
                <strong>{t.verified}</strong> {t.verifiedBy} · {t.version} {medicine.version}
                {published ? ` · ${published}` : ""}
              </span>
            </p>
          ) : (
            <p
              lang={t.uiLang}
              className="mt-[1.1em] rounded-2xl border border-white/20 bg-white/[0.06] px-3.5 py-2.5 text-[0.88em]"
            >
              {t.preview}
            </p>
          )}

          {content?.audio_url ? (
            <div className="mt-[0.9em]">
              <NoticeAudioPlayer
                src={content.audio_url}
                languageLabel={native.label}
                lang={native.html}
                t={t}
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* ——— Content sheet ——— */}
      <div
        lang={native.html}
        className="relative -mt-[2.2em] rounded-t-[2em] bg-surface px-[1em] pb-[2.4em] pt-[1.6em] font-reading"
      >
        <div className="mx-auto flex max-w-xl flex-col gap-[0.9em]">
          {!content ? (
            <Card>
              <h2 lang={t.uiLang} className="font-serif text-[1.6em] font-normal leading-tight">
                {t.missingTitle}
              </h2>
              <p lang={t.uiLang} className="mt-2 text-muted-foreground">
                {available.length > 0 ? t.existsIn : t.empty}
              </p>
              {available.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {available.map((c) => (
                    <button
                      key={c}
                      type="button"
                      lang={LANGUAGE_NATIVE[c].html}
                      onClick={() => choose(c)}
                      className="min-h-11 rounded-full bg-night px-5 font-semibold text-white"
                    >
                      {LANGUAGE_NATIVE[c].label}
                    </button>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : (
            <>
              {content.video_url ? (
                <section aria-label={t.video}>
                  <NoticeVideoPlayer
                    src={content.video_url}
                    title={`${t.videoTitle} ${medicine.name}`}
                    lang={native.html}
                  />
                </section>
              ) : null}

              <Posology content={content} t={t} />

              {contraindications.length > 0 ? (
                <section
                  aria-labelledby={`${headingId}-ci`}
                  className="on-night relative overflow-hidden rounded-[1.6em] bg-garnet p-[1.2em] text-on-night"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-[radial-gradient(closest-side,rgb(229_72_77/0.45),transparent)]"
                  />
                  <p className="relative flex items-center gap-2 text-[0.78em] font-bold uppercase tracking-[0.1em] text-[#ff9c9f]">
                    <AlertTriangle className="size-[1.2em]" aria-hidden="true" />{" "}
                    <span lang={t.uiLang}>{t.important}</span>
                  </p>
                  <h2
                    id={`${headingId}-ci`}
                    lang={t.uiLang}
                    className="relative mt-1 font-serif text-[1.75em] font-normal leading-none"
                  >
                    {t.doNotTake}
                  </h2>
                  <ul className="relative mt-[0.8em] flex flex-col gap-2">
                    {contraindications.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3"
                      >
                        <span
                          aria-hidden="true"
                          className="flex size-[2.1em] shrink-0 items-center justify-center rounded-xl bg-danger font-bold"
                        >
                          {i + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {details.length > 0 ? (
                <Card className="p-2">
                  <h2
                    lang={t.uiLang}
                    className="px-3 pb-1 pt-3 font-serif text-[1.75em] font-normal leading-none"
                  >
                    {t.everything}
                  </h2>
                  {details.map((key, i) => (
                    <details
                      key={key}
                      className="group border-t border-border first-of-type:border-t-0"
                      open={i === 0}
                    >
                      <summary className="flex min-h-[3.6em] cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2 font-bold [&::-webkit-details-marker]:hidden">
                        <span
                          aria-hidden="true"
                          className="w-7 font-serif text-[1.45em] font-normal text-primary"
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1" lang={t.uiLang}>
                          {t.sections[key]}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex size-8 items-center justify-center rounded-lg bg-surface transition-transform group-open:rotate-180"
                        >
                          <ChevronDown className="size-4" />
                        </span>
                      </summary>
                      <p className="whitespace-pre-line px-3 pb-4 pl-[3.4em] text-[#2e4238]">
                        {String(content[key])}
                      </p>
                    </details>
                  ))}
                </Card>
              ) : null}
            </>
          )}

          <section className="rounded-[1.6em] bg-emerald-soft p-[1.2em]">
            <h2 lang={t.uiLang} className="font-serif text-[1.6em] font-normal leading-tight">
              {t.helpTitle}
            </h2>
            <p lang={t.uiLang} className="mt-2 text-emerald-ink">
              {t.helpBody}
            </p>
          </section>

          <p lang={t.uiLang} className="px-1 text-[0.82em] text-muted-foreground">
            {t.disclaimer} {t.boxCode}{" "}
            <strong className="font-mono tracking-[0.12em] text-foreground">
              {medicine.token}
            </strong>
          </p>
        </div>
      </div>
    </article>
  );
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[1.6em] bg-card p-[1.2em] shadow-soft", className)}>
      {children}
    </section>
  );
}

function Posology({ content, t }: { content: NoticeContent; t: NoticeStrings }) {
  const titleId = useId();
  if (!hasStructuredPosology(content)) {
    if (!content.posology.trim()) return null;
    return (
      <Card>
        <h2
          id={titleId}
          lang={t.uiLang}
          className="font-serif text-[1.75em] font-normal leading-none"
        >
          {t.howToTake}
        </h2>
        <p className="mt-3 whitespace-pre-line">{content.posology}</p>
        {content.intake_note ? <IntakeNote text={content.intake_note} /> : null}
      </Card>
    );
  }

  const unit = content.dose_unit || t.dose;
  const slots = [
    {
      label: t.morning,
      n: content.dose_morning ?? 0,
      x: 62,
      y: 68,
      ring: "#F2A93B",
      fill: "#FFF4E0",
      tint: "bg-amber-soft",
    },
    {
      label: t.noon,
      n: content.dose_noon ?? 0,
      x: 160,
      y: 44,
      ring: "#16A06B",
      fill: "#E3F5EC",
      tint: "bg-emerald-soft",
    },
    {
      label: t.evening,
      n: content.dose_evening ?? 0,
      x: 258,
      y: 68,
      ring: "#3B4FA0",
      fill: "#E9ECF8",
      tint: "bg-indigo-soft",
    },
  ];
  const summary = slots
    .filter((s) => s.n > 0)
    .map((s) => `${s.label} : ${plural(s.n, unit, t.dose)}`)
    .join(", ");

  return (
    <Card>
      <h2
        id={titleId}
        lang={t.uiLang}
        className="font-serif text-[1.75em] font-normal leading-none"
      >
        {t.yourDay}
      </h2>
      <p className="sr-only">{summary}.</p>
      <svg viewBox="0 0 320 120" className="mt-3 block w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${titleId}-arc`} x1="0" x2="1">
            <stop offset="0" stopColor="#F2A93B" />
            <stop offset="0.5" stopColor="#16A06B" />
            <stop offset="1" stopColor="#3B4FA0" />
          </linearGradient>
        </defs>
        <path
          d="M20 112 Q160 -30 300 112"
          fill="none"
          stroke="#E4EBE7"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M20 112 Q160 -30 300 112"
          fill="none"
          stroke={`url(#${titleId}-arc)`}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="2 9"
        />
        {slots.map((s) => (
          <g key={s.label} opacity={s.n > 0 ? 1 : 0.35}>
            <circle cx={s.x} cy={s.y} r="17" fill={s.fill} stroke={s.ring} strokeWidth="2.5" />
            {s.n > 0 ? (
              <rect x={s.x - 9} y={s.y - 5} width="18" height="10" rx="5" fill="#0E7A55" />
            ) : null}
          </g>
        ))}
      </svg>
      <ul className="mt-1 grid grid-cols-3 gap-2 text-center">
        {slots.map((s) => (
          <li
            key={s.label}
            aria-hidden="true"
            className={cn("rounded-2xl px-1 py-3", s.n > 0 ? s.tint : "bg-surface opacity-70")}
          >
            <span className="block font-bold" lang={t.uiLang}>
              {s.label}
            </span>
            <span className="block font-serif text-[2em] leading-none">{s.n}</span>
            <span className="block text-[0.8em] text-muted-foreground">
              {s.n > 1 ? plural(s.n, unit, t.dose).replace(/^\d+ /, "") : unit}
            </span>
          </li>
        ))}
      </ul>
      {content.min_interval_hours || content.max_per_day ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {content.min_interval_hours ? (
            <p className="flex items-center gap-2 rounded-2xl bg-surface p-3 text-[0.9em]">
              <Clock className="size-[1.2em] shrink-0 text-primary" aria-hidden="true" />
              <span>
                <strong className="font-serif text-[1.5em] font-normal">
                  {content.min_interval_hours} h
                </strong>{" "}
                <span lang={t.uiLang}>{t.minBetween}</span>
              </span>
            </p>
          ) : null}
          {content.max_per_day ? (
            <p className="flex items-center gap-2 rounded-2xl bg-surface p-3 text-[0.9em]">
              <AlertTriangle className="size-[1.2em] shrink-0 text-primary" aria-hidden="true" />
              <span>
                <strong className="font-serif text-[1.5em] font-normal">
                  {content.max_per_day}
                </strong>{" "}
                <span lang={t.uiLang}>{t.maxPerDay}</span>
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
      {content.intake_note ? <IntakeNote text={content.intake_note} /> : null}
    </Card>
  );
}

function IntakeNote({ text }: { text: string }) {
  return (
    <p className="mt-3 flex items-center gap-2 text-[0.95em]">
      <Droplets className="size-[1.2em] shrink-0 text-primary" aria-hidden="true" />
      {text}
    </p>
  );
}

function PackShot({ name, dosage }: { name: string; dosage: string }) {
  return (
    <div aria-hidden="true" className="h-[7.4em] w-[6.4em] shrink-0 [perspective:420px]">
      <div className="relative ml-[0.6em] h-[7em] w-[4.9em] [transform:rotateY(-24deg)_rotateX(6deg)] [transform-style:preserve-3d]">
        <div className="absolute inset-0 overflow-hidden rounded-md bg-gradient-to-br from-white to-[#e6eeea] shadow-deep">
          <div className="h-[1.9em] bg-emerald" />
          <p className="px-1.5 pt-1.5 text-[0.55em] font-bold leading-tight text-night">
            {name}
            <br />
            <span className="font-medium text-muted-foreground">{dosage}</span>
          </p>
        </div>
        <div className="absolute right-[-1em] top-0 h-full w-[1em] origin-left rounded-r bg-[#c9d8d0] [transform:rotateY(90deg)]" />
      </div>
    </div>
  );
}
