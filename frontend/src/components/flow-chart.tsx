"use client";

import { ResponsiveContainer, Sankey, Tooltip } from "recharts";
import { formatKg } from "@/lib/format";

export interface FlowLink {
  from: string;
  to: string;
  kg: number;
}

const FOREST = "#163d2b";
const SAGE = "#a8c3a0";
const AMBER = "#b45309";

interface NodeProps {
  x: number;
  y: number;
  width: number;
  height: number;
  payload: { name: string; value: number; side: "source" | "target"; unplaced?: boolean };
  containerWidth: number;
}

function FlowNode({ x, y, width, height, payload }: NodeProps) {
  const left = payload.side === "source";
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={2} fill={payload.unplaced ? AMBER : FOREST} />
      <text
        x={left ? x + width + 8 : x - 8}
        y={y + height / 2}
        textAnchor={left ? "start" : "end"}
        dominantBaseline="middle"
        fontSize={12}
        fill="#202722"
      >
        {payload.name}
        <tspan fill="#57534e"> {formatKg(payload.value)}</tspan>
      </text>
    </g>
  );
}

/** Sankey of kg moving from sources (events) to destinations (partners or "Unplaced"). */
export function FlowChart({ links, height = 320 }: { links: FlowLink[]; height?: number }) {
  const sources = [...new Set(links.map((l) => l.from))];
  const targets = [...new Set(links.map((l) => l.to))];
  const nodes = [
    ...sources.map((name) => ({ name, side: "source" as const })),
    ...targets.map((name) => ({ name, side: "target" as const, unplaced: name === "Unplaced" })),
  ];
  const data = {
    nodes,
    links: links
      .filter((l) => l.kg > 0)
      .map((l) => ({ source: sources.indexOf(l.from), target: sources.length + targets.indexOf(l.to), value: l.kg })),
  };
  const summary = links.map((l) => `${l.from} to ${l.to}: ${formatKg(l.kg)}`).join("; ");

  if (data.links.length === 0) return null;

  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Material flow. ${summary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <Sankey
          data={data}
          nodeWidth={10}
          nodePadding={24}
          margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
          link={{ stroke: SAGE, strokeOpacity: 0.55 }}
          node={(props: unknown) => <FlowNode {...(props as NodeProps)} />}
        >
          <Tooltip formatter={(v) => formatKg(Number(v))} />
        </Sankey>
      </ResponsiveContainer>
    </div>
  );
}
