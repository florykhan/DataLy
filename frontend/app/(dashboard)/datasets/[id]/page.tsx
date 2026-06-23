"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Topbar } from "@/components/layout/Topbar";
import { DatasetPreviewTable } from "@/components/datasets/DatasetPreviewTable";
import { DatasetStatsCards } from "@/components/datasets/DatasetStatsCards";
import { MissingValuesPanel } from "@/components/datasets/MissingValuesPanel";
import { SchemaTable } from "@/components/datasets/SchemaTable";
import { ChartCard } from "@/components/dashboards/ChartCard";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useDataset } from "@/hooks/useDatasets";
import type { ChartConfig } from "@/types/dashboard";

export default function DatasetDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";
  const { dataset, loading, error } = useDataset(id);

  if (loading) {
    return (
      <>
        <Topbar title="Dataset" subtitle="Loading…" />
        <div className="p-6">
          <p className="text-slate-400">Loading dataset profile…</p>
        </div>
      </>
    );
  }

  if (error || !dataset) {
    return (
      <>
        <Topbar title="Dataset" subtitle="Not found" />
        <div className="p-6 space-y-3">
          <p className="text-rose-400">{error ?? "Dataset not found"}</p>
          <Link href="/datasets" className="text-sm font-medium text-brand-hover hover:text-white">
            ← Back to datasets
          </Link>
        </div>
      </>
    );
  }

  const chartConfigs: ChartConfig[] = dataset.chart_recommendations.map((c, i) => ({
    id: `rec-${i}`,
    title: c.reason || `${c.chart_type} chart`,
    chart_type: c.chart_type,
    x_column: c.x_column,
    y_column: c.y_column,
  }));

  const isProcessing = dataset.status === "processing" || dataset.status === "pending";
  console.log("Dataset profile:", dataset.preview);

  return (
    <>
      <Topbar title={dataset.name} subtitle={`Dataset · ${dataset.id}`} />
      <div className="space-y-6 p-4 sm:p-6 animate-fade-in">
        {isProcessing && (
          <p className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
            Profiling in progress… this page will update automatically.
          </p>
        )}

        <DatasetStatsCards
          rowCount={dataset.row_count}
          columnCount={dataset.column_count}
          status={dataset.status}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <MissingValuesPanel columns={dataset.columns} />
          <Card>
            <CardHeader>
              <CardTitle>Summary statistics</CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(dataset.summary_stats).length === 0 ? (
                <p className="text-sm text-slate-400">
                  {isProcessing ? "Statistics will appear when profiling completes." : "No numeric statistics available."}
                </p>
              ) : (
                <pre className="max-h-64 overflow-auto rounded-lg border border-white/[0.07] bg-black/30 p-3 font-mono text-xs text-slate-300">
                  {JSON.stringify(dataset.summary_stats, null, 2)}
                </pre>
              )}
            </CardContent>
          </Card>
        </div>

        <SchemaTable columns={dataset.columns} />
        <DatasetPreviewTable rows={dataset.preview} />

        <div>
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-slate-100">Recommended charts</h2>
          {chartConfigs.length === 0 ? (
            <p className="text-sm text-slate-400">
              {isProcessing
                ? "Chart recommendations will appear when profiling completes."
                : "No chart recommendations for this dataset."}
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {chartConfigs.map((chart, index) => (
                <ChartCard
                  key={chart.id}
                  chart={chart}
                  recommendation={dataset.chart_recommendations[index]}
                  preview={dataset.preview}
                />
              ))}
            </div>
          )}
        </div>

        {dataset.ai_explanation && (
          <Card>
            <CardHeader>
              <CardTitle>AI summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-slate-300">{dataset.ai_explanation}</p>
            </CardContent>
          </Card>
        )}

        <div>
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-slate-100">Ask DataLy AI</h2>
          <ChatPanel datasetId={dataset.id} initialMessages={[]} />
        </div>
      </div>
    </>
  );
}
