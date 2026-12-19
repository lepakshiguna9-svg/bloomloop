// Vector drawings for the landing page. They are the stand-ins until the photo assets arrive,
// and the decorative layer (contours, loop) that stays after.

import { cn } from "@/lib/utils";

/** Deterministic pseudo-random numbers so server and client draw the same shapes. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Closed smooth path through points (Catmull-Rom converted to cubic Bezier). */
function closedPath(pts: [number, number][]) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Topographic contour lines: several hills, each a stack of wobbly closed rings. */
export function Contours({ seed = 7, className }: { seed?: number; className?: string }) {
  const r = rng(seed);
  const W = 1600;
  const H = 1000;
  const paths: string[] = [];
  for (let hill = 0; hill < 5; hill++) {
    const cx = r() * W;
    const cy = r() * H;
    const base = 120 + r() * 260;
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    const rings = 5 + Math.floor(r() * 4);
    for (let k = 1; k <= rings; k++) {
      const R = (base * k) / rings + 40;
      const pts: [number, number][] = [];
      for (let i = 0; i < 28; i++) {
        const t = (i / 28) * Math.PI * 2;
        const wob = 1 + 0.16 * Math.sin(3 * t + ph[0] + k * 0.2) + 0.09 * Math.sin(5 * t + ph[1]) + 0.06 * Math.sin(2 * t + ph[2] - k * 0.3);
        pts.push([cx + Math.cos(t) * R * wob * 1.35, cy + Math.sin(t) * R * wob]);
      }
      paths.push(closedPath(pts));
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden className={cn("pointer-events-none", className)}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

/** A marigold head: rings of ruffled petals, darker outside, brighter inside. */
export function Marigold({ seed = 3, className }: { seed?: number; className?: string }) {
  const r = rng(seed);
  const rings = [
    { n: 22, rad: 92, len: 30, w: 15, fill: "#e8590c" },
    { n: 20, rad: 76, len: 28, w: 14, fill: "#f76707" },
    { n: 18, rad: 60, len: 26, w: 13, fill: "#fd7e14" },
    { n: 16, rad: 44, len: 22, w: 12, fill: "#ff922b" },
    { n: 13, rad: 29, len: 18, w: 10, fill: "#ffa94d" },
    { n: 9, rad: 15, len: 14, w: 9, fill: "#ffb703" },
  ];
  return (
    <svg viewBox="-130 -130 260 260" aria-hidden className={className}>
      {rings.map((ring, j) =>
        Array.from({ length: ring.n }, (_, i) => {
          const a = (i / ring.n) * 360 + j * 11 + r() * 8;
          return (
            <ellipse
              key={`${j}-${i}`}
              cx={0}
              cy={-ring.rad + ring.len / 2}
              rx={ring.w / 2}
              ry={ring.len / 2 + r() * 3}
              fill={ring.fill}
              stroke="#c2410c"
              strokeOpacity={0.25}
              strokeWidth={0.8}
              transform={`rotate(${a.toFixed(1)})`}
            />
          );
        }),
      )}
      <circle r={8} fill="#ffd166" />
    </svg>
  );
}

/** A rose seen from above: spiralling petal arcs. */
export function Rose({ className }: { className?: string }) {
  const arcs = Array.from({ length: 11 }, (_, i) => {
    const R = 14 + i * 9;
    const start = i * 67;
    return { R, start, sweep: 200 + (i % 3) * 40 };
  });
  const arc = (R: number, a0: number, sweep: number) => {
    const p = (a: number) => [R * Math.cos((a * Math.PI) / 180), R * Math.sin((a * Math.PI) / 180)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a0 + sweep);
    return `M${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 ${sweep > 180 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
  };
  return (
    <svg viewBox="-125 -125 250 250" aria-hidden className={className}>
      <circle r={112} fill="#9d0208" />
      {arcs.map((a, i) => (
        <path key={i} d={arc(a.R, a.start, a.sweep)} fill="none" stroke={i % 2 ? "#d00000" : "#6a040f"} strokeWidth={7} strokeLinecap="round" />
      ))}
    </svg>
  );
}

/** A small jasmine cluster: five-petal stars on a green stem. */
export function Jasmine({ className }: { className?: string }) {
  const flowers: [number, number, number][] = [
    [-40, -30, 1],
    [10, -55, 0.85],
    [45, -10, 1.1],
    [-5, 15, 0.9],
    [-50, 40, 0.7],
  ];
  const star = (s: number) =>
    Array.from({ length: 5 }, (_, i) => (
      <ellipse key={i} cx={0} cy={-11 * s} rx={5.5 * s} ry={11 * s} fill="#fbfbf6" stroke="#d6d9c8" strokeWidth={0.8} transform={`rotate(${i * 72})`} />
    ));
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden className={className}>
      <path d="M-60,80 C-20,40 0,10 10,-55 M-5,15 C20,0 35,-5 45,-10 M-40,-30 C-30,10 -20,30 -10,60" stroke="#5c7a3a" strokeWidth={3} fill="none" strokeLinecap="round" />
      {flowers.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {star(s)}
          <circle r={2.5 * s} fill="#e9d8a6" />
        </g>
      ))}
    </svg>
  );
}

/** Points on the BloomLoop recovery loop, shared by the drawing and its labels. */
export const LOOP_STEPS = ["Predict", "Match", "Optimize", "Coordinate", "Verify"] as const;

/** The loop: one petal-shaped closed stroke used as the signature line. */
export const LOOP_PATH =
  "M500,120 C760,110 900,260 880,460 C860,660 690,800 500,790 C300,780 130,650 120,450 C110,260 250,130 420,150 C560,166 640,260 620,380 C600,490 500,540 420,500";
