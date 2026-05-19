/** Types aligned with backend `app/schemas/dataset.py` */

export interface ColumnInfo {
  name: string;
  dtype: string;
  missing_count?: number;
  missing_pct?: number;
}

export interface ChartRecommendation {
  chart_type: string;
  x_column?: string | null;
  y_column?: string | null;
  reason?: string;
}

export interface DatasetDetail {
  id: string;
  name?: string;
  status: string;
  row_count?: number | null;
  column_count?: number | null;
  preview: Record<string, unknown>[];
  columns: ColumnInfo[];
  summary_stats: Record<string, unknown>;
  chart_recommendations: ChartRecommendation[];
  ai_explanation?: string | null;
}
