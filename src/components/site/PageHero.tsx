import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="on-night relative overflow-hidden bg-night-glow text-on-night">
      <div aria-hidden="true" className="grid-lines pointer-events-none absolute inset-0" />
      <div className="container-page relative animate-fade-up py-16 md:py-24">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">{eyebrow}</p>
        ) : null}
        <h1 className="mt-4 max-w-4xl font-serif text-5xl font-normal leading-[0.98] tracking-tight md:text-7xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-on-night-muted md:text-xl">
            {subtitle}
          </p>
        ) : null}
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}
