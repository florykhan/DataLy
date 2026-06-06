/**
 * Dataset API — pipeline endpoints at /api/datasets
 */

import type {
  ChartRecommendation,
  ColumnInfo,
  DatasetDetail,
  DatasetStatus,
  DatasetSummary,
} from "@/types/dataset";
import { apiFetch } from "./apiFetch";

interface BackendDatasetSummary {
  id: string;
  workspace_id: number,
  user_id: number;
  name: string;
  original_filename: string;
  status: string;
  row_count: number | null,
  column_count: number | null,
  upload_time: string;
  completed_at: string | null;
}

interface BackendProfile {
  dataset_id: number;
  row_count: number;
  column_count: number;
  columns: ColumnInfo[];
  summary_stats: Record<string, unknown>;
  categorical_summaries: Record<string, unknown>;
  missing_values: Record<string, unknown>;
  preview: Record<string, unknown>[];
  chart_recommendations: ChartRecommendation[];
  processed_path: string | null;
}

export type Dataset = 
{
  id: string,
  workspace_id: number,
  name: string,
  status: string,
  row_count?: number,
  column_count?: number,
  columns?: JSON,
  updated_at?: string,
}

interface BackendDatasetDetail extends BackendDatasetSummary {
  file_path: string;
  processed_path: string | null;
  profile: BackendProfile | null;
  ai_summary: string | null;
}

function mapStatus(status: string): DatasetStatus {
  switch (status) {
    case "completed":
      return "ready";
    case "failed":
      return "failed";
    case "processing":
      return "processing";
    case "uploaded":
      return "processing";
    default:
      return "pending";
  }
}

function mapSummary(d: BackendDatasetSummary): DatasetSummary {
  return {
    id: d.id,
    workspace_id: d.workspace_id,
    name: d.name,
    status: mapStatus(d.status),
    row_count: d.row_count,
    column_count: d.column_count,
    updated_at: d.completed_at ?? d.upload_time,
  };
}

function mapDetail(d: BackendDatasetDetail): DatasetDetail {
  const profile = d.profile;
  return {
    ...mapSummary(d),
    preview: profile?.preview ?? [],
    columns: profile?.columns ?? [],
    summary_stats: profile?.summary_stats ?? {},
    missing_values: profile?.missing_values ?? {},
    chart_recommendations: profile?.chart_recommendations ?? [],
    ai_explanation: d.ai_summary,
  };
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) return data.detail.map((d: { msg?: string }) => d.msg).join(", ");
  } catch {
    /* ignore */
  }
  return fallback;
}

export async function listWorkspaceDatasets(workspaceId: number): Promise<Dataset[]>{
  const res = await apiFetch(
    `workspaces/${workspaceId}/datasets`,
    {method: "GET"},
  );

  if (!res.ok) {
    throw new Error("Failed to fetch workspace datasets");
  }

  return res.json();
}

export async function listDatasets(): Promise<DatasetSummary[]> {
  const res = await apiFetch("datasets");
  if (!res.ok) throw new Error(await parseError(res, "Failed to fetch datasets"));
  const data: BackendDatasetSummary[] = await res.json();
  return data.map(mapSummary);
}

/** Alias used by the datasets list page */
// export type Dataset = DatasetSummary;

export async function listAllDatasets(): Promise<Dataset[]> {
  const response = await apiFetch(`datasets`, { method: "GET" }); 

  if (!response.ok)
  {
    throw new Error("Failed to fetch datasets");
  }

  return response.json();
}

export async function getDataset(id: string): Promise<DatasetDetail | null> {
  const res = await apiFetch(`datasets/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(await parseError(res, "Failed to fetch dataset"));
  const data: BackendDatasetDetail = await res.json();
  return mapDetail(data);
}

export async function getDatasetProfile(id: number): Promise<BackendProfile | null> {
  const res = await apiFetch(`datasets/${id}/profile`);
  console.log("getDatasetProfile response:", res);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(await parseError(res, "Failed to fetch profile"));
  return res.json();
}

export async function getDatasetCharts(id: number): Promise<ChartRecommendation[]> {
  const res = await apiFetch(`datasets/${id}/charts`);
  console.log("getDatasetCharts response:", res);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(await parseError(res, "Failed to fetch charts"));
  return res.json();
}

export async function uploadDataset(file: File): Promise<{ dataset_id: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await apiFetch("datasets/upload", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(await parseError(res, "Upload failed"));
  }

  const data = await res.json();
  return { dataset_id: data.dataset_id };
}

export async function deleteDataset(datasetId: string, workspaceId: number)
{
  return apiFetch(`workspaces/${workspaceId}/datasets/${datasetId}`, { method: "DELETE" });
}

export async function renameDataset(datasetId: string, workspaceId: number, name: string)
{
  return apiFetch(`workspaces/${workspaceId}/datasets/${datasetId}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}