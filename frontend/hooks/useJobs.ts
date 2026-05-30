"use client";

import { useEffect, useState } from "react";
import { listJobs } from "@/services/jobsService";
import type { Job } from "@/types/job";

export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listJobs().then(setJobs).finally(() => setLoading(false));
  }, []);

  return { jobs, loading };
}
