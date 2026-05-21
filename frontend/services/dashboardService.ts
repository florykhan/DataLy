/**
 * Dashboard API — mock until FastAPI dashboards endpoints exist.
 */

import { MOCK_DASHBOARD, MOCK_DASHBOARDS } from "@/lib/mock-data";
import type { Dashboard, DashboardSummary } from "@/types/dashboard";

export async function listDashboards(): Promise<DashboardSummary[]> {
  return MOCK_DASHBOARDS;
}

export async function getDashboard(id: string): Promise<Dashboard | null> {
  if (id !== MOCK_DASHBOARD.id) {
    return { ...MOCK_DASHBOARD, id, name: `Dashboard ${id}` };
  }
  return MOCK_DASHBOARD;
}

export async function createDashboard(_name: string, _datasetId: string): Promise<Dashboard> {
  // FastAPI: POST /api/v1/dashboards
  return { ...MOCK_DASHBOARD, id: "dash-new", name: "New Dashboard" };
}
