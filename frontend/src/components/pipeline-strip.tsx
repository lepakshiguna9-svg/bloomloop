import { ChevronRight } from "lucide-react";
import type { Trace } from "@/lib/selectors";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CountText } from "@/components/motion-ui";

const STAGES: { key: keyof Trace; label: string; group: "projected" | "verified" }[] = [
  { key: "expected", label: "Forecast", group: "projected" },
  { key: "declared", label: "Declared", group: "projected" },
  { key: "allocated", label: "Allocated", group: "projected" },
  { key: "collected", label: "Collected", group: "verified" },
  { key: "received", label: "Received", group: "verified" },
  { key: "processed", label: "Processed", group: "verified" },
];

/**
 * BloomTrace quantities side by side. Forecast to allocated are plans and declarations;
 * collected to processed are weights recorded by partners. They are never merged.
 */
export function PipelineStrip({ trace, compact = false }: { trace: Trace; compact?: boolean }) {
  return (
    <div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:items-stretch lg:gap-0">
        {STAGES.map((s, i) => (
          <li key={s.key} className="flex lg:flex-1 lg:items-center">
            <div
              className={cn(
                "flex-1 rounded-2xl px-4",
                compact ? "py-2.5" : "py-4",
                s.group === "verified" ? "bg-forest text-mist" : "border border-forest/15 bg-cream/70 text-forest",
              )}
            >
              <p className={cn("text-xs font-bold uppercase", s.group === "verified" ? "text-sage" : "text-olive-2")}>{s.label}</p>
              <p className={cn("display mt-1 leading-none", compact ? "text-xl" : "text-[clamp(1.4rem,2.2vw,2rem)]", s.group === "verified" && "text-marigold")}>
                <CountText text={formatKg(trace[s.key])} />
              </p>
              {!compact && (
                <p className={cn("mt-1.5 text-xs", s.group === "verified" ? "text-sage" : "text-olive-2")}>
                  {s.group === "verified" ? "Recorded by partners" : "Planned or declared"}
                </p>
              )}
            </div>
            {i < STAGES.length - 1 && <ChevronRight className="mx-0.5 hidden size-4 shrink-0 self-center text-forest/30 lg:block" aria-hidden />}
          </li>
        ))}
      </ol>
    </div>
  );
}
