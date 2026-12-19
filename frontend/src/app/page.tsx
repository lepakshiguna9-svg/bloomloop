import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonStyles } from "@/components/ui";
import { cn } from "@/lib/utils";

const steps = [
  {
    verb: "Predict",
    module: "BloomForecast",
    text: "Estimate floral waste when the event is registered, from flower orders or guest count, with every assumption shown.",
  },
  {
    verb: "Match",
    module: "CapacityMatch",
    text: "Check which partners accept each flower type and condition, and how much room they have this cycle.",
  },
  {
    verb: "Optimize",
    module: "BloomOptimize + BloomSimulator",
    text: "Place as much material as possible across every event and partner at once, then test what happens if a partner goes offline.",
  },
  {
    verb: "Coordinate",
    module: "BloomCollect",
    text: "Send recovery requests, let partners accept or reject, schedule pickups and record weights.",
  },
  {
    verb: "Verify",
    module: "BloomTrace + BloomImpact",
    text: "Keep forecast, declared, allocated, collected, received and processed quantities separate, so plans are never reported as recycling.",
  },
];

const roles = [
  ["Venues and organizers", "Register events, see the forecast, declare what was actually left, and follow it to the end."],
  ["Recovery partners", "Set accepted materials and capacity, accept requests, and confirm intake and processing."],
  ["Collection partners", "See assigned pickups and record the weight collected."],
  ["Administrators", "Run the optimizer across all events, spot capacity shortages, and simulate changes."],
];

const problems = [
  "Nobody knows how much floral waste an event will produce until it is over.",
  "Recovery is usually arranged after the event, when time is short.",
  "Fresh, wilting and decomposing flowers need different recovery methods.",
  "Processing partners have limited capacity, and schedules clash.",
  "Organizers rarely see where collected flowers finally went.",
];

export default function LandingPage() {
  return (
    <div className="bg-ivory">
      <header className="bg-forest">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-8">
          <Logo inverted tagline={false} />
          <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-ivory hover:bg-ivory/10">
            Open the demo
          </Link>
        </div>

        <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-8 sm:pt-24 sm:pb-32">
          <p className="text-sm font-medium text-sage">Floral waste recovery, planned before the first flower is cut</p>
          <h1 className="mt-4 max-w-4xl text-5xl leading-[1.05] font-semibold text-balance text-ivory sm:text-7xl">
            From celebration to circulation.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-pretty text-sage">
            BloomLoop coordinates venues, decorators, collectors and recyclers so wedding and festival flowers reach the
            right partner, from a forecast before the event to verified processing after it.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/login" className={cn(buttonStyles.primary, "bg-ivory px-5 py-3 text-base text-forest hover:bg-ivory/90")}>
              Open the demo
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a href="#how" className="rounded-lg px-5 py-3 text-base font-medium text-ivory ring-1 ring-ivory/30 hover:bg-ivory/10">
              How it works
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 py-20 sm:px-8 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-7xl font-semibold tabular-nums text-forest">136.91 kg</p>
            <p className="mt-3 max-w-sm text-sm text-pretty text-stone-700">
              Average floral waste per function-hall ceremony, reported by a 2021 Hyderabad study of 62 floral waste
              generators, 12 of them function halls.
            </p>
          </div>
          <div className="lg:col-span-3">
            <h2 className="text-2xl font-semibold text-balance">The flowers are not the hard part. The timing is.</h2>
            <ul className="mt-6 space-y-3">
              {problems.map((p) => (
                <li key={p} className="flex gap-3 text-pretty text-stone-700">
                  <span aria-hidden className="mt-2.5 h-px w-4 shrink-0 bg-forest" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="border-y border-stone-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-semibold text-balance">Predict, match, optimize, coordinate, verify.</h2>
            <ol className="mt-12 divide-y divide-stone-200 border-y border-stone-200">
              {steps.map((s, i) => (
                <li key={s.verb} className="grid grid-cols-1 gap-2 py-6 md:grid-cols-12 md:gap-6">
                  <span className="text-sm font-medium tabular-nums text-stone-500 md:col-span-1">0{i + 1}</span>
                  <div className="md:col-span-4">
                    <h3 className="text-xl font-semibold">{s.verb}</h3>
                    <p className="text-sm text-forest">{s.module}</p>
                  </div>
                  <p className="max-w-prose text-pretty text-stone-700 md:col-span-7">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <h2 className="text-2xl font-semibold text-balance">One plan, four kinds of people</h2>
          <dl className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
            {roles.map(([who, what]) => (
              <div key={who}>
                <dt className="font-semibold">{who}</dt>
                <dd className="mt-1 max-w-prose text-pretty text-stone-700">{what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-sage/25">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
            <h2 className="text-xl font-semibold text-balance">What BloomLoop is not</h2>
            <p className="mt-3 max-w-3xl text-pretty text-stone-800">
              BloomLoop is not a recycling company and did not invent floral recycling. Organizations such as Phool,
              HolyWaste and Apachita already recover floral waste. BloomLoop is the planning layer between the people who
              produce the waste and the partners who recover it: capacity-aware allocation, replanning when things change,
              and a record of where every kilogram went.
            </p>
            <Link href="/login" className={cn(buttonStyles.primary, "mt-8 px-5 py-3")}>
              Open the demo
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-stone-600 sm:px-8">
        <Logo tagline={false} />
        <p>Team METAFORCE. Demo uses synthetic data.</p>
      </footer>
    </div>
  );
}
