"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface UtilizationDatum {
  name: string;
  received: number;
  capacity: number;
}

// Palette values from globals.css (forest, sage); Recharts needs literal colors.
const FOREST = "#163d2b";
const SAGE = "#a8c3a0";

export function UtilizationChart({ data }: { data: UtilizationDatum[] }) {
  const summary = data.map((d) => `${d.name}: ${d.received} of ${d.capacity} kg`).join("; ");

  return (
    <div className="h-72 w-full" role="img" aria-label={`Kilograms received versus capacity. ${summary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#57534e" }} tickLine={false} />
          <YAxis
            tick={{ fontSize: 12, fill: "#57534e" }}
            tickLine={false}
            axisLine={false}
            unit=" kg"
          />
          <Tooltip cursor={{ fill: "#f5f5f4" }} formatter={(v) => `${v} kg`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="capacity" name="Capacity" fill={SAGE} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="received" name="Received" fill={FOREST} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
