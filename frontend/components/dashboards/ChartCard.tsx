"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { ChartConfig } from "@/types/dashboard";

/** Client component - chart library (Recharts/Plotly) will render here */
export function ChartCard({ chart }: { chart: ChartConfig }) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{chart.title}</CardTitle>
        <Badge variant="info">{chart.chart_type}</Badge>
      </CardHeader>
      <CardContent>
        <div className="flex h-48 items-center justify-center rounded-md border border-dashed border-surface-border bg-slate-50 text-sm text-slate-400">
          Chart placeholder
          {chart.x_column && (
            <span className="ml-1">
              · {chart.x_column} × {chart.y_column ?? "count"}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
