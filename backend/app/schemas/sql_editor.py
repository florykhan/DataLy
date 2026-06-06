from pydantic import BaseModel
from pydantic import Field

class SQLExecRequest(BaseModel):
    query: str
    workspace_id: int

class SQLExecResponse(BaseModel):
    columns: list[str]
    rows: list[list]
    row_count: int
    tables: list[str]
    mutated: bool = False
    reprocessed_dataset_ids: list[str] = Field(default_factory=list)
