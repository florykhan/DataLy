import { API_BASE_URL } from "@/lib/constants";
import { apiFetch } from "./apiFetch";

export type Workspace = 
{
    id: number;
    name: string;
    status?: string;
    created_at?: string;
    updated_at?: string;
};

export async function getWorkspaces(): Promise<Workspace[]> {
    const response = await apiFetch(`workspaces/`, {
        method: "GET"
    });
    
    if (!response.ok)
    {
        throw new Error("Failed to fetch workspaces");
    }

    return response.json();
}

export async function getWorkspace(workspaceId: number): Promise<Workspace> {
    const response = await apiFetch(`workspaces/${workspaceId}/`, {
        method: "GET"
    });

    if (!response.ok)
    {
        throw new Error("Failed to fetch workspace");
    }

    return response.json();
}

export async function createWorkspace(name: string): Promise<Workspace> {
    const response = await apiFetch(`workspaces/`, {
        method: "POST",
        body: JSON.stringify({ name }),
    });

    if (!response.ok) {
        throw new Error("Failed to create workspace");
    }

    return response.json();
}

export async function renameWorkspace(
    workspaceId: number,
    name: string
): Promise<Workspace> {
    const response = await apiFetch(`workspaces/${workspaceId}/`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
    });

    if (!response.ok) {
        throw new Error("Failed to rename workspace");
    }

    return response.json();
}

export async function deleteWorkspace(workspaceId: number): Promise<void> {
    const response = await apiFetch(`workspaces/${workspaceId}/`, {
        method: "DELETE",
    });

    if (!response.ok) {
        throw new Error("Failed to delete workspace");
    }
}