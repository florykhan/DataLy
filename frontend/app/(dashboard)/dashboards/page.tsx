import Link from "next/link";
import { Topbar } from "@/components/layout/Topbar";
import { Button } from "@/components/ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { listDashboards } from "@/services/dashboardService";
import { formatDate } from "@/lib/utils";

export default async function DashboardsPage() {
  const dashboards = await listDashboards();

  return (
    <>
      <Topbar
        title="Dashboards"
        subtitle="Visual analytics boards"
        actions={
          <Link href="/dashboards/new">
            <Button size="sm">New dashboard</Button>
          </Link>
        }
      />
      <div className="p-4 sm:p-6 animate-fade-in">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Dataset</TableHeaderCell>
              <TableHeaderCell>Updated</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {dashboards.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <Link href={`/dashboards/${d.id}`} className="font-medium text-slate-100 transition-colors hover:text-brand-hover">
                    {d.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Link href={`/datasets/${d.dataset_id}`} className="text-slate-400 transition-colors hover:text-slate-200">
                    {d.dataset_id}
                  </Link>
                </TableCell>
                <TableCell>{formatDate(d.updated_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
