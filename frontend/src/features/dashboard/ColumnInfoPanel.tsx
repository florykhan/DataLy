import type { ColumnInfo } from "../../types/dataset";

interface Props {
  columns: ColumnInfo[];
}

export function ColumnInfoPanel({ columns }: Props) {
  return (
    <section>
      <h2>Columns</h2>
      {columns.length === 0 ? (
        <p>No column metadata yet.</p>
      ) : (
        <ul>
          {columns.map((col) => (
            <li key={col.name}>
              {col.name} — {col.dtype} (missing: {col.missing_pct}%)
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
