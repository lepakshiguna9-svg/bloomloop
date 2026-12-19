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

export function UtilizationChart({ data }: { data: UtilizationDatum[] }) {
  return (
    <div className="h-72 w-full" role="img" aria-label="Kilograms received versus capacity for each facility">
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
          <Bar dataKey="capacity" name="Capacity" fill="#d6d3d1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="received" name="Received" fill="#059669" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
