import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

/** Dashboard shell - Databricks-style sidebar + content area */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface">
      <Sidebar />
      <div className="pl-[var(--sidebar-width)]">
        {children}
      </div>
    </div>
  );
}
