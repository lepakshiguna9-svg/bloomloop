import { cn } from "@/lib/utils";

/** Loop mark: a petal that closes back on itself. */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-9", className)}>
      <rect width="32" height="32" rx="9" fill={inverted ? "#f7f8f2" : "#163d2b"} />
      <path
        d="M16 7c4.5 3 6.2 7.4 4.6 11.2-1.1 2.6-3.2 4.3-4.6 4.8-1.4-.5-3.5-2.2-4.6-4.8C9.8 14.4 11.5 10 16 7Z"
        fill={inverted ? "#163d2b" : "#a8c3a0"}
      />
      <path d="M16 23v3.5M12.5 25.5c1.2.8 2.3 1 3.5 1s2.3-.2 3.5-1" stroke={inverted ? "#163d2b" : "#f7f8f2"} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ tagline = true, inverted = false }: { tagline?: boolean; inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark inverted={inverted} />
      <span className="leading-tight">
        <span className={cn("block text-base font-semibold", inverted ? "text-ivory" : "text-charcoal")}>BloomLoop</span>
        {tagline && (
          <span className={cn("block text-xs", inverted ? "text-sage" : "text-stone-600")}>
            From celebration to circulation
          </span>
        )}
      </span>
    </span>
  );
}
