import { useDataset } from "../../hooks/useDataset";
import { ColumnInfoPanel } from "./ColumnInfoPanel";
import { PreviewTable } from "./PreviewTable";
import { SummaryStats } from "./SummaryStats";
import { ChartRecommendations } from "./ChartRecommendations";

interface Props {
  datasetId: string;
}

export function DatasetDashboard({ datasetId }: Props) {
  const { data, loading, error } = useDataset(datasetId);

  if (loading) return <p>Loading dataset…</p>;
  if (error) return <p>Error: {error}</p>;
  if (!data) return <p>No data.</p>;

  return (
    <section>
      <h1>{data.name ?? "Dataset"}</h1>
      <p>Status: {data.status}</p>
      <PreviewTable rows={data.preview} />
      <ColumnInfoPanel columns={data.columns} />
      <SummaryStats stats={data.summary_stats} />
      <ChartRecommendations charts={data.chart_recommendations} />
      {data.ai_explanation && (
        <section>
          <h2>AI insight</h2>
          <p>{data.ai_explanation}</p>
        </section>
      )}
    </section>
  );
}
