"use client";

import { ReactLenis } from "lenis/react";
import { useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Page grounds. The whole page background eases to the tone of the section in the middle of
 * the viewport, like the reference. Each section keeps its own ink colour.
 */
export const TONES = {
  ivory: "#f4f4ed",
  olive: "#282c20",
  sage: "#a5a898",
  charcoal: "#111112",
} as const;
export type Tone = keyof typeof TONES;

const ToneContext = createContext<(t: Tone) => void>(() => {});

export function Scene({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const [tone, setTone] = useState<Tone>("ivory");

  const body = (
    <ToneContext.Provider value={setTone}>
      <div
        className="min-h-dvh transition-[background-color] duration-[750ms] ease-loop"
        style={{ backgroundColor: TONES[tone] }}
      >
        {children}
      </div>
    </ToneContext.Provider>
  );

  // Smooth, weighted scroll; skipped when the visitor asks for less motion.
  if (reduce) return body;
  return (
    <ReactLenis root options={{ lerp: 0.09, wheelMultiplier: 0.9 }}>
      {body}
    </ReactLenis>
  );
}

/** A section that claims the page tone while it sits across the middle of the viewport. */
export function ToneSection({
  tone,
  className,
  children,
  id,
  ...rest
}: { tone: Tone; className?: string; children: ReactNode; id?: string } & React.ComponentProps<"section">) {
  const ref = useRef<HTMLElement>(null);
  const setTone = useContext(ToneContext);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setTone(tone), {
      rootMargin: "-50% 0px -50% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [tone, setTone]);

  return (
    <section ref={ref} id={id} data-tone={tone} className={cn(tone === "olive" || tone === "charcoal" ? "on-dark" : "", className)} {...rest}>
      {children}
    </section>
  );
}
