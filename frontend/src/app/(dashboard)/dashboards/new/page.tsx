import Link from "next/link";
import { Topbar } from "@/components/layout/Topbar";
import { NewDashboardForm } from "@/components/dashboards/NewDashboardForm";
import { MOCK_DATASETS } from "@/lib/mock-data";

export default function NewDashboardPage() {
  return (
    <>
      <Topbar title="New dashboard" subtitle="Create a visualization board" />
      <div className="p-6">
        <NewDashboardForm datasets={MOCK_DATASETS} />
        <p className="mt-4 text-sm text-slate-500">
          <Link href="/dashboards" className="text-brand hover:underline">
            Cancel
          </Link>
        </p>
      </div>
    </>
  );
}
