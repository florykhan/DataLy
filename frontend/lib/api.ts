/**
 * Base HTTP client for FastAPI.
 * Replace mock services with these helpers when backend is connected.
 */

import { API_BASE_URL } from "./constants";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// export async function apiFetch<T>(
//   path: string,
//   options?: RequestInit
// ): Promise<T> {
//   const url = `${API_BASE_URL}${path}`;
//   const res = await fetch(url, {
//     ...options,
//     headers: {
//       "Content-Type": "application/json",
//       ...options?.headers,
//       // Authorization: `Bearer ${token}` - wire from auth.ts when JWT is ready
//     },
//   });

//   if (!res.ok) {
//     throw new ApiError(`API ${res.status}: ${res.statusText}`, res.status);
//   }

//   return res.json() as Promise<T>;
// }

/** FastAPI: POST /api/v1/uploads - multipart CSV upload */
export async function uploadCsv(_file: File): Promise<{ dataset_id: string }> {
  // const form = new FormData();
  // form.append("file", file);
  // return apiFetch("/uploads", { method: "POST", body: form, headers: {} });
  throw new Error("Not connected to FastAPI yet");
}
