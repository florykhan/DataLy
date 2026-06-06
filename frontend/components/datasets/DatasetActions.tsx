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
        <div className="flex items-center gap-2">
            <button
                onClick={handleRename}
                disabled={loading}
                className="rounded-lg px-3 py-2 text-sm text-yellow-400 hover:bg-yellow-500/10"
            >
                Rename
            </button>
            <button
                onClick={handleDelete}
                disabled={loading}
                className="rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
            >
                Delete
            </button>
            <button
                onClick={handleOpenInSqlEditor}
                disabled={loading}
                className="rounded-lg px-3 py-2 text-sm text-blue-400 hover:bg-blue-500/10"
            >
                Open in SQL Editor
            </button>
        </div>
    );
}
