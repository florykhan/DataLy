"use client";

import { FormEvent, useState } from "react";
import { createWorkspace, Workspace } from "@/services/workspaceService";

type CreateWorkspaceBtnProps = {
    onCreated: (workspace: Workspace) => void;
};

export function CreateWorkspaceBtn({ onCreated}: CreateWorkspaceBtnProps) {
    const [isCreating, setIsCreating] = useState(false);
    const [newName, setNewName] = useState("");
    const [error, setError] = useState("");

    async function handleCreate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const name = newName.trim();

        if (!name) {
            setError("Workspace name cannot be empty");
            return;
        }

        try {
            setError("");

            const createdWorkspace = await createWorkspace(name);

            onCreated?.(createdWorkspace);

            setNewName("");
            setIsCreating(false);
        } catch {
            setError("Failed to create workspace.");
        }
    }

    if (!isCreating)
    {
        return (
            <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="w-full rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover">
                New Workspace
            </button>
        );
    }

    return (
        <form onSubmit={handleCreate} className="space-y-3">
            <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Workspace name"
                className="field"
                autoFocus
            />

            {error && (
                <p className="text-sm text-rose-400">{error}</p>
            )}

            <div className="flex gap-2">
                <button
                type="submit"
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover">
                    Create
                </button>

                <button
                type="button"
                onClick={() => {
                    setIsCreating(false);
                    setNewName("");
                    setError("");
                }}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-white/[0.08]">
                    Cancel
                </button>
            </div>
        </form>
    )
}