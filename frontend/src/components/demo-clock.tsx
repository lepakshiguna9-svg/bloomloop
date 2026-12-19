import { Clock } from "lucide-react";
import { DEMO_NOW } from "@/lib/demo/seed";
import { formatDateTime } from "@/lib/format";

export function DemoClock() {
  return (
    <p className="mb-6 flex items-center gap-1.5 text-xs text-stone-600">
      <Clock className="size-3.5" aria-hidden />
      Demo clock: {formatDateTime(DEMO_NOW)} IST. Synthetic data, saved in this browser.
    </p>
  );
}
