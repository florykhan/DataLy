import { API_BASE_URL } from "@/lib/constants";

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
    const response = await fetch(`${API_BASE_URL}workspaces/`, {
        method: "GET",
        headers: getAuthHeaders(),
    });
    
    if (!response.ok)
    {
        throw new Error("Failed to fetch workspaces");
    }

    return response.json();
}

export async function createWorkspace(name: string): Promise<Workspace> {
    const response = await fetch(`${API_BASE_URL}workspaces/`, {
        method: "POST",
        headers: getAuthHeaders(),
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
    const response = await fetch(`${API_BASE_URL}workspaces/${workspaceId}/`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ name }),
    });

    if (!response.ok) {
        throw new Error("Failed to rename workspace");
    }

    return response.json();
}

export async function deleteWorkspace(workspaceId: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}workspaces/${workspaceId}/`, {
        method: "DELETE",
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error("Failed to delete workspace");
    }
}