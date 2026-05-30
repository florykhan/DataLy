/**
 * Dataset API — mock until FastAPI is connected.
 * FastAPI: GET /api/v1/datasets, GET /api/v1/datasets/{id}, POST /api/v1/uploads
 */

import {
  MOCK_DATASET_DETAIL,
  MOCK_DATASETS,
} from "@/lib/mock-data";
import type { DatasetDetail, DatasetSummary } from "@/types/dataset";

export async function listDatasets(): Promise<DatasetSummary[]> {
  // return apiFetch<DatasetSummary[]>("/datasets");
  return MOCK_DATASETS;
}

// export async function getDataset(id: string): Promise<DatasetDetail | null> {
//   // return apiFetch<DatasetDetail>(`/datasets/${id}`);
//   const found = MOCK_DATASETS.find((d) => d.id === id);
//   if (!found) return null;
//   return { ...MOCK_DATASET_DETAIL, ...found, id };
// }

// export async function uploadDataset(_file: File): Promise<{ dataset_id: string }> {
//   // FastAPI: POST /api/v1/uploads (multipart)
//   return { dataset_id: "ds-new-mock" };
// }

import { apiFetch } from "./apiFetch";

export async function deleteDataset(datasetId: number, workspaceId: number)
{
  return apiFetch(`workspaces/${workspaceId}/datasets/${datasetId}`, { method: "DELETE" });
}

export async function renameDataset(datasetId: number, workspaceId: number, name: string)
{
  return apiFetch(`workspaces/${workspaceId}/datasets/${datasetId}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export type Dataset = 
{
  id: number,
  workspace_id: number,
  name: string,
  status: string,
  row_count?: number,
  column_count?: number,
  updated_at: string,
}

export async function listAllDatasets(): Promise<Dataset[]> {
  const response = await apiFetch(`datasets`, { method: "GET" }); 

  if (!response.ok)
  {
    throw new Error("Failed to fetch datasets");
  }

  return response.json();
}