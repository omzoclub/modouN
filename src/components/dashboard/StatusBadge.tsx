import { STATUS_LABEL, type MedicineStatus } from "@/lib/notice-shared";
import { cn } from "@/lib/utils";

const STYLE: Record<MedicineStatus, { badge: string; dot: string }> = {
  publie: { badge: "bg-emerald-soft text-emerald-ink", dot: "bg-primary" },
  soumis: { badge: "bg-amber-soft text-amber-ink", dot: "bg-warning" },
  brouillon: { badge: "bg-muted text-foreground", dot: "bg-[#8fa79b]" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: MedicineStatus;
  className?: string | undefined;
}) {
  const s = STYLE[status] ?? STYLE.brouillon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        s.badge,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", s.dot)} />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** FR / WO / EN chips: full, partial (no video/audio) or missing. */
export function LanguageChips({ present }: { present: string[] }) {
  return (
    <ul className="flex gap-1.5" aria-label="Langues de la notice">
      {(["fr", "wo", "en"] as const).map((code) => {
        const ok = present.includes(code);
        return (
          <li
            key={code}
            className={cn(
              "flex h-6 w-8 items-center justify-center rounded-md text-[11px] font-bold uppercase",
              ok
                ? "bg-emerald-soft text-emerald-ink"
                : "border border-dashed border-input text-muted-foreground",
            )}
          >
            {code}
            <span className="sr-only">{ok ? " : rédigée" : " : manquante"}</span>
          </li>
        );
      })}
    </ul>
  );
}
