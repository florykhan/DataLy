import { ChartCard } from "./ChartCard";
import type { ChartConfig } from "@/types/dashboard";

export function DashboardGrid({ charts }: { charts: ChartConfig[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {charts.map((chart) => (
        <ChartCard key={chart.id} chart={chart} />
      ))}
    </div>
  );
}
