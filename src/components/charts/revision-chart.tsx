"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const labels: Record<string, string> = {
  pending: "Menunggu",
  in_progress: "Dikerjakan",
  approved: "Disetujui",
  rejected: "Ditolak",
  completed: "Selesai",
};

// Semantic tokens keep the chart readable in both light and dark themes.
const colors: Record<string, string> = {
  pending: "#b8551f",
  in_progress: "#a35a12",
  approved: "#135c47",
  rejected: "#b3261e",
  completed: "#24775b",
};

export function RevisionChart({
  data,
}: {
  data: { status: string; count: number }[];
}) {
  const chartData = data.map((item) => ({
    ...item,
    label: labels[item.status] ?? item.status,
  }));

  return (
    <div className="h-64 w-full" aria-label="Grafik distribusi status revisi">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
          />
          <Tooltip
            cursor={{ fill: "var(--color-muted)" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid var(--color-border)",
              background: "var(--color-card)",
              color: "var(--color-foreground)",
              boxShadow: "0 8px 24px rgba(16,19,26,0.08)",
              fontSize: 12,
            }}
            formatter={(value) => [Number(value), "Revisi"]}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
            {chartData.map((entry) => (
              <Cell key={entry.status} fill={colors[entry.status] ?? "#135c47"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
