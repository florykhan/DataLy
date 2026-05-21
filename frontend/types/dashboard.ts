export interface ChartConfig {
  id: string;
  title: string;
  chart_type: string;
  x_column?: string | null;
  y_column?: string | null;
}

export interface DashboardSummary {
  id: string;
  name: string;
  dataset_id: string;
  updated_at: string;
}

export interface Dashboard extends DashboardSummary {
  charts: ChartConfig[];
}
