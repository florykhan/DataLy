/**
 * Jobs API — GET /api/jobs
 */

import type { Job, JobStatus, JobType } from "@/types/job";
import { apiFetch } from "./apiFetch";

interface BackendJobSummary {
  id: string;
  dataset_id: string;
  job_type: string;
  status: string;
  created_at: string;
  finished_at: string | null;
}

function mapJobType(jobType: string): JobType {
  if (jobType === "profile") return "profile";
  if (jobType === "ai_summary" || jobType === "ai_analysis") return "ai_analysis";
  return "export";
}

function mapJobStatus(status: string): JobStatus {
  if (status === "queued" || status === "running" || status === "succeeded" || status === "failed") {
    return status;
  }
  return "queued";
}

function mapJob(j: BackendJobSummary): Job {
  return {
    id: j.id,
    name: `${j.job_type} · ${j.dataset_id.slice(0, 8)}`,
    type: mapJobType(j.job_type),
    status: mapJobStatus(j.status),
    dataset_id: j.dataset_id,
    created_at: j.created_at,
    finished_at: j.finished_at,
  };
}

export async function listJobs(): Promise<Job[]> {
  const res = await apiFetch("jobs");
  if (!res.ok) throw new Error("Failed to fetch jobs");
  const data: BackendJobSummary[] = await res.json();
  return data.map(mapJob);
}

export async function getJob(id: string): Promise<Job | null> {
  const res = await apiFetch(`jobs/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch job");
  const data: BackendJobSummary = await res.json();
  return mapJob(data);
}
