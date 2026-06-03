/** Aligned with FastAPI `app/schemas/dataset.py` */

export type DatasetStatus = "pending" | "processing" | "ready" | "failed";

export interface DatasetSummary {

  id: string,
  workspace_id: number,
  name: string,
  status: DatasetStatus;
  row_count: number | null,
  column_count: number | null,
  updated_at: string,
}

export interface ColumnInfo {
  name: string;
  dtype: string;
  missing_count: number;
  missing_pct: number;
}

export interface ChartRecommendation {
  chart_type: string;
  x_column?: string | null;
  y_column?: string | null;
  reason?: string;
}

export interface DatasetDetail extends DatasetSummary {
  preview: Record<string, unknown>[];
  columns: ColumnInfo[];
  summary_stats: Record<string, unknown>;
  missing_values: Record<string, unknown>;
  chart_recommendations: ChartRecommendation[];
  ai_explanation?: string | null;
}
