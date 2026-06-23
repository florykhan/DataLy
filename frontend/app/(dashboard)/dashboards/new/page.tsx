import Link from "next/link";
import { Topbar } from "@/components/layout/Topbar";
import { NewDashboardForm } from "@/components/dashboards/NewDashboardForm";
import { MOCK_DATASETS } from "@/lib/mock-data";

export default function NewDashboardPage() {
  return (
    <>
      <Topbar title="New dashboard" subtitle="Create a visualization board" />
      <div className="p-4 sm:p-6 animate-fade-in">
        <NewDashboardForm datasets={MOCK_DATASETS} />
        <p className="mt-4 text-sm text-slate-400">
          <Link href="/dashboards" className="font-medium text-brand-hover hover:text-white">
            Cancel
          </Link>
        </p>
      </div>
    </>
  );
}
