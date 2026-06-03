import type { ChartRecommendation } from "@/types/dataset";

export interface ChartPoint {
  name: string;
  value: number;
  x?: number;
  y?: number;
}

export interface AdaptedChart {
  chartType: string;
  xKey: string;
  yKey: string;
  points: ChartPoint[];
  ok: boolean;
  message?: string;
}

const MAX_CATEGORIES = 20;

function toNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function columnExists(rows: Record<string, unknown>[], column: string): boolean {
  return rows.some((row) => column in row);
}

function aggregateSumByCategory(
  rows: Record<string, unknown>[],
  xCol: string,
  yCol: string
): ChartPoint[] {
  const totals = new Map<string, number>();

  for (const row of rows) {
    const xVal = row[xCol];
    if (xVal == null || xVal === "") continue;
    const yVal = toNumber(row[yCol]);
    if (yVal == null) continue;
    const key = String(xVal);
    totals.set(key, (totals.get(key) ?? 0) + yVal);
  }

  return [...totals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, MAX_CATEGORIES);
}

function countByCategory(rows: Record<string, unknown>[], xCol: string): ChartPoint[] {
  const counts = new Map<string, number>();

  for (const row of rows) {
    const xVal = row[xCol];
    if (xVal == null || xVal === "") continue;
    const key = String(xVal);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, MAX_CATEGORIES);
}

function seriesFromColumns(
  rows: Record<string, unknown>[],
  xCol: string,
  yCol: string,
  sortX = false
): ChartPoint[] {
  const points: ChartPoint[] = [];

  for (const row of rows) {
    const xRaw = row[xCol];
    const yVal = toNumber(row[yCol]);
    if (xRaw == null || xRaw === "" || yVal == null) continue;

    const xNum = toNumber(xRaw);
    const name = String(xRaw);
    points.push({
      name,
      value: yVal,
      x: xNum ?? undefined,
      y: yVal,
    });
  }

  if (sortX) {
    points.sort((a, b) => {
      const ax = a.x ?? Number(a.name);
      const bx = b.x ?? Number(b.name);
      if (Number.isFinite(ax) && Number.isFinite(bx)) return ax - bx;
      return String(a.name).localeCompare(String(b.name));
    });
  }

  return points.slice(0, 500);
}

function scatterPoints(
  rows: Record<string, unknown>[],
  xCol: string,
  yCol: string
): ChartPoint[] {
  const points: ChartPoint[] = [];

  for (const row of rows) {
    const xVal = toNumber(row[xCol]);
    const yVal = toNumber(row[yCol]);
    if (xVal == null || yVal == null) continue;
    points.push({
      name: `${xCol}:${xVal}`,
      value: yVal,
      x: xVal,
      y: yVal,
    });
  }

  return points.slice(0, 500);
}

/** Normalize backend recommendation + preview rows into Recharts-friendly data. */
export function adaptRecommendationToChart(
  recommendation: ChartRecommendation,
  preview: Record<string, unknown>[]
): AdaptedChart {
  const chartType = (recommendation.chart_type || "").toLowerCase();
  const xCol = recommendation.x_column?.trim() ?? "";
  const yCol = recommendation.y_column?.trim() ?? "";

  if (!preview.length) {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: "No preview rows available for this chart.",
    };
  }

  if (!xCol) {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: "Chart recommendation is missing an x-axis column.",
    };
  }

  if (!columnExists(preview, xCol)) {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: `Column "${xCol}" was not found in the profile preview.`,
    };
  }

  if (chartType === "histogram") {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: "Histogram rendering is not available in this MVP build.",
    };
  }

  if (chartType === "pie") {
    const points = countByCategory(preview, xCol);
    return points.length
      ? { chartType, xKey: "name", yKey: "value", points, ok: true }
      : {
          chartType,
          xKey: "name",
          yKey: "value",
          points: [],
          ok: false,
          message: "Not enough categorical preview data for a pie chart.",
        };
  }

  if (!yCol) {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: "This chart type requires a y-axis column.",
    };
  }

  if (!columnExists(preview, yCol)) {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: `Column "${yCol}" was not found in the profile preview.`,
    };
  }

  let points: ChartPoint[] = [];

  if (chartType === "bar") {
    points = aggregateSumByCategory(preview, xCol, yCol);
  } else if (chartType === "line") {
    points = seriesFromColumns(preview, xCol, yCol, true);
  } else if (chartType === "scatter") {
    points = scatterPoints(preview, xCol, yCol);
  } else {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: `Unsupported chart type "${chartType}".`,
    };
  }

  if (!points.length) {
    return {
      chartType,
      xKey: "name",
      yKey: "value",
      points: [],
      ok: false,
      message: "Preview rows did not contain usable values for this chart.",
    };
  }

  return { chartType, xKey: "name", yKey: "value", points, ok: true };
}
