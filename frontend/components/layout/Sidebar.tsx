"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { getWorkspaces, type Workspace } from "@/services/workspaceService";
import { listWorkspaceDatasets, type Dataset } from "@/services/datasetService";
import { APP_NAME, DASHBOARD_NAV } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";

type SidebarDataset = Pick<Dataset, "id" | "workspace_id" | "name" | "status">;

type WorkspaceNode = Workspace & {
  datasets: SidebarDataset[];
};

function sqlEditorHref(workspaceId: number, dataset?: SidebarDataset) {
  const params = new URLSearchParams({
    workspaceId: String(workspaceId),
  });

  if (dataset) {
    params.set("datasetId", dataset.id);
    params.set("dataset", dataset.name);
  }

  return `/sql-editor?${params.toString()}`;
} 

export function Sidebar() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isSqlEditor = pathname.startsWith("/sql-editor");
  const workspaceParam = searchParams.get("workspaceId");
  const parsedWorkspaceId = workspaceParam ? Number(workspaceParam) : null;
  const selectedWorkspaceId = 
    parsedWorkspaceId && Number.isInteger(parsedWorkspaceId) 
    ? parsedWorkspaceId : null;

  const selectedDatasetId = searchParams.get("datasetId");
  const selectedDatasetName = searchParams.get("dataset");

  const [workspaceTree, setWorkspaceTree] = useState<WorkspaceNode[]>([]);
  const [treeStatus, setTreeStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [mobileOpen, setMobileOpen] = useState(false);

  const effectiveWorkspaceId = selectedWorkspaceId ?? workspaceTree[0]?.id ?? null;

  let lastSection: string | undefined;

  // Close the mobile drawer whenever navigation occurs.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!isSqlEditor) {
      setTreeStatus("idle");
      return;
    }

    let cancelled = false;

    async function loadTree() {
      try {
        setTreeStatus("loading");

        const workspaces = await getWorkspaces();
        const datasetsByWorkspace = await Promise.all(
          workspaces.map((ws) => listWorkspaceDatasets(ws.id))
        );

        if (cancelled) return;

        setWorkspaceTree(
          workspaces.map((ws, index) => ({
            ...ws,
            datasets: datasetsByWorkspace[index] ?? [],
          }))
        );
        setTreeStatus("ready");
      } catch {
        if (!cancelled) {
          setWorkspaceTree([]);
          setTreeStatus("error");
        }
      }
    }

    loadTree();

    return () => {
      cancelled = true;
    }
  }, [isSqlEditor])


  return (
    <>
      {/* Mobile menu trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-40 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-app-raised/80 text-slate-200 backdrop-blur-md focus-ring md:hidden"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          aria-hidden
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[var(--sidebar-width)] flex-col border-r border-white/[0.07] bg-sidebar/95 text-sidebar-text backdrop-blur-2xl transition-transform duration-300 md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-white/[0.07] px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-gradient text-sm font-bold text-white shadow-glow-sm">
            D
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-sidebar-active">
            {APP_NAME}
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-slate-100 md:hidden"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {DASHBOARD_NAV.map((item) => {
            const showSection = item.section && item.section !== lastSection;
            if (item.section) lastSection = item.section;
            const active =
              pathname === item.href ||
              (item.href !== "/workspaces" && pathname.startsWith(item.href));

            return (
              <div key={item.href}>
                {showSection && (
                  <p className="mb-2 mt-5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 first:mt-0">
                    {item.section}
                  </p>
                )}
                <Link
                  href={item.href}
                  className={cn(
                    "group relative mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-150 focus-ring",
                    active
                      ? "bg-white/[0.06] font-medium text-sidebar-active"
                      : "text-sidebar-text hover:bg-white/[0.04] hover:text-sidebar-active"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-accent-gradient" />
                  )}
                  <NavIcon
                    name={item.icon}
                    className={cn(
                      "h-[18px] w-[18px] transition-colors",
                      active
                        ? "text-brand-hover"
                        : "text-slate-500 group-hover:text-slate-300"
                    )}
                  />
                  {item.label}
                </Link>

                {item.href === "/sql-editor" && active && (
                  <div className="mb-3 mt-1 space-y-1 pl-5 pr-1">
                    {treeStatus === "loading" && (
                      <p className="px-2 py-1 text-xs text-slate-500">Loading...</p>
                    )}

                    {treeStatus === "ready" && workspaceTree.length === 0 && (
                      <p className="px-2 py-1 text-xs text-slate-500">No workspaces</p>
                    )}

                    {treeStatus === "ready" && workspaceTree.map((ws) => {
                      const workspaceActive = effectiveWorkspaceId === ws.id && !selectedDatasetId && !selectedDatasetName;

                      return (
                        <div key={ws.id} className="space-y-0.5">
                          <Link 
                            href={sqlEditorHref(ws.id)}
                            className={cn(
                              "flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors",
                              workspaceActive
                                ? "bg-white/[0.06] text-sidebar-active"
                                : "text-slate-400 hover:bg-white/[0.04] hover:text-sidebar-active"
                            )}
                            title={ws.name}
                          >
                            <span className="shrink-0 text-slate-600">▸</span>
                            <span className="truncate">{ws.name}</span>
                          </Link>

                          <div className="ml-3 space-y-0.5 border-l border-white/[0.08] pl-2">
                            {ws.datasets.map((ds) => {
                              const datasetActive = effectiveWorkspaceId === ws.id &&
                              (selectedDatasetId === ds.id ||
                                (!selectedDatasetId && selectedDatasetName === ds.name));
                              return (
                                <Link
                                  key={ds.id}
                                  href={sqlEditorHref(ws.id, ds)}
                                  className={cn(
                                    "flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors",
                                    datasetActive
                                      ? "bg-white/[0.06] text-sidebar-active"
                                      : "text-slate-500 hover:bg-white/[0.04] hover:text-sidebar-active"
                                  )}
                                  title={ds.name}
                                >
                                  <span className="shrink-0 text-slate-600">·</span>
                                  <span className="truncate">{ds.name}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2 w-2 items-center justify-center">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            </span>
            <span className="text-xs text-slate-400">Workspace · Dev</span>
          </div>
        </div>
      </aside>
    </>
  );
}
