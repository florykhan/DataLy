"use client";

import { UploadDatasetModal } from "@/components/modals/UploadDatasetModal";
import { Topbar, TopbarUploadAction } from "@/components/layout/Topbar";
// import { listDatasets } from "@/services/datasetService";
import { formatDate, formatNumber } from "@/lib/utils";
import { useParams, useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { useEffect, useState } from "react";
import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { apiFetch } from "@/services/apiFetch";
import DatasetActions from "@/components/datasets/DatasetActions";


type Workspace = {
    id: number;
    name: string;
    status?: string;
};

type Dataset = {
    id: number;
    name: string;
    status: string;
    row_count?: number | null;
    column_count?: number | null;
    updated_at: string;
}

// const datasets = await listDatasets();

// const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function WorkspacePage() {

    // const router = useRouter();
    const { id } = useParams();
    const [workspace, setWorkspace] = useState<Workspace | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [ datasets, setDatasets ] = useState<Dataset[]>([]);
    const [loadingDatasets, setLoadingDatasets] = useState(true);
    const [datasetsError, setDatasetsError] = useState("");

    console.log("PAPAPAPAPAAPAPPAAPPAPAPA:::,", id);

    async function loadDatasets() {
      try {
        setLoadingDatasets(true);
        setDatasetsError("");

        const res = await apiFetch(`workspaces/${id}/datasets`, {
          method: "GET",
        });

        if (!res.ok){
          const data = await res.json().catch(() => null);
          throw new Error(data?.detail || "Failed to load datasets");
        }

        const data = await res.json();
        setDatasets(data);
      } catch (err: any) {
        setDatasetsError(err.message || "An error occurred while loading datasets");
      } finally {
        setLoadingDatasets(false);
      }
    }

    useEffect(() => {
      loadDatasets();
    }, [id]);

    useEffect(() => {
        async function fetchWorkspace() {
            try {
              const res = await apiFetch(`workspaces/${id}`);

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
          <Topbar title={`${workspace.name} — Datasets`} subtitle="Datasets: Managed tables and uploaded files"/>
          <div className="p-6">

            <Link
              href="/workspaces"
              className="text-slate-500 hover:text-slate-900 transition"
            >
              ← Back to workspaces
            </Link>

            <div className="mb-4 flex items-center justify-end">
              {/* <h1 className="text-xl font-semibold text-white">Datasets</h1> */}
              
              <UploadDatasetModal 
                workspaceId={workspace.id}
                onUploaded={loadDatasets}
              />
            </div>

            {loadingDatasets && (
              <p className="mb-3 text-sm text-slate-400">Loading datasets...</p>
            )}

            {datasetsError && (
              <p className="mb-3 text-sm text-red-400">{datasetsError}</p>
            )}

            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Rows</TableHeaderCell>
                  <TableHeaderCell>Columns</TableHeaderCell>
                  <TableHeaderCell>Updated</TableHeaderCell>
                  <TableHeaderCell>Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {datasets.map((ds) => (
                  <TableRow key={ds.id}>
                    <TableCell>
                      <Link href={`/datasets/${ds.id}`} className="font-medium text-brand hover:underline">
                        {ds.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ds.status === "ready" ? "success" : ds.status === "failed" ? "error" : "warning"}>
                        {ds.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{ds.row_count != null ? formatNumber(ds.row_count) : "—"}</TableCell>
                    <TableCell>{ds.column_count ?? "—"}</TableCell>
                    <TableCell>{ds.updated_at ? formatDate(ds.updated_at) : "—"}</TableCell>
                    <TableCell><DatasetActions datasetId={ds.id} workspaceId={workspace.id} initialName={ds.name} onUpdated={loadDatasets}/></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      
      );
}