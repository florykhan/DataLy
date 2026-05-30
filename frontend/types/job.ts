export type JobStatus = "queued" | "running" | "succeeded" | "failed";
export type JobType = "profile" | "ai_analysis" | "export";

export interface Job {
  id: string;
  name: string;
  type: JobType;
  status: JobStatus;
  dataset_id: string;
  created_at: string;
  finished_at: string | null;
}
