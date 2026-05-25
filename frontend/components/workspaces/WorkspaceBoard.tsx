"use client";

import { FormEvent, useEffect, useState} from "react"
import { useRouter } from "next/navigation";

import {
    Workspace,
    createWorkspace,
    deleteWorkspace,
    getWorkspaces,
    renameWorkspace
} from "@/services/workspaceService";
import { setegid } from "process";

export function WorkspaceBoard()
{
    const router = useRouter();

    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isCreating, setIsCreating] = useState(false);
    const [newName, setNewName] = useState("");

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingName, setEditingName] = useState("");

    async function loadWorkspaces() {
        try {
            setLoading(true);
            setError("");

            const data = await getWorkspaces();
            setWorkspaces(data);
        } catch {
            setError("Failed to load workspaces");
        } finally {
            setLoading(false);
        }
    }
    async function handleCreate(event: FormEvent<HTMLFormElement>)
    {
        event.preventDefault();
    
        const name = newName.trim();
    
        if (!name)
        {
            setError("Workspace name cannot be empy");
            return;
        }

        try {
            setError("");

            const createdWorkspace = await createWorkspace(name);

            setWorkspaces((prev) => [createdWorkspace, ...prev]);
            setNewName("");
            setIsCreating(false);
        } catch {
            setError("Failed to create workspace");
        }
    }

    async function  handleRename(workspaceId: number) {
        const name = editingName.trim();

        if (!name) {
            setError("Workspace name cannot be empty");
            return;
        }

        try {
            setError("");

            const updatedWorkspace = await renameWorkspace(workspaceId, name);

            setWorkspaces((prev) => prev.map((ws) => (ws.id === workspaceId ? updatedWorkspace : ws)));

            setEditingId(null);
            setEditingName("");
        } catch {
            setError("Failed to rename workspace");
        }
    }

    async function  handleDelete(workspaceId: number) {
        const confirmDelete = confirm("Are you sure you want to delete this workspace?");

        if (!confirmDelete) {return;}

        try {
            setError("");

            await deleteWorkspace(workspaceId);

            setWorkspaces((prev) => prev.filter((ws) => ws.id !== workspaceId));
        } catch {
            setError("Failed to delete workspace");
        }
    }

    useEffect(() => { loadWorkspaces(); }, []);

    return (
        <div className="space-y-6">
            <section className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
                        Workspaces
                    </p>
                    <p className="mt-3 text-4xl font-semibold text-slate-950">
                        {workspaces.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
                        Mode
                    </p>
                    <p className="mt-3 text-2xl font-semibold text-slate-950">
                        Development
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
                        Status
                    </p>
                    <p className="mt-3 text-2xl font-semibold text-emerald-600">
                        Active
                    </p>
                </div>
            </section>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {error}
                </div>
            )}

            <section className="rounded-exl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-950">
                            Your Workspaces
                        </h2>
                        <p className="text-sm text-slate-500">
                            Choose where you want to work with datasets, jobs and dashboards.
                        </p>
                    </div>

                    <button onClick={() => setIsCreating(true)} className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600">
                        New Workspace
                    </button>
                </div>

                {isCreating && (
                    <form onSubmit={handleCreate} className="mb-5 rounded-2xl border border-dashed border-red-200 bg-red-50/50 p-4">
                        <label className="mb-2 block text-sm font-medium text-slate-700"> Workspace Name</label>

                        <div className="flex gap-3">
                            <input 
                            value={newName} 
                            onChange={(event) => setNewName(event.target.value)}
                            placeholder="Market Analytics"
                            className="h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-red-500"
                            autoFocus/>

                            <button type="submit" className="rounded-xl bg-red-500 px-4 text-sm font-medium text-white hover:bg-red-600">
                                Create
                            </button>

                            <button 
                            type="button"
                            onClick={() => {setIsCreating(false); setNewName("");}}
                            className="rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-white">
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {loading ? (
                    <p className="py-8 text-sm text-slate-500">Loading workspaces...</p>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        <button 
                            onClick={() => setIsCreating(true)}
                            className="group flex min-h-44 flex-col items-start justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-left hover:border-red-300 hover:bg-red-50/40">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-2xl text-slate-500 shadow-sm group-hover:text-red-500">
                                    +
                                </div>

                                <div>
                                    <p className="font-semibold text-slate-900"> Create workspace</p>
                                    <p className="mt-1 text-sm text-slate-500"> Start a new analytics space.</p>
                                </div>
                            </button>

                            {workspaces.map((ws) => (
                                <div key={ws.id} className="min-h-44 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                                    {editingId === ws.id ? (
                                        <div className="space-y-4">
                                            <div>
                                                <label className="mb-2 block text-sm font-medium text-slate-700"> Rename Workspace</label>

                                                <input 
                                                value={editingName}
                                                onChange={(event) => setEditingName(event.target.value)}
                                                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-red-500"
                                                autoFocus/>
                                            </div>

                                            <div className="flex gap-2">
                                                <button 
                                                onClick={() => handleRename(ws.id)}
                                                className="rounded-xl bg-red-500 px-3 py-2 text-sm font-medium text-white hover:bg-red-600">
                                                    Save
                                                </button>

                                                <button
                                                onClick={() => {setEditingId(null); setEditingName("");}}
                                                className="rounded-xl border border-slate-300 px-3 py-y text-sm font-medium text-slate-700 hover:bg-slate-50">
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex h-full flex-col justify-between">
                                            <div>
                                                <div className="mb-4 flex items-start justify-between">
                                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                                                        {ws.name.slice(0, 2).toUpperCase()}
                                                    </div>

                                                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                                                        active
                                                    </span>
                                                </div>

                                                <h3 className="text-lg font-semibold text-slate-950">
                                                    {ws.name}
                                                </h3>

                                                <p className="mt-1 text-sm text-slate-500">
                                                    Workspace ID: {ws.id}
                                                </p>
                                            </div>

                                            <div className="mt-5 flex flex-wrap gap-2">
                                                <button onClick={() => router.push(`/workspaces/${ws.id}`)} className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">
                                                    Open
                                                </button>

                                                <button onClick={() => {
                                                    setEditingId(ws.id);
                                                    setEditingName(ws.name);
                                                }}
                                                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                                                    Rename
                                                </button>

                                                <button onClick={() => handleDelete(ws.id)}
                                                    className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                                                        Delete
                                                    </button>
                                            </div>
                                        </div>
                                    )}
                                    </div>
                                ))}
                                {workspaces.length === 0 && (
                                    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                                        No workspaces yet. Create one to get started!
                                    </div>
                                )}
                    </div>
                )}
            </section>
        </div>
    )
}
