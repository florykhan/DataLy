import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileUpload } from "../features/upload/FileUpload";
import { datasetApi } from "../services/api";
import type { DatasetSummary } from "../types/dataset";

export function HomePage() {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [listError, setListError] = useState<string | null>(null);

  useEffect(() => {
    datasetApi
      .list()
      .then(setDatasets)
      .catch((e: Error) => setListError(e.message));
  }, []);

  return (
    <section>
      <h1>Upload a dataset</h1>
      <p>Upload a CSV file to profile and explore it in the dashboard.</p>
      <FileUpload />

      <section className="panel" style={{ marginTop: "2rem" }}>
        <h2>Recent datasets</h2>
        {listError && <p className="error-text">{listError}</p>}
        {datasets.length === 0 && !listError ? (
          <p className="muted">No datasets yet. Upload a CSV to get started.</p>
        ) : (
          <ul className="dataset-list">
            {datasets.map((d) => (
              <li key={d.id}>
                <Link to={`/datasets/${d.id}`}>
                  <strong>{d.name}</strong>
                </Link>
                <span className={`status-badge status-${d.status}`}>{d.status}</span>
                {d.row_count != null && (
                  <span className="muted">
                    {d.row_count.toLocaleString()} rows
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
