import { useParams } from "react-router-dom";
import { DatasetDashboard } from "../features/dashboard/DatasetDashboard";

export function DashboardPage() {
  const { datasetId } = useParams<{ datasetId: string }>();

  if (!datasetId) {
    return <p>Missing dataset ID.</p>;
  }

  return <DatasetDashboard datasetId={datasetId} />;
}
