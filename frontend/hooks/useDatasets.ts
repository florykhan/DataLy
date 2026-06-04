"use client";

import { useCallback, useEffect, useState } from "react";
import { getDataset, listDatasets } from "@/services/datasetService";
import type { DatasetDetail, DatasetSummary } from "@/types/dataset";
import { data } from "react-router-dom";

export function useDatasets() {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listDatasets()
      .then(setDatasets)
      .catch((e) => setError(e instanceof Error ? e.message : "Error"))
      .finally(() => setLoading(false));
  }, []);

  return { datasets, loading, error };
}

export function useDataset(id: string) {
  const [dataset, setDataset] = useState<DatasetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const d = await getDataset(id);
        if (!d) setError("Dataset not found");
        else {
          setError(null);
          setDataset(d);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!dataset) return;
    if (dataset.status === "ready" || dataset.status === "failed") return;

    const interval = setInterval(() => refresh(true), 2000);
    return () => clearInterval(interval);
  }, [dataset?.status, refresh]);

  console.log("useDataset:", {dataset, loading, error});

  return { dataset, loading, error, refresh };
}
