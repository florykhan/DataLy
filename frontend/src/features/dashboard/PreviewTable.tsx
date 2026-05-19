interface Props {
  rows: Record<string, unknown>[];
}

export function PreviewTable({ rows }: Props) {
  if (!rows.length) {
    return (
      <section>
        <h2>Preview</h2>
        <p>No preview rows yet.</p>
      </section>
    );
  }

  const columns = Object.keys(rows[0]);

  return (
    <section>
      <h2>Preview</h2>
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((col) => (
                <td key={col}>{String(row[col] ?? "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
