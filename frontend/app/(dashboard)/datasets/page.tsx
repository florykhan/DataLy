"use client";

import Link from "next/link";
import { Topbar } from "@/components/layout/Topbar";
import { Badge } from "@/components/ui/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { listAllDatasets } from "@/services/datasetService";
import { formatDate, formatNumber } from "@/lib/utils";
import { useEffect, useState } from "react";
import { Dataset } from "@/services/datasetService";
import { Workspace, getWorkspaces } from "@/services/workspaceService";
import DatasetActions from "@/components/datasets/DatasetActions";
import { UploadDatasetModal } from "@/components/modals/UploadDatasetModal";

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [workspaces, setWorkspaces] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDatasets() {
    try {
      setError("");
      const data = await listAllDatasets();
      setDatasets(data);

      const allWorkspaces = await getWorkspaces();
      const workspaceMap: Record<number, string> = Object.fromEntries(
        allWorkspaces.map((ws) => [ws.id, ws.name])
      );

      setWorkspaces(workspaceMap);

    } catch (err) {
      console.error("Failed to fetch datasets:", err);
      setError("Failed to load datasets. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDatasets();
  }, []);

  if (loading) {
    return (
      <>
        <Topbar title="All Datasets" subtitle="Managed tables and uploaded files" />
        <div className="p-6">
          <p className="text-slate-400">Loading datasets...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Topbar title="All Datasets" subtitle="Managed tables and uploaded files" />
        <div className="p-6">
          <p className="text-rose-400">{error}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar
        title="All Datasets"
        subtitle="Managed tables and uploaded files"
        actions={
          <UploadDatasetModal
            workspaceId={-1}
            onUploaded={fetchDatasets}
            workspaces={workspaces}
          />
        }
      />
      <div className="p-4 sm:p-6 animate-fade-in">
        {datasets.length === 0 ? (
          <div className="glass-card flex flex-col items-center justify-center gap-3 p-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2 4 3 8 3s8-1 8-3V7M4 7c0 2 4 3 8 3s8-1 8-3M4 7c0-2 4-3 8-3s8 1 8 3" />
              </svg>
            </span>
            <p className="relative text-sm text-slate-400">No datasets yet. Upload a file to get started.</p>
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Workspace</TableHeaderCell>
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
                    <Link
                      href={`datasets/${ds.id}`}
                      className="font-medium text-slate-100 transition-colors hover:text-brand-hover"
                    >
                      {ds.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-slate-400">{workspaces[ds.workspace_id] ?? ds.workspace_id}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        ds.status === "completed"
                          ? "success"
                          : ds.status === "failed"
                            ? "error"
                            : "warning"
                      }
                    >
                      {ds.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{ds.row_count != null ? formatNumber(ds.row_count) : "—"}</TableCell>
                  <TableCell>{ds.column_count ?? "—"}</TableCell>
                  <TableCell>{formatDate(ds.updated_at)}</TableCell>
                  <TableCell className="text-slate-400"><DatasetActions datasetId={ds.id} workspaceId={ds.workspace_id} initialName={ds.name} onUpdated={fetchDatasets}/></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </>
  );
}
