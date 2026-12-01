import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Linkedin, Play, ScanLine } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import founderPhoto from "@/assets/mamadou-mbacke-niane.jpg.asset.json";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "SPIS — La notice de votre médicament, claire et dans votre langue" },
      {
        name: "description",
        content:
          "Scannez la boîte : écoutez, regardez ou lisez la notice validée par un pharmacien, en français, en wolof ou en anglais. Sans application.",
      },
      { property: "og:title", content: "SPIS — Chaque médicament mérite d'être compris" },
      {
        property: "og:description",
        content:
          "Notices de médicaments validées, en audio, en vidéo et en trois langues, par simple QR code.",
      },
    ],
  }),
  component: HomePage,
});

const CODE_PATTERN = /^[A-Z0-9]{6,8}$/;

const BARS = Array.from({ length: 48 }, (_, i) =>
  Math.round(10 + Math.abs(Math.sin(i * 1.7) * 46 + Math.sin(i * 0.43) * 32)),
);

function CodeForm() {
  const navigate = useNavigate();
  const inputId = useId();
  const hintId = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = code.replace(/[\s-]/g, "").toUpperCase();
    if (!CODE_PATTERN.test(clean)) {
      setError(
        "Le code compte 6 à 8 lettres ou chiffres. Il est imprimé sous le QR code de la boîte.",
      );
      return;
    }
    setError(null);
    void navigate({ to: "/m/$token", params: { token: clean } });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-9 max-w-xl">
      <label htmlFor={inputId} className="block text-base font-semibold text-on-night">
        Vous avez la boîte en main ? Saisissez le code imprimé sous le QR code
      </label>
      <div className="mt-3 flex flex-wrap gap-2 rounded-[1.4rem] border border-white/15 bg-white/[0.07] p-2">
        <input
          id={inputId}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ex. 8F72K9"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? hintId : undefined}
          className="h-14 min-w-0 flex-[1_1_14rem] rounded-2xl bg-white px-5 font-mono text-lg tracking-[0.15em] text-night uppercase placeholder:tracking-normal placeholder:normal-case placeholder:text-muted-foreground"
        />
        <Button
          type="submit"
          variant="mint"
          className="h-14 flex-1 rounded-2xl px-6 text-base sm:flex-none"
        >
          Ouvrir la notice
        </Button>
      </div>
      {error ? (
        <p id={hintId} role="alert" className="mt-3 text-sm font-medium text-[#ffb4b6]">
          {error}
        </p>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-sm text-on-night-muted">
          <ScanLine className="size-4" aria-hidden="true" /> ou visez le QR code avec l'appareil
          photo de votre téléphone
        </p>
      )}
    </form>
  );
}

function PhoneDemo() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-[36rem] w-full max-w-[30rem]">
      <div className="absolute left-0 top-16 hidden h-72 w-52 -rotate-[9deg] overflow-hidden rounded-2xl sm:block bg-gradient-to-br from-white to-[#dce7e1] shadow-deep">
        <div className="h-20 bg-emerald" />
        <p className="mx-4 mt-4 font-serif text-3xl leading-none text-night">Démocène</p>
        <p className="mx-4 mt-1 text-xs text-muted-foreground">500 mg · 20 comprimés</p>
        <svg viewBox="0 0 22 22" className="absolute bottom-4 right-4 size-16">
          <path
            fill="#07160F"
            d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM15 0h7v7h-7zM16 1v5h5V1zM17 2h3v3h-3zM0 15h7v7H0zM1 16v5h5v-5zM2 17h3v3H2zM9 0h2v2H9zM9 4h3v2H9zM8 8h2v2H8zM11 8h3v1h-3zM15 9h2v2h-2zM9 11h2v3H9zM12 12h3v2h-3zM17 12h2v2h-2zM9 16h2v2H9zM12 15h2v3h-2zM15 16h3v2h-3zM15 19h2v3h-2zM18 20h4v2h-4z"
          />
        </svg>
      </div>

      <div className="absolute left-1/2 top-0 -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0">
        <div className="w-[17.5rem] animate-float rounded-[2.9rem] border border-white/15 bg-night-soft p-2.5 shadow-deep">
          <div className="relative h-[34rem] overflow-hidden rounded-[2.3rem] bg-night">
            <div className="absolute inset-x-0 z-10 h-[3px] animate-scan bg-gradient-to-r from-transparent via-mint to-transparent shadow-[0_0_24px_6px_rgb(155_240_197/0.45)]" />
            <div className="px-4 pt-6">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.08] p-1 text-center text-xs font-semibold">
                <span className="py-2 text-on-night-muted">Français</span>
                <span className="rounded-lg bg-white py-2 text-night">Wolof</span>
                <span className="py-2 text-on-night-muted">English</span>
              </div>
              <p className="mt-5 font-serif text-[1.85rem] leading-none text-on-night">
                Démocène <em className="text-mint">500 mg</em>
              </p>
              <p className="mt-2.5 inline-flex rounded-full bg-mint/15 px-2.5 py-1 text-[11px] font-semibold text-mint">
                Notice vérifiée · v1.2
              </p>
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.07] p-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-10 items-center justify-center rounded-full bg-mint">
                    <Play className="size-4 fill-night text-night" />
                  </span>
                  <span className="text-[13px] font-semibold text-on-night">
                    Écouter · wolof
                    <br />
                    <span className="font-normal text-on-night-muted">3:12</span>
                  </span>
                </div>
                <div className="mt-2.5 flex h-6 items-center gap-[2px]">
                  {BARS.slice(0, 30).map((h, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-[2px]"
                      style={{
                        height: Math.max(4, h / 4),
                        background: i < 12 ? "var(--mint)" : "rgb(255 255 255 / 0.25)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-52 rounded-t-3xl bg-surface p-4 text-night">
              <p className="font-serif text-2xl leading-none">Votre journée</p>
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-xs font-semibold">
                {[
                  ["Matin", "bg-amber-soft"],
                  ["Midi", "bg-emerald-soft"],
                  ["Soir", "bg-indigo-soft"],
                ].map(([label, bg]) => (
                  <span key={label} className={`rounded-xl py-2.5 ${bg}`}>
                    {label}
                    <span className="mx-auto mt-1.5 block h-2 w-4 rounded-full bg-primary" />
                  </span>
                ))}
              </div>
              <p className="mt-3 rounded-xl bg-garnet px-3 py-2.5 text-xs font-semibold text-on-night">
                Ne le prenez pas si…
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-10 left-0 hidden max-w-[12rem] animate-float items-center sm:flex gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-xl [animation-delay:-2s]">
        <span className="flex size-9 items-center justify-center rounded-xl bg-emerald">
          <BadgeCheck className="size-5 text-white" />
        </span>
        <span className="text-sm leading-tight text-on-night">
          <strong>Validée par un pharmacien</strong>
          <br />
          <span className="text-on-night-muted">avant toute publication</span>
        </span>
      </div>
    </div>
  );
}

function HomePage() {
  const [photoOk, setPhotoOk] = useState(true);
  const photoRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // The image may already have failed before hydration attached onError.
    const img = photoRef.current;
    if (img && img.complete && img.naturalWidth === 0) setPhotoOk(false);
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="on-night relative overflow-hidden bg-night-glow text-on-night">
        <div aria-hidden="true" className="grid-lines pointer-events-none absolute inset-0" />
        <div className="container-page relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr]">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-mint/25 bg-mint/10 py-1.5 pl-1.5 pr-4 text-sm text-on-night">
              <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-night">
                Français · Wolof · English
              </span>
              Sans application
            </p>
            <h1 className="mt-7 font-serif text-[3.4rem] font-normal leading-[0.95] tracking-tight sm:text-7xl xl:text-[5.6rem]">
              Chaque médicament mérite d'être <em className="text-mint">compris.</em>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-on-night-muted md:text-xl">
              Scannez la boîte. Écoutez, regardez ou lisez la notice validée par un pharmacien, dans
              votre langue, sur n'importe quel téléphone.
            </p>
            <CodeForm />
          </div>
          <PhoneDemo />
        </div>
      </section>

      {/* Promises */}
      <section
        aria-label="Engagements"
        className="on-night border-t border-white/10 bg-night text-on-night-muted"
      >
        <ul className="container-page flex flex-wrap justify-between gap-x-10 gap-y-3 py-5 text-[0.95rem]">
          {[
            "Contenus validés par un pharmacien",
            "Aucune application à installer",
            "Léger, même en 3G",
            "Texte agrandissable",
            "Gratuit pour les patients",
          ].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-mint" />
              {t}
            </li>
          ))}
        </ul>
      </section>

      {/* Why */}
      <section className="bg-surface">
        <div className="container-page py-24 md:py-32">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-3xl font-serif text-5xl font-normal leading-none tracking-tight md:text-6xl">
              Pensée pour ceux qui ne lisent pas <em className="text-primary">les notices.</em>
            </h2>
            <p className="max-w-sm text-muted-foreground">
              Petits caractères, jargon, une seule langue : la notice papier laisse de côté beaucoup
              de patients. SPIS commence par ce qui compte.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-2">
            <article className="on-night relative overflow-hidden rounded-[2rem] bg-night p-8 text-on-night md:row-span-2 md:min-h-[32rem] md:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 -right-32 size-[26rem] rounded-full bg-[radial-gradient(closest-side,rgb(22_160_107/0.5),transparent)]"
              />
              <p className="relative text-xs font-semibold uppercase tracking-[0.14em] text-mint">
                Écouter
              </p>
              <h3 className="relative mt-3 font-serif text-4xl font-normal leading-none md:text-5xl">
                La notice lue à voix haute, en wolof.
              </h3>
              <p className="relative mt-4 max-w-md text-on-night-muted">
                Une voix humaine, découpée en chapitres : on va directement à la dose ou aux
                précautions.
              </p>
              <div
                aria-hidden="true"
                className="relative mt-12 flex h-28 items-center gap-1 md:absolute md:inset-x-10 md:bottom-10"
              >
                {BARS.map((h, i) => (
                  <span
                    key={i}
                    className="flex-1 origin-center rounded-[3px] motion-safe:animate-[wave_1.4s_ease-in-out_infinite]"
                    style={{
                      height: h,
                      animationDelay: `${(i % 8) * 0.11}s`,
                      background: i < 20 ? "var(--mint)" : "rgb(255 255 255 / 0.2)",
                    }}
                  />
                ))}
              </div>
            </article>

            <article className="rounded-[2rem] bg-card p-8 shadow-soft">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Comprendre
              </p>
              <h3 className="mt-3 font-serif text-3xl font-normal leading-tight md:text-4xl">
                La posologie en images, pas en phrases.
              </h3>
              <ul
                aria-label="Exemple : une prise le matin, le midi et le soir"
                className="mt-6 grid grid-cols-3 gap-2 text-center text-sm font-semibold"
              >
                {[
                  ["Matin", "bg-amber-soft"],
                  ["Midi", "bg-emerald-soft"],
                  ["Soir", "bg-indigo-soft"],
                ].map(([label, bg]) => (
                  <li key={label} className={`rounded-2xl py-4 ${bg}`}>
                    {label}
                    <span
                      aria-hidden="true"
                      className="mx-auto mt-2 block h-3 w-6 rounded-full bg-primary"
                    />
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-[2rem] bg-emerald-soft p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-ink">
                Faire confiance
              </p>
              <h3 className="mt-3 font-serif text-3xl font-normal leading-tight md:text-4xl">
                Chaque version est validée, datée, traçable.
              </h3>
              <dl className="mt-6 space-y-2 text-sm">
                <div className="flex justify-between rounded-xl bg-white px-4 py-3">
                  <dt className="font-semibold">Version 1.2</dt>
                  <dd className="text-emerald-ink">Validée le 14/07/2026</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-white/60 px-4 py-3 text-muted-foreground">
                  <dt>Version 1.1</dt>
                  <dd>Archivée</dd>
                </div>
              </dl>
            </article>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="bg-background">
        <div className="container-page py-24 md:py-28">
          <h2 className="font-serif text-5xl font-normal leading-none md:text-6xl">
            Trois gestes.
          </h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              [
                "Scannez la boîte",
                "L'appareil photo suffit. Pas de QR lisible ? Le code imprimé dessous ouvre la même notice.",
              ],
              [
                "Choisissez votre langue",
                "Français, wolof ou anglais. Votre choix est retenu pour les prochaines boîtes.",
              ],
              [
                "Écoutez l'essentiel",
                "La dose, les interdits, qui appeler. Le détail complet reste à un geste.",
              ],
            ].map(([title, text], i) => (
              <li key={title} className="relative border-t border-border pt-8">
                <span
                  aria-hidden="true"
                  className="absolute -top-3.5 left-0 flex size-7 items-center justify-center rounded-full bg-night text-xs font-bold text-mint"
                >
                  {i + 1}
                </span>
                <h3 className="text-xl font-semibold">
                  <span className="sr-only">Étape {i + 1} : </span>
                  {title}
                </h3>
                <p className="mt-2 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
          <Button asChild variant="outline" size="lg" className="mt-12 rounded-full">
            <Link to="/exemple">
              Voir un exemple de notice <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Labs */}
      <section className="bg-background px-3 pb-3 md:px-6 md:pb-6">
        <div className="on-night relative mx-auto max-w-[84rem] overflow-hidden rounded-[2.5rem] bg-night text-on-night">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-48 -top-48 size-[44rem] rounded-full bg-[radial-gradient(closest-side,rgb(22_160_107/0.38),transparent)]"
          />
          <div className="relative grid items-center gap-14 px-6 py-16 md:px-16 md:py-24 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
                Pour les laboratoires et distributeurs
              </p>
              <h2 className="mt-4 font-serif text-5xl font-normal leading-none tracking-tight md:text-6xl">
                Mettez à jour une notice sans réimprimer une boîte.
              </h2>
              <p className="mt-6 max-w-lg text-lg text-on-night-muted">
                Rédigez en trois langues, joignez vidéo et audio, envoyez en validation. Le QR code
                imprimé reste le même, la notice évolue.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button asChild variant="mint" size="lg" className="rounded-full">
                  <Link to="/auth">Demander un accès</Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="rounded-full border border-white/25 text-on-night hover:bg-white/10 hover:text-on-night"
                >
                  <Link to="/professionnels">Le circuit de validation</Link>
                </Button>
              </div>
            </div>
            <div aria-hidden="true" className="[perspective:1400px]">
              <div className="rounded-3xl bg-surface p-5 text-sm text-foreground shadow-deep [transform:rotateY(-14deg)_rotateX(6deg)]">
                <div className="flex items-center justify-between">
                  <strong className="text-base">Circuit de publication</strong>
                  <span className="rounded-full bg-night px-3 py-1 text-xs font-semibold text-mint">
                    12 notices
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl bg-white p-3">
                    <p className="text-muted-foreground">Brouillons</p>
                    <p className="font-serif text-4xl leading-none">3</p>
                  </div>
                  <div className="rounded-2xl bg-amber-soft p-3">
                    <p className="text-amber-ink">En validation</p>
                    <p className="font-serif text-4xl leading-none">2</p>
                  </div>
                  <div className="rounded-2xl bg-emerald-soft p-3">
                    <p className="text-emerald-ink">Publiées</p>
                    <p className="font-serif text-4xl leading-none">7</p>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between rounded-xl bg-white px-3.5 py-3">
                    <strong>Démocène 500 mg</strong>
                    <span className="font-semibold text-emerald-ink">Publiée</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white px-3.5 py-3">
                    <strong>Exemplium sirop</strong>
                    <span className="font-semibold text-amber-ink">En validation</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Founder */}
      <section className="bg-background">
        <div className="container-page flex flex-wrap items-center gap-10 py-24 md:gap-14">
          <div className="relative h-64 w-56 shrink-0 overflow-hidden rounded-t-full rounded-b-3xl bg-emerald-soft">
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center font-serif text-6xl text-emerald-ink"
            >
              MN
            </span>
            {photoOk ? (
              <img
                ref={photoRef}
                src={founderPhoto.url}
                alt="Portrait de Mamadou Mbacke NIANE"
                className="relative size-full object-cover"
                loading="lazy"
                onError={() => setPhotoOk(false)}
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-[1_1_28rem]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              À l'origine de SPIS
            </p>
            <h2 className="mt-3 font-serif text-5xl font-normal leading-none tracking-tight">
              Mamadou Mbacke NIANE, <em className="text-primary">pharmacien.</em>
            </h2>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Initiateur du projet Smart Patient Information System, pour que chaque patient
              comprenne son traitement, quelle que soit sa langue.
            </p>
            <a
              href="https://sn.linkedin.com/in/mamadou-mbacke-niane-786885199"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 font-semibold text-primary underline underline-offset-4 hover:no-underline"
            >
              <Linkedin className="size-4" aria-hidden="true" /> Profil LinkedIn
              <span className="sr-only"> (s'ouvre dans un nouvel onglet)</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
