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
import { CreateWorkspaceBtn } from "./CreateWorkspaceBtn";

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
        <div className="space-y-6 animate-fade-in">
            <section className="grid gap-4 sm:grid-cols-3">
                <div className="glass-card p-6">
                    <p className="section-label">Workspaces</p>
                    <p className="relative mt-3 text-4xl font-semibold tracking-tight text-slate-50">
                        {workspaces.length}
                    </p>
                </div>

                <div className="glass-card p-6">
                    <p className="section-label">Mode</p>
                    <p className="relative mt-3 text-2xl font-semibold text-slate-50">
                        Development
                    </p>
                </div>

                <div className="glass-card p-6">
                    <p className="section-label">Status</p>
                    <p className="relative mt-3 flex items-center gap-2 text-2xl font-semibold text-emerald-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
                        Active
                    </p>
                </div>
            </section>

            {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                    {error}
                </div>
            )}

            <section className="glass-card p-6">
                <div className="relative mb-5 flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight text-slate-50">
                            Your Workspaces
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-400">
                            Choose where you want to work with datasets, jobs and dashboards.
                        </p>
                    </div>
                </div>

                {isCreating && (
                    <form onSubmit={handleCreate} className="relative mb-5 rounded-2xl border border-dashed border-brand/30 bg-brand/[0.06] p-4">
                        <label className="mb-2 block text-sm font-medium text-slate-300"> Workspace Name</label>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <input 
                            value={newName} 
                            onChange={(event) => setNewName(event.target.value)}
                            placeholder="Market Analytics"
                            className="field h-10 flex-1"
                            autoFocus/>

                            <button type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover">
                                Create
                            </button>

                            <button 
                            type="button"
                            onClick={() => {setIsCreating(false); setNewName("");}}
                            className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.08]">
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {loading ? (
                    <p className="relative py-8 text-sm text-slate-400">Loading workspaces...</p>
                ) : (
                    <div className="relative grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        <button 
                            onClick={() => setIsCreating(true)}
                            className="group flex min-h-44 flex-col items-start justify-between rounded-2xl border border-dashed border-white/15 bg-white/[0.015] p-5 text-left transition-colors hover:border-brand/40 hover:bg-brand/[0.05] focus-ring">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-2xl text-slate-400 transition-colors group-hover:text-brand-hover">
                                    +
                                </div>

                                <div>
                                    <p className="font-semibold text-slate-100"> Create workspace</p>
                                    <p className="mt-1 text-sm text-slate-400"> Start a new analytics space.</p>
                                </div>
                            </button>

                            {workspaces.map((ws) => (
                                <div key={ws.id} className="group min-h-44 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 transition-all hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.04] hover:shadow-elevated">
                                    {editingId === ws.id ? (
                                        <div className="space-y-4">
                                            <div>
                                                <label className="mb-2 block text-sm font-medium text-slate-300"> Rename Workspace</label>

                                                <input 
                                                value={editingName}
                                                onChange={(event) => setEditingName(event.target.value)}
                                                className="field h-10 w-full"
                                                autoFocus/>
                                            </div>

                                            <div className="flex gap-2">
                                                <button 
                                                onClick={() => handleRename(ws.id)}
                                                className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover">
                                                    Save
                                                </button>

                                                <button
                                                onClick={() => {setEditingId(null); setEditingName("");}}
                                                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.08]">
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex h-full flex-col justify-between">
                                            <div>
                                                <div className="mb-4 flex items-start justify-between">
                                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-gradient text-sm font-bold text-white shadow-glow-sm">
                                                        {ws.name.slice(0, 2).toUpperCase()}
                                                    </div>

                                                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-inset ring-emerald-500/25">
                                                        active
                                                    </span>
                                                </div>

                                                <h3 className="text-lg font-semibold text-slate-50">
                                                    {ws.name}
                                                </h3>

                                                <p className="mt-1 text-sm text-slate-400">
                                                    Workspace ID: {ws.id}
                                                </p>
                                            </div>

                                            <div className="mt-5 flex flex-wrap gap-2">
                                                <button onClick={() => router.push(`/workspaces/${ws.id}`)} className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white shadow-glow-sm transition-colors hover:bg-brand-hover">
                                                    Open
                                                </button>

                                                <button onClick={() => {
                                                    setEditingId(ws.id);
                                                    setEditingName(ws.name);
                                                }}
                                                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.08]">
                                                    Rename
                                                </button>

                                                <button onClick={() => handleDelete(ws.id)}
                                                    className="rounded-lg border border-rose-500/20 px-3 py-2 text-sm font-medium text-rose-300 transition-colors hover:bg-rose-500/10">
                                                        Delete
                                                    </button>
                                            </div>
                                        </div>
                                    )}
                                    </div>
                                ))}
                                {workspaces.length === 0 && (
                                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-sm text-slate-400">
                                        No workspaces yet. Create one to get started!
                                    </div>
                                )}
                    </div>
                )}
            </section>
        </div>
    )
}
