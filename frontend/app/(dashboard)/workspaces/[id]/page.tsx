"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Topbar, TopbarUploadAction } from "@/components/layout/Topbar";
import { listDatasets } from "@/services/datasetService";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatNumber } from "@/lib/utils";
import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";

type Workspace = {
    id: string;
    name: string;
    status?: string;
};

const datasets = await listDatasets();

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
          <Topbar title={workspace.name} subtitle="Datasets: Managed tables and uploaded files" actions={<TopbarUploadAction />} />
          <div className="p-6">

            <Link
              href="/workspaces"
              className="text-slate-500 hover:text-slate-900 transition"
            >
              ← Back to workspaces
            </Link>

            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Rows</TableHeaderCell>
                  <TableHeaderCell>Columns</TableHeaderCell>
                  <TableHeaderCell>Updated</TableHeaderCell>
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
                    <TableCell>{formatDate(ds.updated_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      
      );
}