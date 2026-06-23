"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteDataset, renameDataset } from "@/services/datasetService";

type Props = {
    datasetId: string;
    workspaceId: number;
    initialName: string;
    onUpdated: () => void;
};


export default function DatasetActions({ datasetId, initialName, workspaceId, onUpdated }: Props) {    
    const router = useRouter();
    
    const [loading, setLoading] = useState(false);

    async function handleDelete() {
        const confirmed = confirm("Are you sure you want to delete this dataset?");

        if (!confirmed) return;

        setLoading(true);
        
        try {
            await deleteDataset(datasetId, workspaceId);
            onUpdated();
        } finally {
            setLoading(false);
        }
    }

    async function handleRename() {
        const newName = prompt("New dataset name:", initialName);

        if (!newName || newName === initialName) return;

        setLoading(true);

        try {
            await renameDataset(datasetId, workspaceId, newName);
            onUpdated();
        } finally {
            setLoading(false);
        }
    }

    function handleOpenInSqlEditor() {
        const params = new URLSearchParams( {
            dataset: initialName,
            datasetId,
            workspaceId: String(workspaceId),
        });

        router.push(`/sql-editor?${params.toString()}`);
    }

    return (
        <div className="flex items-center gap-1">
            <button
                onClick={handleRename}
                disabled={loading}
                className="rounded-md px-2.5 py-1.5 text-sm text-amber-300/90 transition-colors hover:bg-amber-500/10 hover:text-amber-300 disabled:opacity-50"
            >
                Rename
            </button>
            <button
                onClick={handleDelete}
                disabled={loading}
                className="rounded-md px-2.5 py-1.5 text-sm text-rose-300/90 transition-colors hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
            >
                Delete
            </button>
            <button
                onClick={handleOpenInSqlEditor}
                disabled={loading}
                className="rounded-md px-2.5 py-1.5 text-sm text-indigo-300/90 transition-colors hover:bg-indigo-500/10 hover:text-indigo-300 disabled:opacity-50"
            >
                Open in SQL Editor
            </button>
        </div>
    );
}
