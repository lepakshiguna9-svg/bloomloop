import { cn } from "@/lib/utils";

/** One petal of the mark, pointing up from the centre, tip hooked clockwise. */
export const PETAL =
  "M2,-6 C11,-9 16,-18 15,-27 C14.5,-33 12,-36 15,-41 C9,-41.5 5,-39.5 2,-38 C-8,-35 -14,-26 -11.5,-16.5 C-9.5,-10 -4.5,-7 2,-6 Z";

/**
 * BloomLoop mark: five marigold petals chasing each other round a circle, a flower and a
 * cycle at once. `inverted` drops the olive disc for use on dark grounds.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  const ground = "#282c20";
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("size-9", className)}>
      {!inverted && <circle cx="50" cy="50" r="48" fill={ground} />}
      <g transform="translate(50 50) rotate(-8)" fill="#ffb703" stroke={inverted ? "none" : ground} strokeWidth={2.6} strokeLinejoin="round">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={PETAL} transform={`rotate(${a})`} />
        ))}
      </g>
    </svg>
  );
}

export function Logo({ tagline = true, inverted = false }: { tagline?: boolean; inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark inverted={inverted} />
      <span className="leading-[0.9]">
        <span className={cn("block text-base uppercase", inverted ? "text-ivory" : "text-charcoal")}>
          <span className="font-light [font-stretch:115%]">Bloom</span>
          <span className="font-extrabold [font-stretch:125%]">Loop</span>
        </span>
        {tagline && (
          <span className={cn("mt-1 block text-xs", inverted ? "text-sage" : "text-stone-600")}>
            From celebration to circulation
          </span>
        )}
      </span>
    </span>
  );
}
