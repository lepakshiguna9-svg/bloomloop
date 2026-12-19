"use client";

import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ElementType } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.65, 0.05, 0, 1] as const;

/**
 * Headline that rises out of its mask letter by letter when it scrolls into view
 * (the reference's split-text reveal). Screen readers get the plain text once.
 */
export function RevealText({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  stagger = 0.025,
  once = true,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  stagger?: number;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once, amount: 0.6 });
  const reduce = useReducedMotion();
  const words = text.split(" ");
  let i = 0;

  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, wi) => (
          <span key={wi} className="inline-block overflow-hidden whitespace-nowrap pb-[0.08em] align-bottom">
            {[...w].map((ch) => {
              const d = delay + i++ * stagger;
              return (
                <motion.span
                  key={`${wi}-${i}`}
                  className="inline-block"
                  initial={reduce ? false : { y: "110%", rotate: 6 }}
                  animate={inView || reduce ? { y: "0%", rotate: 0 } : { y: "110%", rotate: 6 }}
                  transition={{ duration: 0.8, ease: EASE, delay: d }}
                >
                  {ch}
                </motion.span>
              );
            })}
            {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        ))}
      </span>
    </Tag>
  );
}

/** A number that counts up from zero the first time it is seen. */
export function CountUp({ to, decimals = 0, suffix = "", className }: { to: number; decimals?: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : 0);

  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.6, ease: EASE, onUpdate: setValue });
    return () => c.stop();
  }, [inView, reduce, to]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span className="sr-only">
        {to.toFixed(decimals)}
        {suffix}
      </span>
      <span aria-hidden>
        {(reduce ? to : value).toFixed(decimals)}
        {suffix}
      </span>
    </span>
  );
}

/** Blinking typing cursor, as at the end of the reference's manifesto. */
export function Caret({ show, className }: { show: boolean; className?: string }) {
  return (
    <motion.span
      aria-hidden
      className={cn("ml-[0.08em] inline-block h-[0.85em] w-[0.08em] translate-y-[0.08em] bg-marigold align-baseline", className)}
      initial={{ opacity: 0 }}
      animate={show ? { opacity: [1, 1, 0, 0] } : { opacity: 0 }}
      transition={show ? { duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1], ease: "linear" } : { duration: 0.2 }}
    />
  );
}
