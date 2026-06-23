"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { ChartRecommendation } from "@/types/dataset";
import { adaptRecommendationToChart } from "@/lib/chartAdapter";

const PIE_COLORS = ["#6366f1", "#8b5cf6", "#22d3ee", "#34d399", "#f59e0b", "#fb7185", "#94a3b8"];
const ACCENT = "#6366f1";
const GRID = "rgba(255,255,255,0.07)";
const AXIS = "rgba(255,255,255,0.18)";
const TICK = { fontSize: 11, fill: "#94a3b8" } as const;
const TOOLTIP_STYLE = {
  contentStyle: {
    background: "rgba(10,10,13,0.95)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 10,
    color: "#e2e8f0",
    fontSize: 12,
    boxShadow: "0 12px 30px -12px rgba(0,0,0,0.9)",
  },
  labelStyle: { color: "#94a3b8" },
  itemStyle: { color: "#e2e8f0" },
} as const;

interface ChartRendererProps {
  recommendation: ChartRecommendation;
  preview: Record<string, unknown>[];
}

function ChartFallback({ message }: { message: string }) {
  return (
    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-white/10 bg-white/[0.02] px-4 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

export function ChartRenderer({ recommendation, preview }: ChartRendererProps) {
  const adapted = adaptRecommendationToChart(recommendation, preview);

  if (!adapted.ok) {
    return <ChartFallback message={adapted.message ?? "Unable to render this chart."} />;
  }

  const { chartType, points } = adapted;

  if (chartType === "scatter") {
    const scatterData = points.map((p) => ({ x: p.x ?? 0, y: p.y ?? p.value }));
    return (
      <ResponsiveContainer width="100%" height={192}>
        <ScatterChart margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
          <XAxis
            type="number"
            dataKey="x"
            name={recommendation.x_column ?? "x"}
            tick={TICK}
            stroke={AXIS}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={recommendation.y_column ?? "y"}
            tick={TICK}
            stroke={AXIS}
          />
          <ZAxis range={[40, 40]} />
          <Tooltip cursor={{ strokeDasharray: "3 3", stroke: GRID }} {...TOOLTIP_STYLE} />
          <Scatter data={scatterData} fill={ACCENT} />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "line") {
    return (
      <ResponsiveContainer width="100%" height={192}>
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
          <XAxis dataKey="name" tick={{ ...TICK, fontSize: 10 }} stroke={AXIS} interval="preserveStartEnd" />
          <YAxis tick={TICK} stroke={AXIS} width={48} />
          <Tooltip {...TOOLTIP_STYLE} />
          <Line type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2} dot={{ r: 3, fill: ACCENT }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "pie") {
    return (
      <ResponsiveContainer width="100%" height={192}>
        <PieChart>
          <Pie
            data={points}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={72}
            label={({ name, percent }) =>
              percent > 0.05 ? `${String(name).slice(0, 12)}` : ""
            }
          >
            {points.map((_, index) => (
              <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip {...TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  // Default: bar chart
  return (
    <ResponsiveContainer width="100%" height={192}>
      <BarChart data={points} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
        <defs>
          <linearGradient id="barAccent" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
        <XAxis
          dataKey="name"
          tick={{ ...TICK, fontSize: 10 }}
          stroke={AXIS}
          interval={0}
          angle={points.length > 6 ? -25 : 0}
          textAnchor={points.length > 6 ? "end" : "middle"}
          height={points.length > 6 ? 56 : 30}
        />
        <YAxis tick={TICK} stroke={AXIS} width={48} />
        <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} {...TOOLTIP_STYLE} />
        <Bar dataKey="value" fill="url(#barAccent)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
