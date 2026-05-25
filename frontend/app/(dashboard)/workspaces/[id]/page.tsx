"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Topbar } from "@/components/layout/Topbar";
import Link from "next/link";

type Workspace = {
    id: string;
    name: string;
    status?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function WorkspacePage() {

    const { id } = useParams();
    const [workspace, setWorkspace] = useState<Workspace | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchWorkspace() {
            try {
              const token = localStorage.getItem("access_token");
              const res = await fetch(`${API_URL}/workspaces/${id}`, {
                  headers: { Authorization: `Bearer ${token}`},
              });

              if (!res.ok) {
                  throw new Error(`Failed to fetch workspace: ${res.statusText}`);
              }

              const data = await res.json();
              setWorkspace(data);
            } 
            catch (err) {
                setError("Could not load workspace.");
            } 
            finally {
                setLoading(false);
            }
        }

        fetchWorkspace();
    }, [id]);

    if (loading) {
        return (
          <div className="min-h-screen flex items-center justify-center text-slate-500">
            Loading workspace...
          </div>
        );
      }
    
      if (error || !workspace) {
        return (
        <>
          <Topbar title="Workspace" subtitle="Your analytics home" />
          <div className="min-h-screen flex flex-col items-center justify-center gap-4">
            <p className="text-red-500">{error}</p>
            <Link href="/workspaces" className="text-blue-600 underline">
              Back to workspaces
            </Link>
          </div>
        </>
        );
      }
    
      return (
        <>
          <Topbar title={workspace.name} subtitle="Your analytics home" />
          <div className="min-h-screen bg-slate-50 p-8">
            <div className="max-w-6xl mx-auto">
              <Link
                href="/workspaces"
                className="text-slate-500 hover:text-slate-900 transition"
              >
                ← Back to workspaces
              </Link>
      
              <div className="mt-6 bg-white border border-slate-200 rounded-3xl shadow-sm p-8">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="w-20 h-20 rounded-3xl bg-slate-950 text-white flex items-center justify-center text-2xl font-bold">
                      {workspace.name.slice(0, 2).toUpperCase()}
                    </div>
      
                    <h1 className="mt-6 text-4xl font-bold text-slate-950">
                      {workspace.name}
                    </h1>
      
                    <p className="mt-2 text-slate-500 text-lg">
                      Workspace ID: {workspace.id}
                    </p>
                  </div>
      
                  <span className="px-5 py-2 rounded-full bg-emerald-50 text-emerald-700 text-lg">
                    {workspace.status || "active"}
                  </span>
                </div>
              </div>
      
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-slate-950">Datasets</h2>
                  <p className="mt-2 text-slate-500">
                    Upload and manage datasets for this workspace.
                  </p>
                  <button className="mt-6 px-5 py-3 rounded-2xl bg-slate-950 text-white hover:bg-slate-800">
                    Add Dataset
                  </button>
                </div>
      
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-slate-950">Notebooks</h2>
                  <p className="mt-2 text-slate-500">
                    Create notebooks and run analysis here.
                  </p>
                  <button className="mt-6 px-5 py-3 rounded-2xl border border-slate-300 hover:bg-slate-50">
                    New Notebook
                  </button>
                </div>
      
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-slate-950">Settings</h2>
                  <p className="mt-2 text-slate-500">
                    Manage workspace name, access, and configuration.
                  </p>
                  <button className="mt-6 px-5 py-3 rounded-2xl border border-slate-300 hover:bg-slate-50">
                    Open Settings
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      );
}