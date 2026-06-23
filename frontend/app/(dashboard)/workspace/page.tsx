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
  )
  //   <>
  //     <Topbar title="Workspace" subtitle="Your analytics home" />
  //     <div className="space-y-6 p-6">
  //       <div className="grid gap-4 md:grid-cols-3">
  //         <Card>
  //           <CardContent className="py-5">
  //             <p className="text-xs font-medium uppercase text-slate-500">Datasets</p>
  //             <p className="mt-1 text-3xl font-semibold">{MOCK_DATASETS.length}</p>
  //           </CardContent>
  //         </Card>
  //         <Card>
  //           <CardContent className="py-5">
  //             <p className="text-xs font-medium uppercase text-slate-500">Active jobs</p>
  //             <p className="mt-1 text-3xl font-semibold">{activeJobs.length}</p>
  //           </CardContent>
  //         </Card>
  //         <Card>
  //           <CardContent className="py-5">
  //             <p className="text-xs font-medium uppercase text-slate-500">Ready for analysis</p>
  //             <p className="mt-1 text-3xl font-semibold">
  //               {MOCK_DATASETS.filter((d) => d.status === "ready").length}
  //             </p>
  //           </CardContent>
  //         </Card>
  //       </div>

  //       <Card>
  //         <CardHeader className="flex flex-row items-center justify-between">
  //           <CardTitle>Recent datasets</CardTitle>
  //           <Link href="/datasets" className="text-sm text-brand hover:underline">
  //             View all
  //           </Link>
  //         </CardHeader>
  //         <CardContent>
  //           <ul className="divide-y divide-surface-border">
  //             {recentDatasets.map((ds) => (
  //               <li key={ds.id} className="flex items-center justify-between py-3 first:pt-0">
  //                 <Link href={`/datasets/${ds.id}`} className="font-medium text-slate-900 hover:text-brand">
  //                   {ds.name}
  //                 </Link>
  //                 <div className="flex items-center gap-3">
  //                   <Badge variant={ds.status === "ready" ? "success" : "warning"}>
  //                     {ds.status}
  //                   </Badge>
  //                   <span className="text-xs text-slate-500">{formatDate(ds.updated_at)}</span>
  //                 </div>
  //               </li>
  //             ))}
  //           </ul>
  //         </CardContent>
  //       </Card>
  //     </div>
  //   </>
  // );
}
