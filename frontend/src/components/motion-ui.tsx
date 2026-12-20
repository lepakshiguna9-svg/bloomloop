"use client";

// Small, quiet motion for the app screens. Everything here is skipped for visitors who ask for
// reduced motion, and none of it blocks reading or clicking.

import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const EASE = [0.65, 0.05, 0, 1] as const;

/** Fades and lifts its content in when it scrolls into view. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Wraps a whole page so it settles in after navigation. Used from template.tsx. */
export function PageFade({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/**
 * A figure such as "600 kg", "91.7%" or "+25.00" whose number counts up the first time it is seen.
 * Anything without a number (for example "None") is shown as is. Screen readers get the final text.
 */
export function CountText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const match = /^(.*?)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text);
  const [shown, setShown] = useState<number | null>(null);

  const target = match ? Number(match[2].replaceAll(",", "")) : 0;
  const decimals = match?.[2].split(".")[1]?.length ?? 0;

  useEffect(() => {
    if (!match || !inView || reduce || target === 0) return;
    const controls = animate(0, target, { duration: 1.2, ease: EASE, onUpdate: setShown });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, target]);

  if (!match) return <span className={className}>{text}</span>;
  const [, prefix, , suffix] = match;
  const live =
    shown === null
      ? text
      : `${prefix}${shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{live}</span>
    </span>
  );
}

/** A bar that grows to its share the first time it is seen. */
export function GrowBar({ share, className, trackClassName }: { share: number; className?: string; trackClassName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.9 });
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className={cn("h-2 overflow-hidden rounded-full bg-forest/10", trackClassName)}>
      <motion.div
        className={cn("h-full rounded-full", className)}
        initial={false}
        animate={{ width: inView || reduce ? `${share}%` : "0%" }}
        transition={{ duration: 0.9, ease: EASE }}
      />
    </div>
  );
}
