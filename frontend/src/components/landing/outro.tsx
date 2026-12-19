"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";
import { Contours } from "./drawings";
import { Picture, Texture, type AssetName, type Available } from "./picture";
import { ToneSection } from "./scene";
import { RevealText } from "./text-motion";

// ---------------------------------------------------------------------------
// Scattered gallery: photos at different depths drifting at different speeds.
// ---------------------------------------------------------------------------

// Positions are literal class strings so Tailwind can see them. On phones the shots form a grid.
const SHOTS: { name: AssetName; caption: string; place: string; aspect: string; speed: number; tinted?: boolean }[] = [
  { name: "sorting-table", caption: "Sorted by condition", place: "md:left-0 md:top-[10%] md:w-[46%]", aspect: "aspect-[16/9]", speed: 0.6, tinted: true },
  { name: "gallery-temple-steps", caption: "After the festival", place: "md:right-[6%] md:top-0 md:w-[30%]", aspect: "aspect-[16/9]", speed: 1.3, tinted: true },
  { name: "collection-crates", caption: "Loaded for pickup", place: "md:left-[30%] md:top-[50%] md:w-[40%]", aspect: "aspect-[16/9]", speed: 0.95, tinted: true },
];

function Shot({ shot, available, progress }: { shot: (typeof SHOTS)[number]; available: Available; progress: ReturnType<typeof useScroll>["scrollYProgress"] }) {
  const reduce = useReducedMotion();
  const y = useTransform(progress, [0, 1], [`${shot.speed * 18}vh`, `${shot.speed * -18}vh`]);
  const cutout = shot.name.startsWith("petal") || shot.name.startsWith("output");
  return (
    <motion.figure className={cn("w-full md:absolute", shot.place)} style={reduce ? undefined : { y }}>
      {shot.caption && <figcaption className="mb-2 text-[11px] font-bold uppercase text-charcoal/70">{shot.caption}</figcaption>}
      <Picture
        name={shot.name}
        available={available}
        sizes="(min-width: 768px) 40vw, 90vw"
        className={cn("group w-full overflow-hidden", shot.aspect, cutout ? "" : "bg-forest")}
        imgClassName={cn(
          cutout ? "object-contain" : "object-cover",
          shot.tinted && "grayscale sepia-[.35] transition-[filter] duration-[750ms] ease-loop group-hover:grayscale-0 group-hover:sepia-0",
        )}
      />
    </motion.figure>
  );
}

export function Gallery({ available }: { available: Available }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return (
    <ToneSection tone="sage" className="relative overflow-hidden px-4 py-24 text-charcoal sm:px-6">
      <Contours seed={77} className="absolute inset-0 size-full text-charcoal/10" />
      <h2 className="relative max-w-[16ch] text-[clamp(1.4rem,2.4vw,2.2rem)] leading-tight font-light [font-stretch:110%]">
        It only becomes waste when <span className="font-extrabold">nobody plans</span> where it goes.
      </h2>
      <div ref={ref} className="relative mt-10 grid grid-cols-1 gap-8 md:mt-0 md:block md:h-[130vh]">
        {SHOTS.map((s) => (
          <Shot key={s.name + s.caption} shot={s} available={available} progress={scrollYProgress} />
        ))}
      </div>
    </ToneSection>
  );
}

// ---------------------------------------------------------------------------
// Fan of outputs: cards spread into an arc as the section scrolls in.
// ---------------------------------------------------------------------------

const OUTPUTS: { name: AssetName; label: string; kind: string; ground: string; ink: string }[] = [
  { name: "output-garland", label: "Garlands", kind: "Reuse", ground: "#ffb703", ink: "#111112" },
  { name: "output-incense", label: "Incense", kind: "Upcycling", ground: "#282c20", ink: "#f4f4ed" },
  { name: "output-dye", label: "Natural dye", kind: "Upcycling", ground: "#dde1d2", ink: "#111112" },
  { name: "output-compost", label: "Compost", kind: "Composting", ground: "#3b3c38", ink: "#f4f4ed" },
];

function FanCard({ o, i, progress, available }: { o: (typeof OUTPUTS)[number]; i: number; progress: ReturnType<typeof useScroll>["scrollYProgress"]; available: Available }) {
  const reduce = useReducedMotion();
  const offset = i - (OUTPUTS.length - 1) / 2;
  const rotate = useTransform(progress, [0, 1], [0, offset * 9]);
  const x = useTransform(progress, [0, 1], ["0%", `${offset * 96}%`]);
  const y = useTransform(progress, [0, 1], ["0%", `${Math.abs(offset) * 9}%`]);

  // Cursor tilt: pointer position over the card drives a springy 3D rotation and a lift.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const tiltY = useSpring(useTransform(px, [-0.5, 0.5], [-14, 14]), { stiffness: 220, damping: 18 });
  const tiltX = useSpring(useTransform(py, [-0.5, 0.5], [12, -12]), { stiffness: 220, damping: 18 });
  const imgX = useSpring(useTransform(px, [-0.5, 0.5], [-14, 14]), { stiffness: 160, damping: 16 });
  const imgY = useSpring(useTransform(py, [-0.5, 0.5], [-10, 10]), { stiffness: 160, damping: 16 });
  const [hover, setHover] = useState(false);

  return (
    <motion.li
      className="absolute left-1/2 top-0 aspect-[3/4] w-[min(52vw,240px)] -translate-x-1/2 origin-bottom [perspective:900px]"
      style={{ rotate: reduce ? offset * 9 : rotate, x: reduce ? `${offset * 96}%` : x, y: reduce ? 0 : y, zIndex: hover ? 20 : 10 - Math.abs(Math.round(offset)) }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width - 0.5);
        py.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => {
        setHover(false);
        px.set(0);
        py.set(0);
      }}
    >
      <motion.div
        className="relative size-full overflow-hidden rounded-[28px] p-4 shadow-[0_18px_40px_rgba(17,17,18,0.18)] [transform-style:preserve-3d]"
        style={{ backgroundColor: o.ground, color: o.ink, rotateX: reduce ? 0 : tiltX, rotateY: reduce ? 0 : tiltY }}
        animate={reduce ? undefined : { y: hover ? -28 : 0, scale: hover ? 1.06 : 1 }}
        transition={{ duration: 0.5, ease: [0.65, 0.05, 0, 1] }}
      >
        <p className="text-[11px] font-bold uppercase opacity-70">{o.kind}</p>
        <p className="display mt-1 text-2xl">{o.label}</p>
        <motion.div className="absolute inset-x-3 bottom-3 top-[34%]" style={reduce ? undefined : { x: imgX, y: imgY }}>
          <Picture name={o.name} available={available} sizes="240px" className="size-full" />
        </motion.div>
      </motion.div>
    </motion.li>
  );
}

export function Fan({ available }: { available: Available }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "start 0.35"] });
  return (
    <ToneSection tone="ivory" className="relative overflow-hidden pt-24 pb-10 text-charcoal">
      <Texture name="texture-paper" available={available} className="bg-auto bg-repeat opacity-70 mix-blend-multiply" />
      <div ref={ref} className="relative mx-auto h-[min(70vw,380px)] max-w-5xl">
        <ul aria-label="What the flowers become">
          {OUTPUTS.map((o, i) => (
            <FanCard key={o.name} o={o} i={i} progress={scrollYProgress} available={available} />
          ))}
        </ul>
      </div>
      <RevealText as="h2" text="What the flowers become" className="display mt-16 block text-center text-[clamp(2rem,5vw,4.5rem)]" />
      <p className="mt-3 text-center text-sm font-bold uppercase text-olive-2">Reuse, upcycling and composting partners</p>
    </ToneSection>
  );
}

// ---------------------------------------------------------------------------
// Close: the honest statement, the call to action, a glow and the footer.
// ---------------------------------------------------------------------------

export function Outro({ available }: { available: Available }) {
  return (
    <ToneSection tone="ivory" className="relative overflow-hidden text-charcoal">
      <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
        <p className="text-[clamp(1.25rem,2.2vw,1.9rem)] leading-snug text-pretty [font-stretch:105%]">
          BloomLoop is not a recycling company. Phool, HolyWaste and Apachita already recover floral waste. BloomLoop is
          the planning layer between the people who produce it and the partners who recover it.
        </p>
        <Link
          href="/login"
          className="wipe mt-10 inline-flex items-center gap-3 rounded-2xl bg-marigold px-8 py-5 text-lg font-extrabold uppercase text-charcoal [--wipe:var(--color-charcoal)] hover:text-marigold"
        >
          Open the demo
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      </div>

      {/* Marigold glow rising behind the footer. */}
      <div aria-hidden className="h-40 bg-[linear-gradient(to_bottom,transparent,rgba(255,183,3,0.55))]" />
      <footer className="on-dark relative bg-[rgba(255,183,3,0.55)] px-3 pb-3">
        <div className="relative overflow-hidden rounded-[32px] bg-forest px-6 pt-16 pb-8 text-mist sm:px-10">
          <Texture name="texture-olive-petals" available={available} className="opacity-60" />
          <Contours seed={91} className="absolute inset-0 size-full text-sage/10" />
          {/* The notch, echoing the reference's tab shape. */}
          <div aria-hidden className="absolute -top-px left-1/2 h-8 w-56 -translate-x-1/2 rounded-b-[28px] bg-[rgb(250,210,108)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <div>
              <LogoMark inverted className="size-12" />
              <p className="display mt-6 text-[clamp(2.6rem,7vw,6rem)] text-ivory">
                From celebration
                <br />
                to circulation
              </p>
            </div>
            <nav aria-label="Footer" className="flex flex-col items-start gap-2 text-sm font-bold uppercase">
              <a href="#how" className="rounded-md py-1 hover:text-marigold">How it works</a>
              <Link href="/login" className="rounded-md py-1 hover:text-marigold">Open the demo</Link>
            </nav>
          </div>
          <p className="relative mt-12 text-xs text-sage">Team METAFORCE · Demo uses synthetic data.</p>
        </div>
      </footer>
    </ToneSection>
  );
}
