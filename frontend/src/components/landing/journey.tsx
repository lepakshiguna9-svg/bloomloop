"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { Contours, LOOP_STEPS } from "./drawings";
import { Picture, Texture, type Available } from "./picture";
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
        <span className="display block text-[clamp(2.4rem,6vw,5.8rem)]">{bottom}</span>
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
          <Picture name="output-compost" available={available} sizes="420px" className="size-full" />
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
// The loop: a pinned scene. Scrolling walks the five steps while the ring draws itself.
// ---------------------------------------------------------------------------

const STEP_COPY: Record<(typeof LOOP_STEPS)[number], { module: string; text: string }> = {
  Predict: { module: "BloomForecast", text: "Estimate floral waste when the event is registered, with every assumption on screen." },
  Match: { module: "CapacityMatch", text: "Find partners who accept each flower type and condition, and still have room." },
  Optimize: { module: "BloomOptimize + BloomSimulator", text: "Place as much material as possible across every event at once. Test what breaks if a partner drops out." },
  Coordinate: { module: "BloomCollect", text: "Send requests, let partners accept or reject, schedule pickups and record weights." },
  Verify: { module: "BloomTrace + BloomImpact", text: "Keep planned and recorded weights apart, so a plan is never reported as recycling." },
};

const R = 200;
const C = 2 * Math.PI * R;

export function LoopSequence({ available }: { available: Available }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(LOOP_STEPS.length - 1, Math.floor(v * LOOP_STEPS.length))));
  const dash = useTransform(scrollYProgress, [0, 1], [C, 0]);
  const name = LOOP_STEPS[step];

  return (
    <ToneSection tone="charcoal" className="relative text-mist">
      <div ref={ref} className="relative h-[460vh]">
        <div className="sticky top-0 flex h-dvh items-center overflow-hidden">
          <Texture name="texture-olive-petals" available={available} className="opacity-40" />
          <Contours seed={57} className="absolute inset-0 size-full text-sage/8" />
          <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 md:grid-cols-2">
            <div aria-hidden className="min-h-[16rem] md:min-h-[20rem]">
              <p className="text-xs font-bold uppercase text-sage">The loop</p>
                <motion.div
                  key={name}
                  initial={reduce ? false : { opacity: 0, y: 40, clipPath: "inset(0 0 100% 0)" }}
                  animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
                  transition={{ duration: 0.6, ease: EASE }}
                >
                  <h2 className="display mt-3 text-[clamp(2.4rem,5.6vw,5.4rem)] text-marigold">{name}</h2>
                  <p className="mt-2 text-sm font-bold uppercase text-sage">{STEP_COPY[name].module}</p>
                  <p className="mt-4 max-w-md text-lg text-pretty">{STEP_COPY[name].text}</p>
                </motion.div>
            </div>

            <svg viewBox="-380 -290 760 580" overflow="visible" className="mx-auto w-[min(92vw,560px)]" aria-hidden>
              <circle r={R} fill="none" stroke="#3b3c38" strokeWidth={10} />
              <motion.circle
                r={R}
                fill="none"
                stroke="#ffb703"
                strokeWidth={10}
                strokeLinecap="round"
                strokeDasharray={C}
                style={{ strokeDashoffset: reduce ? 0 : dash }}
                transform="rotate(-90)"
              />
              {LOOP_STEPS.map((s, i) => {
                const a = (i / LOOP_STEPS.length) * Math.PI * 2 - Math.PI / 2;
                const x = Math.cos(a) * R;
                const y = Math.sin(a) * R;
                const on = i <= step;
                return (
                  <g key={s} transform={`translate(${x} ${y})`}>
                    <circle r={on ? 16 : 11} fill={on ? "#ffb703" : "#111112"} stroke={on ? "#ffb703" : "#6b6e62"} strokeWidth={3} style={{ transition: "r 0.5s, fill 0.5s" }} />
                    <text
                      x={Math.cos(a) * 44}
                      y={Math.sin(a) * 44 + 6}
                      textAnchor={Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end"}
                      fontSize={20}
                      fontWeight={800}
                      fill={on ? "#f4f4ed" : "#8a8d80"}
                      style={{ textTransform: "uppercase", fontStretch: "115%" }}
                    >
                      {s}
                    </text>
                  </g>
                );
              })}
              <text y={-8} textAnchor="middle" fontSize={44} fontWeight={300} fill="#f4f4ed" style={{ fontStretch: "115%", textTransform: "uppercase" }}>
                Bloom
              </text>
              <text y={38} textAnchor="middle" fontSize={48} fontWeight={800} fill="#f4f4ed" style={{ fontStretch: "125%", textTransform: "uppercase" }}>
                Loop
              </text>
            </svg>
          </div>
        </div>
      </div>
      {/* Screen-reader and no-JS version of the five steps. */}
      <ol className="sr-only">
        {LOOP_STEPS.map((s) => (
          <li key={s}>
            {s}: {STEP_COPY[s].text}
          </li>
        ))}
      </ol>
    </ToneSection>
  );
}
