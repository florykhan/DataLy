import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { ColumnInfo } from "@/types/dataset";

export function MissingValuesPanel({ columns }: { columns: ColumnInfo[] }) {
  const withMissing = columns.filter((c) => c.missing_count > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Missing values</CardTitle>
      </CardHeader>
      <CardContent>
        {withMissing.length === 0 ? (
          <p className="text-sm text-emerald-700">No missing values detected.</p>
        ) : (
          <ul className="space-y-3">
            {withMissing.map((col) => (
              <li key={col.name}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-800">{col.name}</span>
                  <span className="text-slate-500">
                    {col.missing_count} ({col.missing_pct}%)
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${Math.min(col.missing_pct * 10, 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
