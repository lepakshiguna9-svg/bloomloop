"use client";

// Drawn graphics for the five loop panels. They use the demo scenario's numbers
// (3 weddings, 600 kg declared, 550 kg capacity) so the art says something true.

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";

const EASE = [0.65, 0.05, 0, 1] as const;
export type ArtKind = "predict" | "match" | "optimize" | "coordinate" | "verify";

function useShow() {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  return { ref, on: inView || !!reduce, reduce: !!reduce };
}

/** Forecast vs declared bars for the three weddings. */
function Predict({ ink }: { ink: string }) {
  const { ref, on } = useShow();
  const rows = [
    ["Wedding A", 200, 210],
    ["Wedding B", 150, 140],
    ["Wedding C", 250, 250],
  ] as const;
  return (
    <svg ref={ref} viewBox="0 0 520 360" className="size-full">
      {rows.map(([name, f, d], i) => {
        const y = 40 + i * 105;
        return (
          <g key={name}>
            <text x={0} y={y} fill={ink} fontSize={18} fontWeight={700} style={{ textTransform: "uppercase" }}>{name}</text>
            <motion.rect x={0} y={y + 14} height={22} rx={11} fill="none" stroke="#ffb703" strokeWidth={2} strokeDasharray="6 6"
              initial={{ width: 0 }} animate={{ width: on ? f * 1.8 : 0 }} transition={{ duration: 1, ease: EASE, delay: i * 0.12 }} />
            <motion.rect x={0} y={y + 44} height={22} rx={11} fill="#ffb703"
              initial={{ width: 0 }} animate={{ width: on ? d * 1.8 : 0 }} transition={{ duration: 1, ease: EASE, delay: 0.3 + i * 0.12 }} />
            <text x={470} y={y + 31} textAnchor="end" fill={ink} opacity={0.7} fontSize={15}>forecast {f} kg</text>
            <text x={470} y={y + 61} textAnchor="end" fill={ink} fontSize={15} fontWeight={700}>declared {d} kg</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Which condition each partner accepts: a grid of dots lighting up. */
function Match({ ink }: { ink: string }) {
  const { ref, on } = useShow();
  const conds = ["Fresh", "Wilting", "Dried", "Damaged"];
  const partners: [string, boolean[]][] = [
    ["Reuse", [true, false, false, false]],
    ["Upcycle", [true, true, true, false]],
    ["Compost", [false, true, true, true]],
  ];
  return (
    <svg ref={ref} viewBox="0 0 520 340" className="size-full">
      {conds.map((c, j) => (
        <text key={c} x={170 + j * 92} y={30} textAnchor="middle" fill={ink} opacity={0.75} fontSize={15} fontWeight={700} style={{ textTransform: "uppercase" }}>{c}</text>
      ))}
      {partners.map(([p, ok], i) => (
        <g key={p}>
          <text x={0} y={104 + i * 96} fill={ink} fontSize={20} fontWeight={800} style={{ textTransform: "uppercase" }}>{p}</text>
          {ok.map((yes, j) => (
            <motion.circle key={j} cx={170 + j * 92} cy={98 + i * 96} r={yes ? 26 : 8}
              fill={yes ? "#ffb703" : "none"} stroke={yes ? "#ffb703" : ink} strokeOpacity={yes ? 1 : 0.35} strokeWidth={2}
              initial={{ scale: 0 }} animate={{ scale: on ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 + (i * 4 + j) * 0.05 }} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Three weddings flowing into three partners; the last 50 kg has nowhere to go. */
function Optimize({ ink }: { ink: string }) {
  const { ref, on } = useShow();
  const flows = [
    [60, 70, 4], [60, 170, 12], [160, 170, 10], [160, 280, 8], [260, 170, 14], [260, 280, 16],
  ] as const;
  return (
    <svg ref={ref} viewBox="0 0 520 360" className="size-full">
      {flows.map(([y1, y2, w], i) => (
        <motion.path key={i} d={`M70,${y1} C260,${y1} 260,${y2} 440,${y2}`} fill="none" stroke={ink} strokeOpacity={0.85} strokeWidth={w} strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1.1, ease: EASE, delay: i * 0.08 }} />
      ))}
      <motion.path d="M70,260 C200,260 230,335 330,335" fill="none" stroke={ink} strokeOpacity={0.5} strokeWidth={6} strokeDasharray="2 10" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1, ease: EASE, delay: 0.6 }} />
      {["A", "B", "C"].map((l, i) => (
        <g key={l}><circle cx={60} cy={60 + i * 100} r={22} fill={ink} /><text x={60} y={66 + i * 100} textAnchor="middle" fill="#ffb703" fontSize={18} fontWeight={800}>{l}</text></g>
      ))}
      {[70, 170, 280].map((y) => <rect key={y} x={440} y={y - 26} width={18} height={52} rx={9} fill={ink} />)}
      <text x={340} y={340} fill={ink} fontSize={15} fontWeight={700}>50 kg unplaced, with the reason</text>
    </svg>
  );
}

/** A route with a truck dot travelling from venue to partner. */
function Coordinate({ ink }: { ink: string }) {
  const { ref, on, reduce } = useShow();
  const d = "M40,300 C120,300 120,200 210,200 C300,200 300,90 380,90 C430,90 450,60 480,40";
  const stops = [[40, 300, "Venue"], [210, 200, "Pickup"], [380, 90, "Intake"]] as const;
  return (
    <svg ref={ref} viewBox="0 0 520 340" className="size-full">
      <path d={d} fill="none" stroke={ink} strokeOpacity={0.2} strokeWidth={10} strokeLinecap="round" />
      <motion.path d={d} fill="none" stroke="#ffb703" strokeWidth={10} strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1.6, ease: EASE }} />
      {stops.map(([x, y, l], i) => (
        <g key={l}>
          <circle cx={x} cy={y} r={14} fill={ink} />
          <text x={x + (i === 0 ? 0 : 22)} y={y + (i === 0 ? -26 : 6)} fill={ink} fontSize={16} fontWeight={800} style={{ textTransform: "uppercase" }}>{l}</text>
        </g>
      ))}
      {!reduce && (
        <circle r={9} fill="#e8590c">
          <animateMotion dur="4s" repeatCount="indefinite" path={d} />
        </circle>
      )}
    </svg>
  );
}

/** The trace: allocated, collected, received, processed, kept as separate bars. */
function Verify({ ink }: { ink: string }) {
  const { ref, on } = useShow();
  const stages = [["Allocated", 85], ["Collected", 84.5], ["Received", 83.5], ["Processed", 82]] as const;
  return (
    <svg ref={ref} viewBox="0 0 520 340" className="size-full">
      {stages.map(([l, v], i) => {
        const h = v * 2.6;
        const x = 30 + i * 120;
        return (
          <g key={l}>
            <motion.rect x={x} width={70} rx={12} fill={i === 3 ? "#ffb703" : ink} fillOpacity={i === 3 ? 1 : 0.85 - i * 0.15}
              initial={{ height: 0, y: 290 }} animate={{ height: on ? h : 0, y: on ? 290 - h : 290 }} transition={{ duration: 1, ease: EASE, delay: i * 0.12 }} />
            <text x={x + 35} y={315} textAnchor="middle" fill={ink} fontSize={14} fontWeight={700} style={{ textTransform: "uppercase" }}>{l}</text>
            <text x={x + 35} y={278 - h} textAnchor="middle" fill={ink} fontSize={17} fontWeight={800}>{v} kg</text>
          </g>
        );
      })}
    </svg>
  );
}

export function PanelArt({ kind, ink, label }: { kind: ArtKind; ink: string; label: string }) {
  const Art = { predict: Predict, match: Match, optimize: Optimize, coordinate: Coordinate, verify: Verify }[kind];
  return (
    <figure role="img" aria-label={label} className="size-full" style={{ fontStretch: "110%" }}>
      <Art ink={ink} />
    </figure>
  );
}
