/**
 * HTTP client for DataLy API. Frontend must not process CSV data locally.
 */

import type { DatasetDetail } from "../types/dataset";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const uploadApi = {
  uploadCsv: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ dataset_id: string; filename: string; status: string }>(
      "/uploads",
      { method: "POST", body: form }
    );
  },
};

export const datasetApi = {
  list: () => request<{ datasets: unknown[] }>("/datasets"),
  get: (id: string) => request<DatasetDetail>(`/datasets/${id}`),
};
