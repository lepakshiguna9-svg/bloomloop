import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { CollectionStatus } from "@/lib/domain";
import type { Condition, SolverStatus } from "@/lib/types";
import { conditionLabel, formatKg, statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CountText, GrowBar, Reveal } from "@/components/motion-ui";
import { RevealText } from "@/components/landing/text-motion";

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
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-forest/15 pb-6">
      <div>
        <RevealText as="h1" text={title} stagger={0.014} className="display block text-[clamp(1.9rem,4.2vw,3.4rem)] text-forest" />
        {description && <p className="mt-3 max-w-prose text-base text-pretty text-olive-2">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={cn("mt-12 first:mt-0", className)}>
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold uppercase text-forest [font-stretch:115%] text-balance">{title}</h2>
            {description && <p className="mt-1 max-w-prose text-sm text-pretty text-olive-2">{description}</p>}
          </div>
          {actions}
        </div>
        {children}
      </section>
    </Reveal>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-forest/10 bg-white/80 p-5 shadow-[0_1px_0_rgba(40,44,32,0.04)]", className)}>{children}</div>;
}

// ---------------------------------------------------------------------------
// Buttons and links
// ---------------------------------------------------------------------------

const buttonBase =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out motion-safe:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";
export const buttonStyles = {
  primary: cn(buttonBase, "bg-marigold font-semibold text-charcoal hover:bg-marigold-2"),
  secondary: cn(buttonBase, "border-2 border-forest bg-transparent font-semibold text-forest hover:bg-forest hover:text-ivory"),
  danger: cn(buttonBase, "border border-rose-300 bg-white text-rose-800 hover:bg-rose-50"),
  quiet: cn(buttonBase, "px-2 text-stone-700 hover:bg-stone-100"),
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof buttonStyles }) {
  return <button type="button" className={cn(buttonStyles[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return <Link className={cn(buttonStyles[variant], className)} {...props} />;
}

// ---------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------

export const inputStyles =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-charcoal placeholder:text-stone-500 aria-invalid:border-rose-500 sm:py-2 sm:text-sm";

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-stone-800">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="mt-1 text-xs text-pretty text-stone-600">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Error shown next to the action that caused it, announced to screen readers. */
export function InlineError({ id, message }: { id?: string; message: string | null }) {
  return (
    <p id={id} role="alert" className={cn("text-sm text-rose-700", !message && "sr-only")}>
      {message ?? ""}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Status and labels
// ---------------------------------------------------------------------------

const badge = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap";

const conditionStyle: Record<Condition, string> = {
  fresh: "bg-forest/10 text-forest ring-forest/20",
  wilting: "bg-amber-50 text-amber-800 ring-amber-200",
  dried: "bg-orange-50 text-orange-800 ring-orange-200",
  damaged: "bg-stone-100 text-stone-700 ring-stone-300",
};

export function ConditionBadge({ condition }: { condition: Condition }) {
  return <span className={cn(badge, conditionStyle[condition])}>{conditionLabel[condition]}</span>;
}

const solverStyle: Record<SolverStatus, { label: string; cls: string }> = {
  optimal: { label: "All waste placed", cls: "bg-forest/10 text-forest ring-forest/20" },
  partial: { label: "Some waste unplaced", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  empty: { label: "Nothing to plan", cls: "bg-stone-100 text-stone-700 ring-stone-200" },
};

export function SolverStatusBadge({ status }: { status: SolverStatus }) {
  const s = solverStyle[status];
  return <span className={cn(badge, s.cls)}>{s.label}</span>;
}

const collectionStyle: Record<CollectionStatus, string> = {
  awaiting_partner: "bg-amber-50 text-amber-800 ring-amber-200",
  rejected: "bg-rose-50 text-rose-800 ring-rose-200",
  accepted: "bg-sage/30 text-forest ring-sage",
  scheduled: "bg-sage/30 text-forest ring-sage",
  collected: "bg-sage/30 text-forest ring-sage",
  received: "bg-sage/30 text-forest ring-sage",
  processed: "bg-forest text-ivory ring-forest",
};

export function CollectionStatusBadge({ status }: { status: CollectionStatus }) {
  return <span className={cn(badge, collectionStyle[status])}>{statusLabel[status]}</span>;
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-700">
      {children}
    </span>
  );
}

export function SyntheticNotice({ children }: { children?: ReactNode }) {
  return (
    <p className="mb-8 inline-block rounded-full bg-marigold/25 px-3.5 py-1.5 text-xs font-medium text-pretty text-forest">
      {children ??
        "Synthetic demo data. Events, partners and transport costs are made up for the demo; the optimizer logic is real."}
    </p>
  );
}

export function EmptyState({
  title,
  description,
  action,
  image,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  image?: "empty-events" | "empty-collections";
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-forest/20 bg-white/50 px-6 py-12 text-center">
      {image && <Image src={`/assets/${image}.webp`} alt="" width={140} height={140} className="mx-auto mb-4 h-28 w-auto object-contain" />}
      <p className="text-lg font-extrabold uppercase text-forest [font-stretch:115%] text-balance">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-prose text-sm text-pretty text-stone-600">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export function TableWrap({ caption, children, minWidth = 640 }: { caption: string; children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white/80">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export const th = "px-4 py-3 text-xs font-bold uppercase text-forest/70 border-b border-forest/15 bg-cream/70 whitespace-nowrap";
export const td = "px-4 py-3.5 border-b border-forest/8 align-top";

// ---------------------------------------------------------------------------
// Quantities
// ---------------------------------------------------------------------------

/** Horizontal bar: used kg against capacity, with an over-capacity guard. */
export function CapacityBar({ used, capacity, label }: { used: number; capacity: number; label: string }) {
  const share = capacity > 0 ? Math.min(100, (used / capacity) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-xs text-stone-600">
        <span>{label}</span>
        <span className="tabular-nums">
          {formatKg(used)} of {formatKg(capacity)}
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={used}
        aria-valuetext={`${formatKg(used)} of ${formatKg(capacity)}`}
      >
        <GrowBar share={share} className={share >= 100 ? "bg-amber-600" : "bg-forest"} />
      </div>
    </div>
  );
}

/** Inline figure used in summary strips. */
export function Figure({
  label,
  value,
  note,
  tone = "default",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase text-olive-2">{label}</dt>
      <dd
        className={cn(
          "display mt-1.5 text-[clamp(1.7rem,3vw,2.6rem)] leading-none",
          tone === "default" && "text-forest",
          tone === "good" && "text-forest",
          tone === "warn" && "text-amber-700",
          tone === "bad" && "text-rose-700",
        )}
      >
        <CountText text={value} />
      </dd>
      {note && <dd className="mt-0.5 text-xs text-pretty text-stone-600">{note}</dd>}
    </div>
  );
}
