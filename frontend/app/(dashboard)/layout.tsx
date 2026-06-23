import { Sidebar } from "@/components/layout/Sidebar";

/** Dashboard shell - glassy sidebar + ambient content area */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen">
      <Sidebar />
      <div className="md:pl-[var(--sidebar-width)]">
        <div className="mx-auto min-h-screen w-full max-w-[1600px]">
          {children}
        </div>
      </div>
    </div>
  );
}
