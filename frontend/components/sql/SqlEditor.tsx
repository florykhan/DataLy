"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

const DEFAULT_SQL = `-- SQL Editor (skeleton)
-- Future: execute against warehouse via FastAPI

SELECT region, SUM(amount) AS revenue
FROM sales_q4_2024
GROUP BY region
ORDER BY revenue DESC;`;

/** Client component - interactive SQL editor; FastAPI query endpoint TBD */
export function SqlEditor() {
  const [sql, setSql] = useState(DEFAULT_SQL);
  const [result, setResult] = useState<string | null>(null);

  const runQuery = () => {
    // FastAPI: POST /api/v1/sql/execute
    setResult("Query execution placeholder - connect to backend SQL engine.");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Editor</CardTitle>
          <Button size="sm" onClick={runQuery}>
            Run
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
