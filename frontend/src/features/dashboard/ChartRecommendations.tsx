import type { ChartRecommendation } from "../../types/dataset";

interface Props {
  charts: ChartRecommendation[];
}

export function ChartRecommendations({ charts }: Props) {
  return (
    <section>
      <h2>Recommended charts</h2>
      {charts.length === 0 ? (
        <p>No chart recommendations yet.</p>
      ) : (
        <ul>
          {charts.map((c, i) => (
            <li key={i}>
              {c.chart_type}: {c.reason || "—"}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
