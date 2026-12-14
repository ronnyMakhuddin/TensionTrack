"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { DailyPoint } from "@/lib/data";

const short = (day: string) => {
  const [, m, d] = day.split("-");
  return `${Number(d)}/${Number(m)}`;
};

const tooltipStyle = {
  contentStyle: { borderRadius: 14, border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", boxShadow: "0 8px 24px rgba(15,23,42,.08)", fontSize: 13 },
  labelStyle: { fontWeight: 700, marginBottom: 4 },
};

const axis = { tick: { fontSize: 11, fill: "hsl(var(--muted-foreground))" }, tickLine: false, axisLine: false } as const;

export function BpTrendChart({ data, targetS, targetD, height = 260 }: { data: DailyPoint[]; targetS: number; targetD: number; height?: number }) {
  const rows = data.map((p) => ({ ...p, label: short(p.day) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis domain={[50, (max: number) => Math.max(160, max + 10)]} {...axis} />
        <ReferenceArea y1={60} y2={targetD} fill="#10B981" fillOpacity={0.06} />
        <ReferenceLine y={targetS} stroke="#F43F5E" strokeDasharray="4 4" strokeOpacity={0.5} />
        <ReferenceLine y={targetD} stroke="#6366F1" strokeDasharray="4 4" strokeOpacity={0.5} />
        <Tooltip {...tooltipStyle} formatter={(v: number, n: string) => [`${v} mmHg`, n]} />
        <Line type="monotone" dataKey="systolic" name="Sistolik" stroke="#F43F5E" strokeWidth={2.5} dot={{ r: 3, strokeWidth: 0, fill: "#F43F5E" }} connectNulls isAnimationActive={false} />
        <Line type="monotone" dataKey="diastolic" name="Diastolik" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 3, strokeWidth: 0, fill: "#6366F1" }} connectNulls isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BarMetricChart({ data, dataKey, name, color, unit, goal, height = 200 }: {
  data: DailyPoint[]; dataKey: keyof DailyPoint; name: string; color: string; unit: string; goal?: number; height?: number;
}) {
  const rows = data.map((p) => ({ ...p, label: short(p.day) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis {...axis} />
        {goal ? <ReferenceLine y={goal} stroke={color} strokeDasharray="4 4" strokeOpacity={0.6} /> : null}
        <Tooltip {...tooltipStyle} cursor={{ fill: "hsl(var(--secondary))" }} formatter={(v: number) => [`${v} ${unit}`, name]} />
        <Bar dataKey={dataKey as string} name={name} fill={color} radius={[8, 8, 8, 8]} maxBarSize={22} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AreaMetricChart({ data, dataKey, name, color, unit, domain, height = 200 }: {
  data: DailyPoint[]; dataKey: keyof DailyPoint; name: string; color: string; unit: string; domain?: [number, number]; height?: number;
}) {
  const rows = data.map((p) => ({ ...p, label: short(p.day) }));
  const id = `g-${String(dataKey)}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis domain={domain} {...axis} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v} ${unit}`, name]} />
        <Area type="monotone" dataKey={dataKey as string} name={name} stroke={color} strokeWidth={2.5} fill={`url(#${id})`} dot={{ r: 3, strokeWidth: 0, fill: color }} connectNulls isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
