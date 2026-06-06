import re
from app.utils.sql_editor_patterns import TABLE_PATTERNS


def _normalize_identifier(identifier: str) -> str:
    identifier = identifier.strip()

    if len(identifier) >= 2 and identifier[0] == '"' and identifier[-1] == '"':
        return identifier[1:-1].replace('""', '"')

    if len(identifier) >= 2 and identifier[0] == "`" and identifier[-1] == "`":
        return identifier[1:-1].replace("``", "`")

    return identifier


def extract_table_names(query: str) -> list[str]:
    table_names = []

    for pattern in TABLE_PATTERNS:
        matches = re.finditer(pattern, query, flags=re.IGNORECASE)

        for match in matches:
            table_name = _normalize_identifier(match.group("name"))

            if table_name:
                table_names.append(table_name)

    return table_names


def replace_table_names(query: str, name_map: dict[str, str]) -> str:
    result = query

    def replace_match(match: re.Match) -> str:
        regular_name = _normalize_identifier(match.group("name"))
        safe_table_name = name_map.get(regular_name)

        if not safe_table_name:
            return match.group(0)

        return f"{match.group('prefix')}{safe_table_name}"

    for pattern in TABLE_PATTERNS:
        result = re.sub(pattern, replace_match, result, flags=re.IGNORECASE)

    return result
