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
import type { Dataset } from "@/services/datasetService";

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDatasets() {
    try {
      setError("");
      const data = await listAllDatasets();
      setDatasets(data);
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
          <p className="text-slate-500">Loading datasets...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Topbar title="All Datasets" subtitle="Managed tables and uploaded files" />
        <div className="p-6">
          <p className="text-red-500">{error}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title="All Datasets" subtitle="Managed tables and uploaded files" />
      <div className="p-6">
        {datasets.length === 0 ? (
          <p className="text-sm text-slate-500">
            No datasets yet.{" "}
            <Link href="/datasets/upload" className="text-brand hover:underline">
              Upload a CSV
            </Link>
          </p>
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
                      href={`/datasets/${ds.id}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {ds.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-slate-500">—</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        ds.status === "ready"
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
                  <TableCell className="text-slate-400">—</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </>
  );
}
