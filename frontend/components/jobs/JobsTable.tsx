import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { formatDate } from "@/lib/utils";
import type { Job } from "@/types/job";
import { JobStatusBadge } from "./JobStatusBadge";

export function JobsTable({ jobs }: { jobs: Job[] }) {
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Job</TableHeaderCell>
          <TableHeaderCell>Type</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Dataset</TableHeaderCell>
          <TableHeaderCell>Created</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {jobs.map((job) => (
          <TableRow key={job.id}>
            <TableCell className="font-medium text-slate-900">{job.name}</TableCell>
            <TableCell>{job.type}</TableCell>
            <TableCell>
              <JobStatusBadge status={job.status} />
            </TableCell>
            <TableCell>
              <Link href={`/datasets/${job.dataset_id}`} className="text-brand hover:underline">
                {job.dataset_id}
              </Link>
            </TableCell>
            <TableCell>{formatDate(job.created_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
