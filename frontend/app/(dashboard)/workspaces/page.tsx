import Link from "next/link";
import { Topbar } from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MOCK_DATASETS, MOCK_JOBS } from "@/lib/mock-data";
import { formatDate } from "@/lib/utils";
import { WorkspaceBoard } from "@/components/workspaces/WorkspaceBoard";

export default function WorkspacePage() {
  const recentDatasets = MOCK_DATASETS.slice(0, 3);
  const activeJobs = MOCK_JOBS.filter((j) => j.status === "running" || j.status === "queued");

  return (
    <>
      <Topbar title="Workspace" subtitle="Your analytics home" />

      <main className="p-4 sm:p-6">
        <WorkspaceBoard />
      </main>
    </>
  );
}
