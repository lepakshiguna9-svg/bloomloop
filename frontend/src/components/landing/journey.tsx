"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { Contours, LOOP_STEPS } from "./drawings";
import { RevealText } from "./text-motion";
import { PanelArt, type ArtKind } from "./panel-art";
import { Picture, Texture, type AssetName, type Available } from "./picture";
import { ToneSection } from "./scene";

const EASE = [0.65, 0.05, 0, 1] as const;

// ---------------------------------------------------------------------------
// Before / after the event: two halves, the flowers sliding in from each edge.
// ---------------------------------------------------------------------------

function Half({
  top,
  bottom,
  text,
  align,
  brush,
}: {
  top: string;
  bottom: string;
  text: string;
  align: "right" | "left";
  brush?: string;
}) {
  return (
    <div className={align === "right" ? "text-right" : "text-left"}>
      <p className="relative leading-[0.86]">
        <span className="block text-[clamp(2.2rem,5.4vw,5.2rem)] font-light uppercase [font-stretch:110%]">{top}</span>
        <RevealText text={bottom} className="display block text-[clamp(2.4rem,6vw,5.8rem)]" />
        {brush && (
          <motion.span
            className="font-brush absolute -top-[0.2em] right-[18%] text-[clamp(3rem,7.4vw,7rem)] font-normal normal-case text-marigold [text-shadow:0_3px_0_#282c20]"
            initial={{ clipPath: "inset(0 100% 0 0)", rotate: -10 }}
            whileInView={{ clipPath: "inset(0 0% 0 0)", rotate: -10 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.9, ease: EASE }}
            aria-hidden
          >
            {brush}
          </motion.span>
        )}
      </p>
      <p className={`mt-4 max-w-[26ch] text-base text-pretty text-olive-2 ${align === "right" ? "ml-auto" : ""}`}>{text}</p>
      <Link
        href="/login"
        aria-label={`Open the demo: ${top.toLowerCase()} ${bottom.toLowerCase()}`}
        className={`wipe mt-4 inline-flex size-12 items-center justify-center rounded-xl bg-marigold text-charcoal [--wipe:var(--color-charcoal)] hover:text-marigold`}
      >
        <ArrowUpRight className="size-5" aria-hidden />
      </Link>
    </div>
  );
}

export function BeforeAfter({ available }: { available: Available }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const leftX = useTransform(scrollYProgress, [0, 1], ["-60%", "0%"]);
  const rightX = useTransform(scrollYProgress, [0, 1], ["60%", "0%"]);
  const band = useRef<HTMLDivElement>(null);
  const { scrollYProgress: bandProgress } = useScroll({ target: band, offset: ["start end", "start 0.25"] });
  const inset = useTransform(bandProgress, [0, 1], ["inset(18% 22% 0% 22% round 48px)", "inset(0% 0% 0% 0% round 0px)"]);
  const swing = useTransform(scrollYProgress, [0, 1], [-6, 0]);
  const slide = useTransform(scrollYProgress, [0, 1], ["-18%", "0%"]);

  return (
    <ToneSection tone="ivory" id="how" className="relative overflow-hidden text-forest">
      <Texture name="texture-paper" available={available} className="bg-auto bg-repeat opacity-70 mix-blend-multiply" />
      <Contours seed={41} className="absolute inset-0 size-full text-forest/10" />
      <motion.div className="relative mx-auto -mb-10 h-[clamp(40px,7vw,96px)] w-[min(110vw,1500px)] -translate-x-[2%] pt-10" style={reduce ? undefined : { rotate: swing, x: slide }}>
        <Picture name="garland-strand" available={available} sizes="100vw" className="size-full drop-shadow-[0_10px_12px_rgba(40,44,32,0.25)]" />
      </motion.div>
      <div ref={ref} className="relative mx-auto grid min-h-[90dvh] max-w-[1500px] grid-cols-1 items-center gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_auto_auto_1fr] lg:gap-8">
        <motion.div className="mx-auto aspect-square w-[min(70vw,420px)] lg:-ml-[4vw]" style={reduce ? undefined : { x: leftX }}>
          <Picture name="hero-hands" available={available} sizes="420px" className="size-full" />
        </motion.div>
        <Half top="Before" bottom="the event" brush="plan" align="right" text="Forecast the waste from flower orders or guest count, and reserve partner capacity early." />
        <Half top="After" bottom="the event" align="left" text="Declare what was left, optimize who takes it, and verify every weight until processing." />
        <motion.div className="mx-auto aspect-square w-[min(70vw,420px)] lg:-mr-[4vw]" style={reduce ? undefined : { x: rightX }}>
          <Picture name="petals-loose" available={available} sizes="420px" className="size-full" />
        </motion.div>
      </div>

      {/* Full-bleed photo that opens up as it reaches the top of the screen. */}
      <motion.div ref={band} className="relative h-[80dvh] w-full" style={reduce ? undefined : { clipPath: inset }}>
        <Picture name="mandap-night" available={available} sizes="100vw" className="size-full" imgClassName="object-cover" />
      </motion.div>
    </ToneSection>
  );
}

// ---------------------------------------------------------------------------
// The loop, sideways: the section pins and vertical scroll pans five panels to the left.
// ---------------------------------------------------------------------------

const PANELS: { step: (typeof LOOP_STEPS)[number]; module: string; text: string; art: ArtKind; photo: AssetName; label: string; ground: string; ink: string; muted: string }[] = [
  { step: "Predict", module: "BloomForecast", text: "Estimate the floral waste when the event is registered, with every assumption on screen.", art: "predict", photo: "panel-predict", label: "Forecast and declared waste for three weddings: 200 and 210 kg, 150 and 140 kg, 250 and 250 kg", ground: "#111112", ink: "#f4f4ed", muted: "#a5a898" },
  { step: "Match", module: "CapacityMatch", text: "Find partners who accept each flower type and condition, and still have room this cycle.", art: "match", photo: "panel-match", label: "Reuse accepts fresh; upcycling accepts fresh, wilting and dried; compost accepts wilting, dried and damaged", ground: "#282c20", ink: "#f4f4ed", muted: "#b4b8a5" },
  { step: "Optimize", module: "BloomOptimize + BloomSimulator", text: "Place as much material as possible across every event at once. Test what breaks if a partner drops out.", art: "optimize", photo: "panel-optimize", label: "Three weddings flowing into three partners, with 50 kg left unplaced", ground: "#ffb703", ink: "#111112", muted: "#3b3c38" },
  { step: "Coordinate", module: "BloomCollect", text: "Send requests, let partners accept or reject, schedule pickups and weigh every load.", art: "coordinate", photo: "panel-coordinate", label: "A route from venue to pickup to partner intake", ground: "#f4f4ed", ink: "#111112", muted: "#3b3c38" },
  { step: "Verify", module: "BloomTrace + BloomImpact", text: "Keep planned and recorded weights apart, so a plan is never reported as recycling.", art: "verify", photo: "panel-verify", label: "Allocated 85 kg, collected 84.5 kg, received 83.5 kg, processed 82 kg", ground: "#3b3c38", ink: "#f4f4ed", muted: "#b4b8a5" },
];

function Panel({ p, i, progress, available }: { p: (typeof PANELS)[number]; i: number; progress: MotionValue<number>; available: Available }) {
  const reduce = useReducedMotion();
  const n = PANELS.length;
  // Where this panel sits in the pan: 0 when centred, -1 one screen left, +1 one screen right.
  const rel = useTransform(progress, (v) => i - v * (n - 1));
  const imgX = useTransform(rel, [-1, 0, 1], ["-18%", "0%", "18%"]);
  const imgScale = useTransform(rel, [-1, 0, 1], [1.18, 1.02, 1.18]);
  const wipe = useTransform(rel, [-1, 0, 1], ["inset(0% 70% 0% 0% round 28px)", "inset(0% 0% 0% 0% round 28px)", "inset(0% 0% 0% 70% round 28px)"]);
  const cardY = useTransform(rel, [-1, 0, 1], ["40%", "0%", "40%"]);
  const wordX = useTransform(rel, [-1, 0, 1], ["30%", "0%", "-30%"]);

  return (
    <article
      className="relative grid h-dvh w-screen shrink-0 grid-cols-1 content-center gap-6 overflow-hidden px-6 py-20 md:grid-cols-2 md:items-center md:gap-10 md:px-16"
      style={{ backgroundColor: p.ground, color: p.ink }}
    >
      {/* Giant step word sliding against the pan, behind everything. */}
      <motion.p aria-hidden className="display pointer-events-none absolute bottom-[-0.12em] left-0 whitespace-nowrap text-[clamp(7rem,24vw,22rem)] opacity-[0.08]" style={reduce ? undefined : { x: wordX }}>
        {p.step}
      </motion.p>

      <div className="relative order-2 md:order-1">
        <p className="text-sm font-bold tabular-nums" style={{ color: p.muted }}>
          0{i + 1} / 0{n}
        </p>
        <RevealText as="h3" text={p.step} className="display mt-2 block text-[clamp(3rem,8vw,7.5rem)]" once={false} />
        <p className="mt-3 text-sm font-bold uppercase" style={{ color: p.muted }}>
          {p.module}
        </p>
        <p className="mt-4 max-w-md text-lg text-pretty">{p.text}</p>
      </div>

      <motion.div className="relative order-1 mx-auto aspect-[3/2] w-full max-w-[640px] md:order-2" style={reduce ? undefined : { x: imgX }}>
        <motion.div className="absolute inset-0 overflow-hidden rounded-[28px]" style={reduce ? undefined : { clipPath: wipe }}>
          <motion.div className="size-full" style={reduce ? undefined : { scale: imgScale }}>
            <Picture name={p.photo} available={available} sizes="(min-width: 768px) 640px, 90vw" className="size-full" imgClassName="object-cover" />
          </motion.div>
        </motion.div>
        <motion.div className="absolute -bottom-8 -right-3 w-[52%] rounded-2xl p-3 shadow-[0_20px_40px_rgba(17,17,18,0.35)] md:-right-8" style={{ backgroundColor: p.ground, ...(reduce ? {} : { y: cardY }) }}>
          <PanelArt kind={p.art} ink={p.ink} label={p.label} />
        </motion.div>
      </motion.div>
    </article>
  );
}

export function LoopSequence({ available }: { available: Available }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const n = PANELS.length;
  const x = useTransform(smooth, [0, 1], ["0vw", `-${(n - 1) * 100}vw`]);
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(n - 1, Math.round(v * (n - 1)))));

  if (reduce) {
    // No pinning or panning: the panels simply stack.
    return (
      <ToneSection tone="charcoal" className="relative">
        {PANELS.map((p, i) => (
          <Panel key={p.step} p={p} i={i} progress={scrollYProgress} available={available} />
        ))}
      </ToneSection>
    );
  }

  return (
    <ToneSection tone="charcoal" className="relative" aria-label="How BloomLoop works, in five steps">
      <div ref={ref} style={{ height: `${n * 100}vh` }} className="relative">
        <div className="sticky top-0 h-dvh overflow-hidden">
          <motion.div className="flex h-full" style={{ x, width: `${n * 100}vw` }}>
            {PANELS.map((p, i) => (
              <Panel key={p.step} p={p} i={i} progress={smooth} available={available} />
            ))}
          </motion.div>

          {/* Step rail: where the pan is now. */}
          <ol aria-hidden className="absolute inset-x-6 bottom-6 flex gap-2 md:inset-x-16">
            {PANELS.map((p, i) => (
              <li key={p.step} className="flex-1">
                <div className="h-1 overflow-hidden rounded-full bg-[rgba(165,168,152,0.35)]">
                  <motion.div className="h-full bg-marigold" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.5, ease: EASE }} />
                </div>
                <p className={`mt-2 hidden text-xs font-bold uppercase sm:block ${i === step ? "text-marigold" : "text-[#8a8d80]"}`}>{p.step}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </ToneSection>
  );
}