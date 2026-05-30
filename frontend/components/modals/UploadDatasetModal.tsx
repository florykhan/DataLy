"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadDataset } from "@/services/datasetService";

type UploadDatasetModalProps = {
  workspaceId: number;
  onUploaded?: () => void;
};

export function UploadDatasetModal({
  workspaceId: _workspaceId,
  onUploaded,
}: UploadDatasetModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload() {
    if (!file) {
      setError("Choose a .csv file");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Only CSV files are supported by the pipeline");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const { dataset_id } = await uploadDataset(file);

      setFile(null);
      setOpen(false);
      onUploaded?.();
      router.push(`/datasets/${dataset_id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred during upload");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        Upload
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-surface-border bg-[#111] p-6 shadow-xl">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-white">Upload dataset</h2>
              <p className="mt-1 text-sm text-slate-400">
                Upload a .csv file — profiled on the server
              </p>
            </div>

            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-surface-border bg-black px-3 py-2 text-sm text-slate-300 file:mr-4 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1 file:text-sm file:font-medium file:text-white"
            />

            {file && <p className="mt-3 text-sm text-slate-400">Selected: {file.name}</p>}

            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setOpen(false);
                  setFile(null);
                  setError("");
                }}
                className="rounded-lg border border-surface-border px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>

              <button
                onClick={handleUpload}
                disabled={loading}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Uploading..." : "Upload file"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
