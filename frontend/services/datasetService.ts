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
  columns?: JSON,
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

export async function getDataset(datasetId: number): Promise<Dataset> {
  const response = await apiFetch(`datasets/${datasetId}`, { method: "GET" });

  if (!response.ok)
  {
    throw new Error(`Failed to fetch dataset ${datasetId}`);
  } 

  return response.json();
}