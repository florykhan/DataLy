"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME, DASHBOARD_NAV } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";

export function Sidebar() {
  const pathname = usePathname();
  let lastSection: string | undefined;

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar-width)] flex-col bg-sidebar text-sidebar-text">
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
        <span className="flex h-8 w-8 items-center justify-center rounded bg-brand text-sm font-bold text-white">
          D
        </span>
        <span className="font-semibold text-sidebar-active">{APP_NAME}</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4">
        {DASHBOARD_NAV.map((item) => {
          const showSection = item.section && item.section !== lastSection;
          if (item.section) lastSection = item.section;
          const active =
            pathname === item.href ||
            (item.href !== "/workspaces" && pathname.startsWith(item.href));

          return (
            <div key={item.href}>
              {showSection && (
                <p className="mb-2 mt-4 px-3 text-[10px] font-semibold uppercase tracking-wider text-sidebar-text/60 first:mt-0">
                  {item.section}
                </p>
              )}
              <Link
                href={item.href}
                className={cn(
                  "mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-hover text-sidebar-active"
                    : "text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-active"
                )}
              >
                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4 text-xs text-sidebar-text/70">
        Workspace · Dev
      </div>
    </aside>
  );
}
