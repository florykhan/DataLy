import type { ChangeEvent } from "react";

/**
 * CSV upload UI — sends file to POST /api/v1/uploads (placeholder).
 */
export function FileUpload() {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // TODO: call uploadApi.uploadCsv(file) and navigate to dashboard
    console.log("Selected file (upload not wired):", file.name);
  };

  return (
    <div>
      <input type="file" accept=".csv" onChange={handleChange} />
    </div>
  );
}
