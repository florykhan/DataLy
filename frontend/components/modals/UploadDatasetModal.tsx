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

    console.log("AAAAAAAAAAAAAAAAAAAA:", workspaces)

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
                        className="w-full rounded-lg border border-surface-border bg-black px-3 py-2 text-sm text-slate-300"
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