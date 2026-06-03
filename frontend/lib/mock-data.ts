import type { ChatMessage } from "@/types/ai";
import type { Dashboard, DashboardSummary } from "@/types/dashboard";
import type { DatasetDetail, DatasetSummary } from "@/types/dataset";
import type { Job } from "@/types/job";

export const MOCK_DATASETS: DatasetSummary[] = [
  {
    id: "ds-001",
    name: "TEST_sales_q4_2024",
    status: "ready",
    row_count: 12840,
    column_count: 14,
    updated_at: "2025-05-10T14:22:00Z",
  },
  {
    id: "ds-002",
    name: "TEST_customer_churn",
    status: "processing",
    row_count: null,
    column_count: 22,
    updated_at: "2025-05-12T09:10:00Z",
  },
  {
    id: "ds-003",
    name: "TEST_inventory_snapshot",
    status: "ready",
    row_count: 5021,
    column_count: 9,
    updated_at: "2025-05-08T18:45:00Z",
  },
];

export const MOCK_DATASET_DETAIL: DatasetDetail = {
  id: "ds-001",
  name: "sales_q4_2024",
  status: "ready",
  row_count: 12840,
  column_count: 14,
  updated_at: "2025-05-10T14:22:00Z",
  preview: [
    { order_id: "ORD-1001", region: "West", amount: 249.5, order_date: "2024-10-01" },
    { order_id: "ORD-1002", region: "East", amount: 89.0, order_date: "2024-10-02" },
    { order_id: "ORD-1003", region: "North", amount: 1200.0, order_date: "2024-10-02" },
    { order_id: "ORD-1004", region: "South", amount: 45.25, order_date: "2024-10-03" },
    { order_id: "ORD-1005", region: "West", amount: 310.0, order_date: "2024-10-04" },
  ],
  columns: [
    { name: "order_id", dtype: "string", missing_count: 0, missing_pct: 0 },
    { name: "region", dtype: "string", missing_count: 12, missing_pct: 0.09 },
    { name: "amount", dtype: "float64", missing_count: 3, missing_pct: 0.02 },
    { name: "order_date", dtype: "datetime", missing_count: 0, missing_pct: 0 },
  ],
  summary_stats: {
    amount: { mean: 412.3, std: 198.4, min: 4.5, max: 9800 },
    region: { unique: 4, top: "West" },
  },
  missing_values: {},
  chart_recommendations: [
    { chart_type: "bar", x_column: "region", y_column: "amount", reason: "Compare totals by region" },
    { chart_type: "line", x_column: "order_date", y_column: "amount", reason: "Trend over time" },
  ],
  ai_explanation: null,
};

export const MOCK_DASHBOARDS: DashboardSummary[] = [
  { id: "dash-1", name: "Q4 Sales Overview", dataset_id: "ds-001", updated_at: "2025-05-11T10:00:00Z" },
  { id: "dash-2", name: "Churn Analysis", dataset_id: "ds-002", updated_at: "2025-05-09T16:30:00Z" },
];

export const MOCK_DASHBOARD: Dashboard = {
  id: "dash-1",
  name: "Q4 Sales Overview",
  dataset_id: "ds-001",
  updated_at: "2025-05-11T10:00:00Z",
  charts: [
    { id: "c1", title: "Revenue by Region", chart_type: "bar", x_column: "region", y_column: "amount" },
    { id: "c2", title: "Daily Revenue", chart_type: "line", x_column: "order_date", y_column: "amount" },
  ],
};

export const MOCK_JOBS: Job[] = [
  {
    id: "job-101",
    name: "Profile sales_q4_2024",
    type: "profile",
    status: "succeeded",
    dataset_id: "ds-001",
    created_at: "2025-05-10T14:20:00Z",
    finished_at: "2025-05-10T14:22:00Z",
  },
  {
    id: "job-102",
    name: "Profile customer_churn",
    type: "profile",
    status: "running",
    dataset_id: "ds-002",
    created_at: "2025-05-12T09:10:00Z",
    finished_at: null,
  },
  {
    id: "job-103",
    name: "AI summary - inventory",
    type: "ai_analysis",
    status: "queued",
    dataset_id: "ds-003",
    created_at: "2025-05-12T11:00:00Z",
    finished_at: null,
  },
];

export const MOCK_CHAT: ChatMessage[] = [
  {
    id: "m1",
    role: "assistant",
    content:
      "Your sales dataset has 12,840 rows. Revenue is highest in the West region. I can suggest charts or SQL if you’d like to explore further.",
    created_at: "2025-05-12T10:00:00Z",
  },
  {
    id: "m2",
    role: "user",
    content: "What columns have missing values?",
    created_at: "2025-05-12T10:01:00Z",
  },
  {
    id: "m3",
    role: "assistant",
    content: "Region (0.09%) and amount (0.02%) have missing values. All other columns are complete.",
    created_at: "2025-05-12T10:01:05Z",
  },
];
