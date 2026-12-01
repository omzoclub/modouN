import { cn } from "@/lib/utils";

/**
 * SPIS mark: the green pharmacy cross, with one QR-code module in the corner.
 * Decorative by default — the visible "SPIS" wordmark carries the name.
 */
export function LogoMark({ className, tone = "emerald" }: { className?: string | undefined; tone?: "emerald" | "night" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill={tone === "night" ? "#07160F" : "#16A06B"} />
      <path d="M13 7h6v6h6v6h-6v6h-6v-6H7v-6h6z" fill="#FFFFFF" />
      <path d="M22.5 22.5h4v4h-4z" fill={tone === "night" ? "#9BF0C5" : "#07160F"} />
    </svg>
  );
}

export function Logo({ className, markClassName }: { className?: string | undefined; markClassName?: string | undefined }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span className="text-lg font-bold tracking-tight">SPIS</span>
    </span>
  );
}
