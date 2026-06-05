"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { executeSqlQuery } from "@/services/sqlEditorService";
import { getWorkspaces, Workspace } from "@/services/workspaceService";

const DEFAULT_SQL = `SELECT * FROM your_table LIMIT 100;`;

export function SqlEditor() {
  const [sql, setSql] = useState(DEFAULT_SQL);
  const [result, setResult] = useState<string | null>(null);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState<number | null>(null);

  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [runningQuery, setRunningQuery] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadWorkspaces() {
      try {
        setLoadingWorkspaces(true);
        setError(null);

        const data = await getWorkspaces();

        setWorkspaces(data);
        setWorkspaceId(data[0]?.id ?? null);
      } catch {
        setError("Failed to load workspaces");
      } finally {
        setLoadingWorkspaces(false);
      }
    }

    loadWorkspaces();
  }, []);

  const runQuery = async () => {
    if (!workspaceId) {
      setError("No workspace selected");
      return;
    }

    try {
      setRunningQuery(true);
      setError(null);
    
      const data = await executeSqlQuery(sql, workspaceId);
      setResult(JSON.stringify(data, null, 2));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Failed to execute query");
    } finally {
      setRunningQuery(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Editor</CardTitle>
          <div className="flex items-center gap-2">
            <select
              value={workspaceId ?? ""}
              disabled={loadingWorkspaces || runningQuery}
              onChange={(event) => setWorkspaceId(Number(event.target.value))}
              className="w-full rounded-lg border border-surface-border bg-black px-3 py-2 text-sm text-slate-300"
            >
              {workspaces.length === 0 ? (
                <option value="">No workspaces</option>
              ) : (
                workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))
              )}
              </select>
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
          <textarea
            className="sql-editor"
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            spellCheck={false}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Results</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="min-h-[280px] rounded-lg bg-slate-50 p-4 text-xs text-slate-600">
            {result ?? "Run a query to see results."}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
