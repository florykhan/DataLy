import re

IDENT = r'(?:"[^"]+"|`[^`]+`|[^\s,;()]+)'

TABLE_PATTERNS = [
    # SELECT-style
    rf'(?P<prefix>\bFROM\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bJOIN\s+)(?P<name>{IDENT})',

    # meta / read-only
    rf'(?P<prefix>\bDESCRIBE\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bDESC\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bSHOW\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bSUMMARIZE\s+)(?P<name>{IDENT})',

    # DuckDB extras
    rf'(?P<prefix>\bPIVOT\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bUNPIVOT\s+)(?P<name>{IDENT})',

    # write / DDL
    rf'(?P<prefix>\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TEMP(?:ORARY)?\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?)(?P<name>{IDENT})',
    rf'(?P<prefix>\bUPDATE\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bINSERT\s+INTO\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bDELETE\s+FROM\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bTRUNCATE\s+(?:TABLE\s+)?)(?P<name>{IDENT})',
    rf'(?P<prefix>\bCOPY\s+)(?P<name>{IDENT})(?=\s+(?:FROM|TO)\b)',
    rf'(?P<prefix>\bALTER\s+(?:TABLE|VIEW)\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bDROP\s+(?:TABLE|VIEW)\s+(?:IF\s+EXISTS\s+)?)(?P<name>{IDENT})',
    rf'(?P<prefix>\bMERGE\s+INTO\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bUSING\s+)(?P<name>{IDENT})',
    rf'(?P<prefix>\bANALYZE\s+)(?P<name>{IDENT})',
]
