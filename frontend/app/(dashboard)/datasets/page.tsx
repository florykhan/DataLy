"use client";

import Link from "next/link";
import { Topbar, TopbarUploadAction } from "@/components/layout/Topbar";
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
import { Workspace, getWorkspace } from "@/services/workspaceService";
import DatasetActions from "@/components/datasets/DatasetActions";

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [workspaces, setWorkspaces] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDatasets() {
    try {
      const data = await listAllDatasets();
      setDatasets(data);

      const workspaceIds = [...new Set(data.map((d) => d.workspace_id))];
      const workspaceMap: Record<number, string> = {};

      await Promise.all(
        workspaceIds.map(async (wsid) => {
          try {
            const workspace = await getWorkspace(wsid);
            workspaceMap[wsid] = workspace.name;
          } catch (err) {
            console.error(`Failed to fetch workspace ${wsid}:`, err);
            workspaceMap[wsid] = "Unknown";               
          }
        })
      );
      setWorkspaces(workspaceMap);
      console.log("datasets:" ,data);

    } catch (err) {
      console.error("Failed to fetch datasets:", err);
      setError("Failed to load datasets. Please try again later.");
    } finally {
      setLoading(false);
    }

  }
  
  useEffect(() => { fetchDatasets(); }, []);

  if (loading) {
    return <p>Loading datasets...</p>;
  }

  if (error) {
    return <p className="text-red-500">{error}</p>;
  }

  return (
    <>
      <Topbar title="All Datasets" subtitle="Managed tables and uploaded files" />
      <div className="p-6">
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
                  <Link href={`/datasets/${ds.id}`} className="font-medium text-brand hover:underline">
                    {ds.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Link href={`/workspaces/${ds.workspace_id}`} className="font-medium text-brand hover:underline">
                    {workspaces[ds.workspace_id] || "Loading..."}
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
                <TableCell><DatasetActions datasetId={ds.id} workspaceId={ds.workspace_id} initialName={ds.name} onUpdated={fetchDatasets}/></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}