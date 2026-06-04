from fastapi import HTTPException
import duckdb
import os


def escape_sql_identifier(identifier: str):
    return identifier.replace("'", "''")

def execute_query(query: str, datasets: list):
    query = query.strip()

    if not query:
        raise HTTPException(
            status_code=400,
            detail="Query cannot be empty"
        )
    
    if not query.lower().startswith("select"):
        raise HTTPException(
            status_code=400,
            detail="Only SELECT queries are allowed now"
        )
    
    try:
        conn = duckdb.connect(database=':memory:')

        tables = []

        for dataset in datasets:
            table_name = dataset.table_name
            file_path = "../data_lake/" + dataset.file_path

            if not file_path:
                continue

            escaped_path = escape_sql_identifier(file_path)
            file_ext = os.path.splitext(file_path)[1].lower()

            if file_ext == ".csv":
                conn.execute(f"""
                    CREATE VIEW {table_name} AS 
                    SELECT * FROM read_csv_auto('{escaped_path}')
                """
            )
                
            elif file_ext == ".json":
                conn.execute(f"""
                    CREATE VIEW {table_name} AS 
                    SELECT * FROM read_json_auto('{escaped_path}')
                """
            )
                
            else:
                continue

            tables.append(table_name)

        result = conn.execute(query)
        rows = result.fetchall()
        columns = [desc[0] for desc in result.description]

        return {
            "columns": columns,
            "rows": rows,
            "row_count": len(rows),
            "tables": tables
        }
    
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Error executing query: {str(e)}"
        )
    
    finally:
        try:
            conn.close()
        except:
            pass