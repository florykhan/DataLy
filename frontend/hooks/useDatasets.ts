"use client";

import { useCallback, useEffect, useState } from "react";
import { getDataset, listDatasets } from "@/services/datasetService";
import type { DatasetDetail, DatasetSummary } from "@/types/dataset";

export function useDatasets() {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listDatasets().then(setDatasets).finally(() => setLoading(false));
  }, []);

  return { datasets, loading };
}

export function useDataset(id: string) {
  const [dataset, setDataset] = useState<DatasetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    getDataset(id)
      .then((d) => {
        if (!d) setError("Dataset not found");
        else setDataset(d);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { dataset, loading, error, refresh };
}
