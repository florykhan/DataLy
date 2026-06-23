import { Topbar } from "@/components/layout/Topbar";
import { UploadForm } from "@/components/datasets/UploadForm";

export default function UploadDatasetPage() {
  return (
    <>
      <Topbar title="Upload dataset" subtitle="CSV files are profiled on the server" />
      <div className="p-4 sm:p-6 animate-fade-in">
        <UploadForm />
      </div>
    </>
  );
}
