"use client";

import Link from "next/link";
import { ArrowRight, Truck } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";
import { LogoMark } from "@/components/logo";
import { Contours } from "./drawings";
import { Picture, Texture, type AssetName, type Available } from "./picture";
import { ToneSection } from "./scene";
import { INTRO } from "./intro";

const EASE = [0.65, 0.05, 0, 1] as const;

/** Petals around the garland: position, size, depth (how far it follows the pointer), drift. */
const PETALS: { name: AssetName; x: string; y: string; size: string; depth: number; rotate: number; drift: number }[] = [
  { name: "petal-marigold", x: "14%", y: "18%", size: "clamp(70px, 9vw, 150px)", depth: 1.4, rotate: -18, drift: 7 },
  { name: "petal-rose", x: "80%", y: "14%", size: "clamp(56px, 7vw, 118px)", depth: 1.1, rotate: 24, drift: 9 },
  { name: "petal-jasmine", x: "8%", y: "56%", size: "clamp(60px, 7.5vw, 124px)", depth: 0.8, rotate: 10, drift: 8 },
  { name: "petal-marigold-yellow", x: "86%", y: "52%", size: "clamp(52px, 6vw, 104px)", depth: 1.7, rotate: 40, drift: 6 },
  { name: "petal-rose-pink", x: "26%", y: "4%", size: "clamp(44px, 4.6vw, 80px)", depth: 2.2, rotate: -24, drift: 10 },
  { name: "leaf-mango", x: "70%", y: "68%", size: "clamp(46px, 5vw, 86px)", depth: 2, rotate: -30, drift: 7 },
];

function Petal({ p, mx, my, available, index }: { p: (typeof PETALS)[number]; mx: MotionValue<number>; my: MotionValue<number>; available: Available; index: number }) {
  const reduce = useReducedMotion();
  const x = useTransform(mx, (v) => v * 36 * p.depth);
  const y = useTransform(my, (v) => v * 28 * p.depth);
  return (
    <motion.div
      className="absolute"
      style={{ left: p.x, top: p.y, width: p.size, height: p.size, x: reduce ? 0 : x, y: reduce ? 0 : y }}
      initial={{ opacity: 0, scale: 0.8, rotate: p.rotate - 20 }}
      animate={{ opacity: 1, scale: 1, rotate: p.rotate }}
      transition={{ duration: 1.1, ease: EASE, delay: INTRO + 0.5 + index * 0.07 }}
    >
      <motion.div
        className="size-full"
        animate={reduce ? undefined : { y: [0, -p.drift, 0], rotate: [0, 6, 0] }}
        transition={{ duration: 5 + index, repeat: Infinity, ease: "easeInOut" }}
      >
        <Picture name={p.name} available={available} sizes="150px" className="size-full drop-shadow-[0_12px_18px_rgba(40,44,32,0.18)]" />
      </motion.div>
    </motion.div>
  );
}

/** One headline line that rises out of its own mask. */
function Line({ children, delay, className }: { children: string; delay: number; className?: string }) {
  return (
    <span className={`block overflow-hidden pb-[0.06em] ${className ?? ""}`}>
      <motion.span className="block" initial={{ y: "105%" }} animate={{ y: "0%" }} transition={{ duration: 0.9, ease: EASE, delay: INTRO + delay }}>
        {children}
      </motion.span>
    </span>
  );
}

export function Hero({ available }: { available: Available }) {
  const reduce = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mx = useSpring(rawX, { stiffness: 60, damping: 18, mass: 0.6 });
  const my = useSpring(rawY, { stiffness: 60, damping: 18, mass: 0.6 });
  const contourX = useTransform(mx, (v) => v * -14);
  const contourY = useTransform(my, (v) => v * -10);
  const heroX = useTransform(mx, (v) => v * -12);
  const heroRotate = useTransform(mx, (v) => v * 2);

  useEffect(() => {
    if (reduce) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      rawX.set((e.clientX / window.innerWidth) * 2 - 1);
      rawY.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, rawX, rawY]);

  return (
    <ToneSection tone="ivory" className="relative flex min-h-dvh flex-col overflow-hidden text-charcoal">
      <Texture name="texture-paper" available={available} className="bg-auto bg-repeat opacity-70 mix-blend-multiply" />
      <motion.div className="absolute -inset-8 text-forest/12" style={reduce ? undefined : { x: contourX, y: contourY }} aria-hidden>
        <Contours seed={11} className="size-full" />
      </motion.div>

      <header className="relative z-30 flex items-start justify-between px-4 pt-4 sm:px-6 sm:pt-5">
        <Link href="/" aria-label="BloomLoop home" className="rounded-md leading-[0.86]">
          <span className="block text-[clamp(1.4rem,2.4vw,2.2rem)] font-light [font-stretch:115%] uppercase">Bloom</span>
          <span className="block text-[clamp(1.4rem,2.4vw,2.2rem)] font-extrabold [font-stretch:125%] uppercase">Loop</span>
        </Link>
        <motion.span
          className="absolute left-1/2 top-4 hidden -translate-x-1/2 sm:block"
          initial={{ rotate: -144, scale: 0.6, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: EASE, delay: INTRO + 0.2 }}
        >
          <LogoMark className="size-12" />
        </motion.span>
        <nav aria-label="Primary" className="flex items-center gap-2">
          <a href="#how" className="wipe hidden rounded-xl border-2 border-charcoal px-4 py-3 text-sm font-bold uppercase [--wipe:var(--color-charcoal)] hover:text-ivory sm:inline-flex">
            How it works
          </a>
          <Link
            href="/login"
            className="wipe inline-flex items-center gap-2 rounded-xl border-2 border-charcoal px-4 py-3 text-sm font-bold uppercase [--wipe:var(--color-charcoal)] hover:text-ivory"
          >
            Quick demo
          </Link>
          <Link
            href="/live/signin"
            className="wipe inline-flex items-center gap-2 rounded-xl bg-marigold px-4 py-3 text-sm font-extrabold uppercase text-charcoal [--wipe:var(--color-charcoal)] hover:text-marigold"
          >
            Try live
          </Link>
        </nav>
      </header>

      {/* Stage: the garland, with petals at different depths around it. */}
      <div className="relative z-10 mx-auto -mb-[2.5vw] w-full max-w-[1500px] flex-1" style={{ minHeight: "min(62dvh, 640px)" }}>
        {PETALS.map((p, i) => (
          <Petal key={i} p={p} mx={mx} my={my} available={available} index={i} />
        ))}
        <motion.div
          className="absolute inset-x-0 top-[4%] bottom-0 mx-auto w-[min(70vw,600px)]"
          style={reduce ? undefined : { x: heroX, rotate: heroRotate }}
          initial={{ opacity: 0, scale: 0.9, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1.2, ease: EASE, delay: INTRO + 0.15 }}
        >
          <Picture name="hero-garland" available={available} priority sizes="(min-width: 768px) 600px, 70vw" className="size-full drop-shadow-[0_30px_40px_rgba(40,44,32,0.22)]" imgClassName="object-bottom" />
        </motion.div>
      </div>

      {/* Headline sits behind the bottom of the garland. */}
      <h1 className="display relative z-0 px-4 text-[clamp(2.6rem,10.4vw,10.5rem)] text-forest sm:px-6">
        <span className="sr-only">From celebration to circulation</span>
        <span aria-hidden>
          <Line delay={0.25}>Celebration</Line>
          <span className="relative block text-right">
            <Line delay={0.35}>Circulation</Line>
            <motion.span
              className="font-brush absolute left-[8%] top-[-0.55em] text-[0.62em] font-normal normal-case tracking-normal text-marigold [font-stretch:100%] [text-shadow:0_2px_0_#282c20] sm:left-[14%]"
              initial={{ clipPath: "inset(0 100% 0 0)", rotate: -8 }}
              animate={{ clipPath: "inset(0 0% 0 0)", rotate: -8 }}
              transition={{ duration: 0.9, ease: EASE, delay: INTRO + 0.95 }}
            >
              to
            </motion.span>
          </span>
        </span>
      </h1>

      <div className="relative z-20 flex flex-col gap-6 px-4 pt-6 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <motion.div
          className="w-56 rounded-xl border-2 border-charcoal bg-ivory/80 p-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: INTRO + 1.1 }}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase">
            <Truck className="size-3.5" aria-hidden />
            Next pickup (demo)
          </p>
          <p className="mt-2 text-sm font-extrabold uppercase [font-stretch:115%]">Wedding C, LB Nagar</p>
          <p className="text-xs text-olive-2 tabular-nums">250 kg declared · collect by 21 Dec</p>
        </motion.div>
        <motion.div
          className="max-w-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: INTRO + 1.2 }}
        >
          <p className="text-base text-pretty text-olive-2">
            Plan where every kilogram of wedding flowers goes, before the event and until it is processed.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/live/signin" className="inline-flex items-center gap-2 text-sm font-extrabold uppercase underline decoration-2 underline-offset-4">
              Try live
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/login" className="inline-flex items-center gap-2 text-sm font-bold uppercase text-olive-2 underline decoration-2 underline-offset-4">
              Quick demo, no sign-in
            </Link>
          </div>
        </motion.div>
      </div>
    </ToneSection>
  );
}
