"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { uploadDataset } from "@/services/datasetService";

/** Client component - CSV upload UI; FastAPI: POST /api/v1/uploads */
export function UploadForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const { dataset_id } = await uploadDataset(file);
      router.push(`/datasets/${dataset_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Upload CSV</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-white/12 bg-white/[0.02] p-10 text-center transition-colors hover:border-brand/40 hover:bg-brand/[0.04]">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition-colors group-hover:text-brand-hover">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-medium text-slate-200">
                {file ? file.name : "Click to choose a CSV file"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Files are sent to the FastAPI backend for profiling (not processed in the browser).
              </p>
            </div>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <Button type="submit" disabled={!file || loading}>
            {loading ? "Uploading…" : "Upload and profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
