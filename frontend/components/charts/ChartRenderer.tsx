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

const PIE_COLORS = ["#2563eb", "#7c3aed", "#0891b2", "#059669", "#d97706", "#dc2626", "#64748b"];

interface ChartRendererProps {
  recommendation: ChartRecommendation;
  preview: Record<string, unknown>[];
}

function ChartFallback({ message }: { message: string }) {
  return (
    <div className="flex h-48 items-center justify-center rounded-md border border-dashed border-surface-border bg-slate-50 px-4 text-center text-sm text-slate-500">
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
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            type="number"
            dataKey="x"
            name={recommendation.x_column ?? "x"}
            tick={{ fontSize: 11 }}
            stroke="#64748b"
          />
          <YAxis
            type="number"
            dataKey="y"
            name={recommendation.y_column ?? "y"}
            tick={{ fontSize: 11 }}
            stroke="#64748b"
          />
          <ZAxis range={[40, 40]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={scatterData} fill="#2563eb" />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "line") {
    return (
      <ResponsiveContainer width="100%" height={192}>
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#64748b" interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11 }} stroke="#64748b" width={48} />
          <Tooltip />
          <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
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
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  // Default: bar chart
  return (
    <ResponsiveContainer width="100%" height={192}>
      <BarChart data={points} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 10 }}
          stroke="#64748b"
          interval={0}
          angle={points.length > 6 ? -25 : 0}
          textAnchor={points.length > 6 ? "end" : "middle"}
          height={points.length > 6 ? 56 : 30}
        />
        <YAxis tick={{ fontSize: 11 }} stroke="#64748b" width={48} />
        <Tooltip />
        <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
