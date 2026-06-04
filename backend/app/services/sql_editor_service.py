import re
from app.utils.sql_editor_patterns import TABLE_PATTERNS

def extract_table_names(query: str) -> list[str]:
    pattern = r'\b(?:FROM|JOIN)\s+("([^"]+)"|`([^`]+)`|([^\s,;()]+))'

    matches = re.finditer(pattern, query, flags=re.IGNORECASE)

    table_names = []

    for match in matches:
        table_name = match.group(2) or match.group(3) or match.group(4)

        if table_name:
            table_names.append(table_name)

    return table_names

def replace_table_names(query: str, name_map: dict[str, str]) -> str:
    result = query

    for regular_name, safe_table_name in sorted(
        name_map.items(),
        key=lambda x: len(x[0]),
        reverse=True
    ):
        result = result.replace(f'"{regular_name}"', safe_table_name)
        result = result.replace(f'`{regular_name}`', safe_table_name)

        pattern = r'(?<![a-zA-Z0-9_])' + re.escape(regular_name) + r'(?![a-zA-Z0-9_])'
        result = re.sub(pattern, safe_table_name, result)

    return result