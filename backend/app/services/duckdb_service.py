from fastapi import HTTPException, status
from pathlib import Path
import duckdb
import os
import hashlib
import tempfile
import json

from app.services.storage_service import get_data_lake

def quote_identifier(identifier: str):
    return '"' + identifier.replace('"', '""') + '"'

def escape_literal(val: str | Path):
    return str(val).replace("'", "''")

def raw_path(dataset):
    return get_data_lake().raw_absolute(dataset.file_path)

def load_dataset(conn, dataset):
    path = raw_path(dataset)
    if not path.exists():
        return False
    
    table = quote_identifier(dataset.table_name)
    file_path = escape_literal(path)
    ext = path.suffix.lower()

    if ext == ".csv":
        conn.execute(
            f"CREATE TABLE {table} AS SELECT * FROM read_csv_auto('{file_path}')"
        )
    elif ext == ".json":
        conn.execute(
            f"CREATE TABLE {table} AS SELECT * FROM read_json_auto('{file_path}')"
        )
    else:
        return False
    
    return True

def table_exists(conn, table_name: str):
    return bool(
        conn.execute(
            """
            SELECT COUNT(*)
            FROM information_schema.tables
            WHERE table_schema = 'main' AND table_name = ?
            """,
            [table_name],
        ).fetchone()[0]
    )

def snapshot(conn, table_name: str):
    if not table_exists(conn, table_name):
        return None
    
    table = quote_identifier(table_name)
    schema = conn.execute(f"DESCRIBE {table}").fetchall()
    df = conn.execute(f"SELECT * FROM {table}").fetchdf()

    payload = json.dumps(
        {
            "schema": schema,
            "data": df.to_json(orient="split", date_format="iso", default_handler=str)
        },
        default=str,
        sort_keys=True
    )

    return hashlib.sha256(payload.encode("utf-8")).hexdigest()

def export_dataset(conn, dataset):
    path = raw_path(dataset)
    path.parent.mkdir(parents=True, exist_ok=True)

    fd, tmp_name = tempfile.mkstemp(
        prefix=f".{path.stem}-",
        suffix=path.suffix,
        dir=path.parent
    )

    os.close(fd)
    os.unlink(tmp_name)

    table = quote_identifier(dataset.table_name)
    tmp_path = Path(tmp_name)
    escaped_tmp = escape_literal(tmp_path)

    try:
        if path.suffix.lower() == ".csv":
            conn.execute(
                f"COPY {table} TO '{escaped_tmp}' (FORMAT CSV, HEADER TRUE)"
            )
        elif path.suffix.lower() == ".json":
            conn.execute(
                f"COPY {table} TO '{escaped_tmp}' (FORMAT JSON)"
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported dataset file type: {path.suffix}"
            )
        
        os.replace(tmp_path, path)

    finally:
        if tmp_path.exists():
            tmp_path.unlink()

def execute_query(query: str, datasets: list):
    query = query.strip()

    if not query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query cannot be empty"
        )
    
    conn = None
    
    try:
        conn = duckdb.connect(database=':memory:')

        load_datasets = []

        for dataset in datasets:
            if load_dataset(conn, dataset):
                load_datasets.append(dataset)

        before = {
            dataset.id: snapshot(conn, dataset.table_name)
            for dataset in load_datasets
        }

        res = conn.execute(query)

        rows = []
        columns = []

        if res.description:
            rows = res.fetchall()
            columns = [desc[0] for desc in res.description]

        reprocessed_dataset_ids = []

        for dataset in load_datasets:
            after = snapshot(conn, dataset.table_name)

            if before[dataset.id] == after:
                continue

            if after is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Dataset table '{dataset.name}' was dropped or renamed. "
                        "Use the Dataset API for dataset delete/rename operations."
                    )
                )
                
            export_dataset(conn, dataset)
            reprocessed_dataset_ids.append(dataset.id)

        return {
            "columns": columns,
            "rows": rows,
            "row_count": len(rows),
            "tables": [dataset.table_name for dataset in load_datasets],
            "mutated": len(reprocessed_dataset_ids) > 0,
            "reprocessed_dataset_ids": reprocessed_dataset_ids
        }
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Error executing query: {str(e)}"
        )
    finally:
        if conn is not None:
            conn.close()
