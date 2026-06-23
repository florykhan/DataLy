"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { executeSqlQuery, type SqlExecuteResponse } from "@/services/sqlEditorService";
import { getWorkspaces, Workspace } from "@/services/workspaceService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { MonacoSqlEditor } from "./MonacoSqlEditor";



const DEFAULT_SQL = `SELECT * FROM your_table LIMIT 100;`;

type SqlEditorProps = {
  initialDatasetName?: string;
  initialWorkspaceId?: number | null;
}

function initQuery(datasetName: string) {
  const escapedName = datasetName.replaceAll('"', '""');

  return `SELECT * FROM "${escapedName}" LIMIT 10;`;
}

export function SqlEditor({ initialDatasetName, initialWorkspaceId }: SqlEditorProps) {
  const [sql, setSql] = useState(() => 
    initialDatasetName ? initQuery(initialDatasetName) : DEFAULT_SQL);
  const [result, setResult] = useState<SqlExecuteResponse | null>(null);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState<number | null>(null);

  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [runningQuery, setRunningQuery] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    setSql(initialDatasetName ? initQuery(initialDatasetName) : DEFAULT_SQL);
  }, [initialDatasetName, initialWorkspaceId]);

  useEffect(() => {
    async function loadWorkspaces() {
      try {
        setLoadingWorkspaces(true);
        setError(null);

        const data = await getWorkspaces();

        const selectedWorkspaceId =
          initialWorkspaceId && data.some((ws) => ws.id === initialWorkspaceId)
          ? initialWorkspaceId : data[0]?.id ?? null;

        setWorkspaces(data);
        setWorkspaceId(selectedWorkspaceId);
      } catch {
        setError("Failed to load workspaces");
      } finally {
        setLoadingWorkspaces(false);
      }
    }

    loadWorkspaces();
  }, [initialWorkspaceId]);

  const runQuery = async () => {
    if (!workspaceId) {
      setError("No workspace selected");
      return;
    }

    try {
      setRunningQuery(true);
      setError(null);
    
      const data = await executeSqlQuery(sql, workspaceId);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Failed to execute query");
    } finally {
      setRunningQuery(false);
    }
  };

  const selectedWorkspace = workspaces.find((ws) => ws.id === workspaceId);

  const contextLabel = loadingWorkspaces
    ? "Loading workspace..."
    : selectedWorkspace
      ? initialDatasetName
        ? `${selectedWorkspace.name} / ${initialDatasetName}`
        : selectedWorkspace.name
      : "No workspace selected";

  return (
    <div className="grid min-w-0 gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="min-w-0">
            <CardTitle>Editor</CardTitle>
            <p className="mt-1 max-w-[420px] truncate text-xs text-slate-500">
              {contextLabel}
            </p>
          </div>
          <Button
            size="sm"
            onClick={runQuery}
            disabled={loadingWorkspaces || runningQuery || !workspaceId}
          >
            {runningQuery ? "Running..." : "Run"}
          </Button>
        </CardHeader>
        <CardContent>
          <MonacoSqlEditor
            value={sql}
            onChange={setSql}
            onRun={runQuery}
            disabled={loadingWorkspaces || runningQuery || !workspaceId}
          />
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Results</CardTitle>
        </CardHeader>
        <CardContent className="min-w-0 overflow-hidden">
          {error ? (
            <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
              {error}
            </p>
          ) : result ? (
            <div className="space-y-3">
              {result.mutated && (
                <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                  Dataset updated. Profiling restarted for{" "}
                  {result.reprocessed_dataset_ids.length} dataset
                  {result.reprocessed_dataset_ids.length === 1 ? "" : "s"}.
                </p>
              )}
              <Table className="min-w-max">
                <TableHead>
                  <TableRow>
                    {result.columns.map((col, index) => (
                      <TableHeaderCell key={`${col}-${index}`}>
                        <span className="block whitespace-nowrap">
                          {col}
                        </span>
                      </TableHeaderCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {result.rows.length === 0 ? (
                    <TableRow>
                      <TableCell 
                        colSpan={result.columns.length || 1}
                        className="text-center text-slate-500">
                          No rows returned.
                        </TableCell>
                    </TableRow>
                  ) : (
                    result.rows.map((row, rowIndex) => (
                      <TableRow key={rowIndex}>
                        {row.map((cell, cellIndex) => {
                          const value = cell === null ? "NULL" : String(cell);

                          return (
                            <TableCell key={cellIndex}>
                              <span
                                title={value}
                                className="block max-w-[260px] truncate whitespace-nowrap"
                              >
                                {cell === null ? (
                                  <span className="text-slate-400">NULL</span>
                                ) : (value)}
                                </span>
                            </TableCell>
                          )
                        })}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <p className="text-xs text-slate-500">
                {result.row_count} row{result.row_count === 1 ? "" : "s"} returned
              </p>
            </div>
          ) : (
            <div className="flex min-h-[280px] items-center justify-center rounded-lg border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-slate-500">
              Run a query to see results.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
