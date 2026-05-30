import { Badge } from "@/components/ui/Badge";
import type { JobStatus } from "@/types/job";

const variantMap: Record<
  JobStatus,
  "default" | "success" | "warning" | "error" | "info"
> = {
  queued: "default",
  running: "info",
  succeeded: "success",
  failed: "error",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <Badge variant={variantMap[status]}>{status}</Badge>;
}
