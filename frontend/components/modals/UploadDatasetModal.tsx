"use client";

import { apiFetch } from "@/services/apiFetch";
import { useState } from "react";
import { Workspace } from "@/services/workspaceService";
import { CreateWorkspaceBtn } from "../workspaces/CreateWorkspaceBtn";

type UploadDatasetModalProps = {
    workspaceId: number;
    workspaces?: Record<number, string>;
    onUploaded?: () => void;
    onCreateWorkspace?: () => void;
};


export function UploadDatasetModal({
    workspaceId,
    workspaces,
    onUploaded,
    onCreateWorkspace
}: UploadDatasetModalProps) {
    const [open, setOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<number | "">("");

    async function handleUpload() {
        const validWorkspaceId = workspaceId !== -1 ? workspaceId : selectedWorkspaceId;

        if (!file)
        {
            setError("Choose a .csv or .json file");
            return;
        }

        if (validWorkspaceId === -1) 
        {
            setError("Select a workspace");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("access_token");

            const res = await apiFetch(
                `workspaces/${validWorkspaceId}/datasets`,
                {
                    method: "POST",
                    body: formData,
                }
            );

            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.detail || "Upload failed");
            }

            setFile(null);
            setSelectedWorkspaceId("");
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
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-app"
          >
            Upload
          </button>
    
          {open && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in-fast">
              <div className="w-full max-w-md rounded-2xl border border-white/10 bg-app-raised/95 p-6 shadow-elevated backdrop-blur-2xl">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold tracking-tight text-slate-50">
                    Upload dataset
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Upload a .csv or .json file
                  </p>
                </div>

                {(workspaces != undefined && workspaceId === -1) && (
                  <div className="mb-4">
                    <label className="mb-2 block text-sm text-slate-300">
                      Workspace
                    </label>

                    {Object.keys(workspaces).length > 0 ? (
                      <select
                        value={selectedWorkspaceId}
                        onChange={(e) =>
                          setSelectedWorkspaceId(e.target.value === "" ? "" : Number(e.target.value))
                        }
                        className="field [&>option]:bg-app-raised [&>option]:text-slate-200"
                      >
                        <option value="">Choose workspace</option>

                        {Object.entries(workspaces ?? {}).map(([id, name]) => (
                          <option key={id} value={id}>
                            {name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <CreateWorkspaceBtn onCreated={(ws) =>{
                        setSelectedWorkspaceId(ws.id);
                        onUploaded?.();
                      }}/>
                    )}
                  </div>
                )}
    
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="field text-slate-400 file:mr-4 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1 file:text-sm file:font-medium file:text-white hover:file:bg-brand-hover"
                />
    
                {file && (
                  <p className="mt-3 text-sm text-slate-400">
                    Selected: <span className="text-slate-200">{file.name}</span>
                  </p>
                )}
    
                {error && (
                  <p className="mt-3 text-sm text-rose-400">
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
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-white/[0.08]"
                  >
                    Cancel
                  </button>
    
                  <button
                    onClick={handleUpload}
                    disabled={loading}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover disabled:opacity-50"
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