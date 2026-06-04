from pydantic import BaseModel

class SQLExecRequest(BaseModel):
    query: str
    workspace_id: int

class SQLExecResponse(BaseModel):
    columns: list[str]
    rows: list[list]
    row_count: int
    tables: list[str]