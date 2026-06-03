"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { JobsTable } from "@/components/jobs/JobsTable";
import { listJobs } from "@/services/jobsService";
import type { Job } from "@/types/job";

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listJobs()
      .then(setJobs)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load jobs"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Topbar title="Jobs" subtitle="Profiling and analysis runs" />
      <div className="p-6">
        {loading && <p className="text-slate-500">Loading jobs...</p>}
        {error && <p className="text-red-500">{error}</p>}
        {!loading && !error && <JobsTable jobs={jobs} />}
      </div>
    </>
  );
}
