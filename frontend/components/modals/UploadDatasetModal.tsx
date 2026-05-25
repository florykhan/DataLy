"use client";

import { useState } from "react";

type UploadDatasetModalProps = {
    workspaceId: string;
    onUploaded?: () => void;
};

export function UploadDatasetModal({
    workspaceId,
    onUploaded,
}: UploadDatasetModalProps) {
    const [open, setOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleUpload() {
        if (!file)
        {
            setError("Choose a .csv or .json file");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("access_token");

            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/workspaces/${workspaceId}/datasets`,
                {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` },
                    body: formData,
                }
            );

            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.detail || "Upload failed");
            }

            setFile(null);
            setOpen(false);
            onUploaded?.();
        } catch (err: any){
            setError(err.message || "An error occurred during upload");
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
                  <h2 className="text-lg font-semibold text-white">
                    Upload dataset
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Upload a .csv or .json file
                  </p>
                </div>
    
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full rounded-lg border border-surface-border bg-black px-3 py-2 text-sm text-slate-300 file:mr-4 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1 file:text-sm file:font-medium file:text-white"
                />
    
                {file && (
                  <p className="mt-3 text-sm text-slate-400">
                    Selected: {file.name}
                  </p>
                )}
    
                {error && (
                  <p className="mt-3 text-sm text-red-400">
                    {error}
                  </p>
                )}
    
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