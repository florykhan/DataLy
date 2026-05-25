import { API_BASE_URL } from "@/lib/constants";
import { apiFetch } from "./apiFetch";

export type Workspace = 
{
    id: number;
    name: string;
    created_at?: string;
    updated_at?: string;
};

function getToken()
{
    if (typeof window === "undefined") return null;

    return localStorage.getItem("access_token");
}

function getAuthHeaders(): HeadersInit
{
    const token = getToken();

    return {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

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
        method: "PUT",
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