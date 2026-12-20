"use client";

import { useReducedMotion } from "motion/react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatKg } from "@/lib/format";

export interface EventStages {
  name: string;
  declared: number;
  allocated: number;
  processed: number;
}

export function EventStagesChart({ data }: { data: EventStages[] }) {
  const animated = !useReducedMotion();
  const summary = data
    .map((d) => `${d.name}: declared ${formatKg(d.declared)}, allocated ${formatKg(d.allocated)}, processed ${formatKg(d.processed)}`)
    .join("; ");

  return (
    <div className="h-72 w-full" role="img" aria-label={`Waste by event. ${summary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#57534e" }} tickLine={false} />
          <YAxis tick={{ fontSize: 12, fill: "#57534e" }} tickLine={false} axisLine={false} unit=" kg" />
          <Tooltip cursor={{ fill: "#f5f5f4" }} formatter={(v) => formatKg(Number(v))} />
          <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: "#44403c" }}>{v}</span>} />
          <Bar dataKey="declared" name="Declared" fill="#b4b8a5" radius={[3, 3, 0, 0]} isAnimationActive={animated} animationDuration={900} animationEasing="ease-out" />
          <Bar dataKey="allocated" name="Allocated (planned)" fill="#a8c3a0" radius={[3, 3, 0, 0]} isAnimationActive={animated} animationDuration={900} animationEasing="ease-out" />
          <Bar dataKey="processed" name="Processed (verified)" fill="#163d2b" radius={[3, 3, 0, 0]} isAnimationActive={animated} animationDuration={900} animationEasing="ease-out" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
