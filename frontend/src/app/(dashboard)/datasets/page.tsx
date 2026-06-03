import Link from "next/link";
import { Topbar, TopbarUploadAction } from "@/components/layout/Topbar";
import { Badge } from "@/components/ui/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { listDatasets } from "@/services/datasetService";
import { formatDate, formatNumber } from "@/lib/utils";

export default async function DatasetsPage() {
  const datasets = await listDatasets();

  return (
    <>
      <Topbar title="Datasets" subtitle="Managed tables and uploaded files" actions={<TopbarUploadAction />} />
      <div className="p-6">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Rows</TableHeaderCell>
              <TableHeaderCell>Columns</TableHeaderCell>
              <TableHeaderCell>Updated</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {datasets.map((ds) => (
              <TableRow key={ds.id}>
                <TableCell>
                  <Link href={`/datasets/${ds.id}`} className="font-medium text-brand hover:underline">
                    {ds.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant={ds.status === "ready" ? "success" : ds.status === "failed" ? "error" : "warning"}>
                    {ds.status}
                  </Badge>
                </TableCell>
                <TableCell>{ds.row_count != null ? formatNumber(ds.row_count) : "—"}</TableCell>
                <TableCell>{ds.column_count ?? "—"}</TableCell>
                <TableCell>{formatDate(ds.updated_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
