import { notFound } from "next/navigation";
import { Topbar } from "@/components/layout/Topbar";
import { DashboardGrid } from "@/components/dashboards/DashboardGrid";
import { getDashboard } from "@/services/dashboardService";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function DashboardDetailPage({ params }: Props) {
  const { id } = await params;
  const dashboard = await getDashboard(id);

  if (!dashboard) notFound();

  return (
    <>
      <Topbar title={dashboard.name} subtitle={`Dashboard · ${dashboard.dataset_id}`} />
      <div className="p-4 sm:p-6 animate-fade-in">
        <DashboardGrid charts={dashboard.charts} />
      </div>
    </>
  );
}
