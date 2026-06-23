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
          <p className="flex items-center gap-2 text-sm text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            No missing values detected.
          </p>
        ) : (
          <ul className="space-y-3.5">
            {withMissing.map((col) => (
              <li key={col.name}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-200">{col.name}</span>
                  <span className="text-slate-400">
                    {col.missing_count} ({col.missing_pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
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
