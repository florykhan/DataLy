import type { LucideIcon } from "./nav-icons";

export const APP_NAME = "DataLy";

/** Sidebar navigation - dashboard route group */
export const DASHBOARD_NAV: {
  label: string;
  href: string;
  icon: LucideIcon;
  section?: string;
}[] = [
  { label: "Workspace", href: "/workspaces", icon: "layout-grid", section: "Home" },
  { label: "Datasets", href: "/datasets", icon: "database" },
  // { label: "Upload", href: "/datasets/upload", icon: "upload" },
  { label: "Dashboards", href: "/dashboards", icon: "bar-chart-3", section: "Analytics" },
  { label: "SQL Editor", href: "/sql-editor", icon: "terminal" },
  { label: "AI Chat", href: "/ai-chat", icon: "sparkles" },
  { label: "Jobs", href: "/jobs", icon: "list-todo", section: "Operations" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
