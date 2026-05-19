interface Props {
  stats: Record<string, unknown>;
}

export function SummaryStats({ stats }: Props) {
  return (
    <section>
      <h2>Summary statistics</h2>
      {Object.keys(stats).length === 0 ? (
        <p>No summary stats yet.</p>
      ) : (
        <pre>{JSON.stringify(stats, null, 2)}</pre>
      )}
    </section>
  );
}
