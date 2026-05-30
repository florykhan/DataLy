"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ChartRenderer } from "@/components/charts/ChartRenderer";
import type { ChartConfig } from "@/types/dashboard";
import type { ChartRecommendation } from "@/types/dataset";

interface ChartCardProps {
  chart: ChartConfig;
  recommendation?: ChartRecommendation;
  preview?: Record<string, unknown>[];
}

export function ChartCard({ chart, recommendation, preview }: ChartCardProps) {
  const canRender = recommendation && preview && preview.length > 0;

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{chart.title}</CardTitle>
        <Badge variant="info">{chart.chart_type}</Badge>
      </CardHeader>
      <CardContent>
        {canRender ? (
          <ChartRenderer recommendation={recommendation} preview={preview} />
        ) : (
          <div className="flex h-48 items-center justify-center rounded-md border border-dashed border-surface-border bg-slate-50 text-sm text-slate-400">
            Chart preview unavailable
            {chart.x_column && (
              <span className="ml-1">
                · {chart.x_column} × {chart.y_column ?? "count"}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
