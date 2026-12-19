import { ChevronRight } from "lucide-react";
import type { Trace } from "@/lib/selectors";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";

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
                "flex-1 rounded-lg px-3",
                compact ? "py-2" : "py-3",
                s.group === "verified" ? "bg-forest/5" : "bg-stone-50",
              )}
            >
              <p className="text-xs text-stone-600">{s.label}</p>
              <p className={cn("font-semibold tabular-nums", compact ? "text-base" : "text-xl")}>
                {formatKg(trace[s.key])}
              </p>
              {!compact && (
                <p className={cn("text-xs", s.group === "verified" ? "text-forest" : "text-stone-500")}>
                  {s.group === "verified" ? "Recorded by partners" : "Planned or declared"}
                </p>
              )}
            </div>
            {i < STAGES.length - 1 && <ChevronRight className="mx-0.5 hidden size-4 shrink-0 self-center text-stone-400 lg:block" aria-hidden />}
          </li>
        ))}
      </ol>
    </div>
  );
}
