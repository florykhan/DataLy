"use client";

import { UploadDatasetModal } from "@/components/modals/UploadDatasetModal";
import { Topbar, TopbarUploadAction } from "@/components/layout/Topbar";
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
import DatasetActions from "@/components/datasets/DatasetActions";
import { apiFetch } from "@/services/apiFetch";
import { Workspace } from "@/services/workspaceService";

type Dataset = {
    id: string;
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
          <div className="flex min-h-screen items-center justify-center text-slate-400">
            Loading workspace...
          </div>
        );
      }
    
      if (error || !workspace) {
        return (
        <>
          <Topbar title="Workspace" subtitle="Your analytics home" />
          <div className="flex min-h-screen flex-col items-center justify-center gap-4">
            <p className="text-rose-400">{error}</p>
            <Link href="/workspaces" className="font-medium text-brand-hover hover:text-white">
              Back to workspaces
            </Link>
          </div>
        </>
        );
      }
    
      return (
        <>
          <Topbar
            title={`${workspace.name} · Datasets`}
            subtitle="Managed tables and uploaded files"
            actions={
              <UploadDatasetModal
                workspaceId={workspace.id}
                onUploaded={loadDatasets}
              />
            }
          />
          <div className="p-4 sm:p-6 animate-fade-in">

            <Link
              href="/workspaces"
              className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-slate-100"
            >
              ← Back to workspaces
            </Link>

            {loadingDatasets && (
              <p className="mb-3 text-sm text-slate-400">Loading datasets...</p>
            )}

            {datasetsError && (
              <p className="mb-3 text-sm text-rose-400">{datasetsError}</p>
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
                      <Link href={`/datasets/${ds.id}`} className="font-medium text-slate-100 transition-colors hover:text-brand-hover">
                        {ds.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ds.status === "completed" ? "success" : ds.status === "failed" ? "error" : "warning"}>
                        {ds.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{ds.row_count != null ? formatNumber(ds.row_count) : "-"}</TableCell>
                    <TableCell>{ds.column_count ?? "-"}</TableCell>
                    <TableCell>{ds.updated_at ? formatDate(ds.updated_at) : "-"}</TableCell>
                    <TableCell><DatasetActions datasetId={ds.id} workspaceId={workspace.id} initialName={ds.name} onUpdated={loadDatasets}/></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      
      );
}