import type { ReactNode } from "react";
import type { Condition, SolverStatus } from "@/lib/types";
import { conditionLabel } from "@/lib/format";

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
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
      </div>
      {children}
    </header>
  );
}

export function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-stone-200 bg-white p-5 ${className}`}>
      {title && <h2 className="mb-4 text-sm font-semibold text-stone-700">{title}</h2>}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "good" | "warn";
}) {
  const valueColor =
    tone === "good" ? "text-emerald-700" : tone === "warn" ? "text-amber-700" : "text-stone-900";
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

const conditionStyle: Record<Condition, string> = {
  fresh: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  wilting: "bg-amber-50 text-amber-800 ring-amber-200",
  dried: "bg-orange-50 text-orange-800 ring-orange-200",
  damaged: "bg-rose-50 text-rose-800 ring-rose-200",
};

export function ConditionBadge({ condition }: { condition: Condition }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${conditionStyle[condition]}`}
    >
      {conditionLabel[condition]}
    </span>
  );
}

const statusStyle: Record<SolverStatus, { label: string; cls: string }> = {
  optimal: { label: "Optimal", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  partial: { label: "Partial", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  empty: { label: "Empty", cls: "bg-stone-100 text-stone-700 ring-stone-200" },
};

export function SolverStatusBadge({ status }: { status: SolverStatus }) {
  const s = statusStyle[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.cls}`}
    >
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
    <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
      Showing sample data from the optimization engine. Live backend data will replace this once
      the API is ready.
    </p>
  );
}

/** Wrapper that lets wide tables scroll sideways on phones. */
export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  );
}

export const th =
  "px-4 py-3 text-xs font-medium uppercase tracking-wide text-stone-500 border-b border-stone-200 bg-stone-50";
export const td = "px-4 py-3 border-b border-stone-100 align-top";
