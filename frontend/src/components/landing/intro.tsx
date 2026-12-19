"use client";

import { useLenis } from "lenis/react";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { PETAL } from "@/components/logo";
import { Contours } from "./drawings";

const EASE = [0.65, 0.05, 0, 1] as const;

/** Seconds until the page starts to show through the logo. Hero animations wait for this. */
export const INTRO = 1.9;

/**
 * Opening sequence: the five petals assemble while a counter runs to 100, then the page
 * opens up through the centre of the mark. Scrolling is held until the page is visible.
 */
export function Intro() {
  const reduce = useReducedMotion();
  const lenis = useLenis();
  const [count, setCount] = useState(0);
  const [gone, setGone] = useState(false);
  const hole = useMotionValue(0); // radius of the opening, in vmax
  const mask = useMotionTemplate`radial-gradient(circle at 50% 50%, transparent ${hole}vmax, black calc(${hole}vmax + 1px))`;
  const markScale = useTransform(hole, [0, 8, 90], [1, 1.6, 14]);
  const markOpacity = useTransform(hole, [0, 10, 30], [1, 1, 0]);
  const chromeOpacity = useTransform(hole, [0, 4], [1, 0]);

  useEffect(() => {
    if (reduce) return;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const counter = animate(0, 100, { duration: INTRO - 0.2, ease: [0.4, 0, 0.2, 1], onUpdate: (v) => setCount(Math.round(v)) });
    const opening = animate(hole, 90, {
      duration: 1.1,
      ease: EASE,
      delay: INTRO,
      onComplete: () => {
        document.documentElement.style.overflow = "";
        lenis?.start();
        setGone(true);
      },
    });
    return () => {
      counter.stop();
      opening.stop();
      document.documentElement.style.overflow = "";
      lenis?.start();
    };
  }, [reduce, lenis, hole]);

  if (reduce || gone) return null;

  return (
    <motion.div
      aria-hidden
      className="fixed inset-0 z-50 overflow-hidden bg-forest text-mist"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      <motion.div style={{ opacity: chromeOpacity }} className="absolute inset-0">
        <Contours seed={5} className="absolute inset-0 size-full text-sage/10" />
      </motion.div>

      <motion.div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ scale: markScale, opacity: markOpacity }}>
        <motion.svg
          viewBox="0 0 100 100"
          className="size-[min(34vw,180px)]"
          initial={{ rotate: -72 }}
          animate={{ rotate: 0 }}
          transition={{ duration: INTRO, ease: EASE }}
        >
          <motion.circle
            cx="50"
            cy="50"
            r="47"
            fill="none"
            stroke="#ffb703"
            strokeWidth={1.4}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: INTRO - 0.3, ease: EASE }}
            transform="rotate(-90 50 50)"
          />
          <g transform="translate(50 50) rotate(-8)">
            {[0, 72, 144, 216, 288].map((a, i) => (
              <g key={a} transform={`rotate(${a})`}>
                <motion.path
                  d={PETAL}
                  fill="#ffb703"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.25 + i * 0.16 }}
                  style={{ transformOrigin: "0px 0px" }}
                />
              </g>
            ))}
          </g>
        </motion.svg>
      </motion.div>

      <motion.div style={{ opacity: chromeOpacity }} className="absolute inset-x-0 bottom-0 flex items-end justify-between px-5 pb-5 sm:px-8 sm:pb-7">
        <p className="leading-[0.86]">
          <span className="block text-[clamp(1.2rem,2vw,1.8rem)] font-light uppercase [font-stretch:115%]">Bloom</span>
          <span className="block text-[clamp(1.2rem,2vw,1.8rem)] font-extrabold uppercase [font-stretch:125%]">Loop</span>
        </p>
        <p className="display text-[clamp(3rem,9vw,8rem)] leading-none text-marigold tabular-nums">{String(count).padStart(3, "0")}</p>
      </motion.div>
    </motion.div>
  );
}
