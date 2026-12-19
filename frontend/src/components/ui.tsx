import type { ReactNode } from "react";
import type { Condition, SolverStatus } from "@/lib/types";
import { conditionLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-balance">{title}</h1>
        {description && (
          <p className="mt-1 max-w-prose text-sm text-pretty text-stone-600">{description}</p>
        )}
      </div>
      {children}
    </header>
  );
}

export function Card({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-stone-200 bg-white p-5", className)}>
      {title && <h2 className="mb-4 text-sm font-semibold text-balance text-stone-700">{title}</h2>}
      {children}
    </section>
  );
}

export type Tone = "default" | "good" | "warn" | "bad";

export const toneText: Record<Tone, string> = {
  default: "text-charcoal",
  good: "text-forest",
  warn: "text-amber-700",
  bad: "text-rose-700",
};

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-600">{label}</p>
      <p className={cn("mt-2 text-3xl font-semibold tabular-nums", toneText[tone])}>{value}</p>
      {hint && <p className="mt-1 text-xs text-pretty text-stone-600">{hint}</p>}
    </div>
  );
}

const badge = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";

const conditionStyle: Record<Condition, string> = {
  fresh: "bg-forest/10 text-forest ring-forest/20",
  wilting: "bg-amber-50 text-amber-800 ring-amber-200",
  dried: "bg-orange-50 text-orange-800 ring-orange-200",
  damaged: "bg-rose-50 text-rose-800 ring-rose-200",
};

export function ConditionBadge({ condition }: { condition: Condition }) {
  return <span className={cn(badge, conditionStyle[condition])}>{conditionLabel[condition]}</span>;
}

const statusStyle: Record<SolverStatus, { label: string; cls: string }> = {
  optimal: { label: "Optimal", cls: "bg-forest/10 text-forest ring-forest/20" },
  partial: { label: "Partial", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  empty: { label: "Empty", cls: "bg-stone-100 text-stone-700 ring-stone-200" },
};

export function SolverStatusBadge({ status }: { status: SolverStatus }) {
  const s = statusStyle[status];
  return (
    <span className={cn(badge, s.cls)}>
      <span className="sr-only">Solver status: </span>
      {s.label}
    </span>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-700">
      {children}
    </span>
  );
}

export function SampleDataNotice() {
  return (
    <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-pretty text-amber-900">
      Synthetic demo data from the BloomLoop optimization engine. Live data replaces this once the
      backend API is connected.
    </p>
  );
}

/** Wrapper that lets wide tables scroll sideways on phones. */
export function TableWrap({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export const th = "px-4 py-3 text-xs font-medium text-stone-600 border-b border-stone-200 bg-stone-50";
export const td = "px-4 py-3 border-b border-stone-100 align-top";
