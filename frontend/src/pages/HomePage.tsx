import { FileUpload } from "../features/upload/FileUpload";

export function HomePage() {
  return (
    <section>
      <h1>Upload a dataset</h1>
      <p>Upload a CSV file to profile and explore it in the dashboard.</p>
      <FileUpload />
    </section>
  );
}
