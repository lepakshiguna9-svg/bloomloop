"use client";

import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { Caret, CountUp } from "./text-motion";
import { Contours, LOOP_PATH } from "./drawings";
import { Picture, Texture, type Available } from "./picture";
import { ToneSection } from "./scene";

// ---------------------------------------------------------------------------
// Manifesto: words light up one by one as the paragraph scrolls through.
// ---------------------------------------------------------------------------

const MANIFESTO =
  "Every wedding leaves a mountain of *flowers.* BloomLoop *plans* where each kilogram goes before the first garland is tied, then follows it all the way to the *compost* bed.";

function Word({ word, progress, range, accent }: { word: string; progress: MotionValue<number>; range: [number, number]; accent: boolean }) {
  const reduce = useReducedMotion();
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span
      className={accent ? "font-brush text-[1.05em] font-normal normal-case text-marigold [font-stretch:100%]" : undefined}
      style={{ opacity: reduce ? 1 : opacity }}
    >
      {word}{" "}
    </motion.span>
  );
}

export function Manifesto({ available }: { available: Available }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = MANIFESTO.split(" ");
  const reduce = useReducedMotion();
  const { scrollYProgress: sectionProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const spin = useTransform(sectionProgress, [0, 1], [-40, 40]);
  const [done, setDone] = useState(false);
  useMotionValueEvent(scrollYProgress, "change", (v) => setDone(v > 0.97));

  return (
    <ToneSection tone="olive" className="relative overflow-hidden px-4 py-[18vh] text-mist sm:px-6">
      <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[150vmax] -translate-x-1/2 -translate-y-1/2" style={reduce ? undefined : { rotate: spin }}>
        <Texture name="texture-petal-swirl" available={available} className="rounded-full opacity-25 [mask-image:radial-gradient(circle,black_25%,transparent_68%)]" />
      </motion.div>
      <Contours seed={23} className="absolute inset-0 size-full text-sage/10" />
      <p className="relative mx-auto mb-10 w-fit text-xs font-bold uppercase text-sage">Why BloomLoop</p>
      <p
        ref={ref}
        className="display relative mx-auto max-w-[17ch] text-center text-[clamp(2.2rem,6.6vw,6.4rem)] leading-[0.95]"
      >
        {words.map((w, i) => {
          const accent = w.startsWith("*");
          const clean = w.replaceAll("*", "");
          const start = i / words.length;
          return <Word key={i} word={clean} accent={accent} progress={scrollYProgress} range={[start, start + 1.5 / words.length]} />;
        })}
        <Caret show={done} />
      </p>
    </ToneSection>
  );
}

// ---------------------------------------------------------------------------
// Signature: twin marquee bands behind a framed photo, the loop drawn over it on scroll.
// ---------------------------------------------------------------------------

function Marquee({ text, reverse, className }: { text: string; reverse?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "100px" });
  const run = `${text} · `.repeat(4);
  return (
    <div ref={ref} className={`overflow-hidden whitespace-nowrap ${className ?? ""}`} aria-hidden>
      <div className="marquee-track inline-flex" data-reverse={reverse} data-paused={!inView} style={{ ["--marquee-duration" as string]: "48s" }}>
        <span className="pr-[0.3em]">{run}</span>
        <span className="pr-[0.3em]">{run}</span>
      </div>
    </div>
  );
}

export function Signature({ available }: { available: Available }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.3"] });
  const draw = useTransform(scrollYProgress, [0.1, 0.75], [0, 1]);
  const frameScale = useTransform(scrollYProgress, [0, 0.6], [0.86, 1]);
  const tint = useTransform(scrollYProgress, [0.2, 0.7], ["grayscale(1) brightness(0.8)", "grayscale(0) brightness(1)"]);

  return (
    <ToneSection tone="olive" className="relative overflow-hidden pb-[16vh] text-mist">
      <div ref={ref} className="relative flex min-h-[90dvh] flex-col justify-center">
        <div className="display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-[clamp(3.4rem,10vw,9.5rem)]">
          <Marquee text="Forecast · Match · Optimize" className="text-marigold/85" />
          <Marquee text="Coordinate · Verify · Repeat" reverse className="text-mist" />
        </div>

        <motion.div className="relative mx-auto aspect-[16/10] w-[min(84vw,600px)] overflow-hidden rounded-[24px] shadow-[0_30px_60px_rgba(0,0,0,0.35)]" style={reduce ? undefined : { scale: frameScale, filter: tint }}>
          <Picture name="after-event" available={available} sizes="(min-width: 768px) 600px, 84vw" className="size-full" imgClassName="object-cover" />
        </motion.div>

        {/* The loop, drawn like a signature across the photo. */}
        <svg viewBox="0 0 1000 900" className="pointer-events-none absolute inset-0 m-auto h-[min(80vw,640px)] w-[min(104vw,860px)]" preserveAspectRatio="none" aria-hidden>
          <motion.path
            d={LOOP_PATH}
            fill="none"
            stroke="#ffb703"
            strokeWidth={12}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ pathLength: reduce ? 1 : draw }}
          />
        </svg>
      </div>

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 md:grid-cols-12">
        <p className="display text-[clamp(3.5rem,9vw,8rem)] text-marigold md:col-span-7">
          <CountUp to={136.91} decimals={2} suffix=" kg" />
        </p>
        <p className="max-w-sm self-end text-base text-pretty text-sage md:col-span-5">
          Average floral waste per function-hall ceremony, from a 2021 Hyderabad study of 62 floral waste generators,
          12 of them function halls.
        </p>
      </div>
    </ToneSection>
  );
}
