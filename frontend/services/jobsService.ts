/**
 * Jobs API — mock until FastAPI job status endpoints exist.
 */

import { MOCK_JOBS } from "@/lib/mock-data";
import type { Job } from "@/types/job";

export async function listJobs(): Promise<Job[]> {
  // FastAPI: GET /api/v1/jobs
  return MOCK_JOBS;
}

export async function getJob(id: string): Promise<Job | null> {
  return MOCK_JOBS.find((j) => j.id === id) ?? null;
}
