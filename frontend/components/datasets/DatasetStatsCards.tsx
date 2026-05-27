import { Card, CardContent } from "@/components/ui/Card";
import { formatNumber } from "@/lib/utils";

interface Props {
  rowCount: number | null;
  columnCount: number | null;
  status: string;
}

export function DatasetStatsCards({ rowCount, columnCount, status }: Props) {
  const stats = [
    { label: "Rows", value: rowCount != null ? formatNumber(rowCount) : "-" },
    { label: "Columns", value: columnCount ?? "-" },
    { label: "Status", value: status },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {stats.map((s) => (
        <Card key={s.label}>
          <CardContent className="py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {s.label}
            </p>
            <p className="mt-1 text-2xl font-semibold capitalize text-slate-900">{s.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
