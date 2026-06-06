import { apiFetch } from "./apiFetch";

export type SqlCell = string | number | boolean | null;

export interface SqlExecuteResponse {
    columns: string[];
    rows: SqlCell[][];
    row_count: number;
    tables: string[];
    mutated: boolean;
    reprocessed_dataset_ids: string[];
}

async function parseError(res: Response): Promise<string> {
    try {
        const data = await res.json();
        if (typeof data?.detail === "string") return data.detail;
    } catch {}

    return "Failed to execute SQL query";
}

export async function executeSqlQuery(
    query: string,
    workspaceId: number
): Promise<SqlExecuteResponse> {
    const res = await apiFetch("sql-editor/execute", {
        method: "POST",
        body: JSON.stringify({
            query,
            workspace_id: workspaceId 
        }),
    });

    if (!res.ok) {
        throw new Error(await parseError(res));
    }

    return res.json();
}