"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { getWorkspaces, type Workspace } from "@/services/workspaceService";
import { listWorkspaceDatasets, type Dataset } from "@/services/datasetService";
import { APP_NAME, DASHBOARD_NAV } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";
import { data } from "react-router-dom";
import { tree } from "next/dist/build/templates/app-page";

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

  const effectiveWorkspaceId = selectedWorkspaceId ?? workspaceTree[0]?.id ?? null;

  let lastSection: string | undefined;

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

              {item.href === "/sql-editor" && active && (
                <div className="mb-3 mt--1 space-y-1 pl-6 pr-1">
                  {treeStatus === "loading" && (
                    <p className="px-2 py-1 text-xs text-sidebar-text/60">Loading...</p>
                  )}

                  {treeStatus === "ready" && workspaceTree.length === 0 && (
                    <p className="px-2 py-1 text-xs text-sidebar-text/60">No workspaces</p>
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
                              ? "bg-sidebar-hover text-sidebar-active"
                              : "text-sidebar-text/80 hover:bg-sidebar-hover hover:text-sidebar-active"
                          )}
                          title={ws.name}
                        >
                          <span className="shrink-0">-</span>
                          <span className="truncate">{ws.name}</span>
                        </Link>

                        <div className="ml-3 space-y-0.5 border-l border-sidebar-border/70 pl-2">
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
                                    ? "bg-sidebar-hover text-sidebar-active"
                                    : "text-sidebar-text/70 hover:bg-sidebar-hover hover:text-sidebar-active"
                                )}
                                title={ds.name}
                              >
                                <span className="shrink-0">*</span>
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

      <div className="border-t border-sidebar-border p-4 text-xs text-sidebar-text/70">
        Workspace · Dev
      </div>
    </aside>
  );
}
