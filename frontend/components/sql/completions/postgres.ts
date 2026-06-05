const words = (value: string) => value.trim().split(/\s+/);

export const PG_KEYWORDS = words(`
    ABORT ABSOLUTE ACCESS ACTION ADD AFTER AGGREGATE ALL ALTER ALWAYS ANALYSE ANALYZE
    AND ANY ARRAY AS ASC ASYMMETRIC AT ATTACH AUTHORIZATION BACKWARD BEFORE BEGIN
    BETWEEN BIGINT BINARY BIT BOOLEAN BOTH BY CACHE CALL CASCADE CASE CAST CHECK
    CHECKPOINT CLOSE CLUSTER COALESCE COLLATE COLLATION COLUMN COMMENT COMMIT
    COMMITTED CONCURRENTLY CONFLICT CONNECTION CONSTRAINT CONSTRAINTS COPY COST
    CREATE CROSS CUBE CURRENT CURRENT_CATALOG CURRENT_DATE CURRENT_ROLE CURRENT_SCHEMA
    CURRENT_TIME CURRENT_TIMESTAMP CURRENT_USER CURSOR CYCLE DATABASE DEALLOCATE
    DECIMAL DECLARE DEFAULT DEFERRABLE DEFERRED DELETE DESC DETACH DISTINCT DO DOMAIN
    DOUBLE DROP EACH ELSE ENABLE ENCODING ENCRYPTED END ENUM ESCAPE EXCEPT EXCLUDE
    EXECUTE EXISTS EXPLAIN EXTENSION EXTERNAL EXTRACT FALSE FETCH FILTER FIRST FLOAT
    FOLLOWING FOR FOREIGN FROM FULL FUNCTION GENERATED GLOBAL GRANT GREATEST GROUP
    GROUPING GROUPS HAVING HEADER HOLD IDENTITY IF ILIKE IMMEDIATE IMMUTABLE
    IMPLICIT IN INCLUDE INDEX INHERIT INITIALLY INNER INOUT INSERT INSTEAD INTEGER
    INTERSECT INTERVAL INTO IS ISNULL JOIN JSON JSONB KEY LANGUAGE LAST LATERAL
    LEADING LEAST LEFT LIKE LIMIT LISTEN LOCAL LOCALTIME LOCALTIMESTAMP LOCK LOGGED
    MATERIALIZED MERGE METHOD MINUTE MODE MONTH NATURAL NOT NOTHING NOTIFY NOTNULL
    NOWAIT NULL NULLIF NULLS NUMERIC OFFSET ON ONLY OPERATOR OPTION OR ORDER OUT
    OUTER OVER OVERLAPS OVERRIDING OWNER PARTITION PASSING PLACING POLICY POSITION
    PRECEDING PRECISION PREPARE PRIMARY PRIVILEGES PROCEDURE PUBLICATION RANGE READ
    REAL RECURSIVE REFERENCES REFRESH REINDEX RELEASE RENAME REPEATABLE REPLACE
    REPLICA RESET RESTART RESTRICT RETURN RETURNING RETURNS REVOKE RIGHT ROLE
    ROLLBACK ROLLUP ROW ROWS SAVEPOINT SCHEMA SCROLL SEARCH SECOND SECURITY SELECT
    SEQUENCE SERIALIZABLE SESSION SESSION_USER SET SETOF SHARE SHOW SIMILAR SKIP
    SMALLINT SOME SQL STABLE START STATEMENT STATISTICS STDIN STDOUT STRICT
    SUBSCRIPTION SUBSTRING SYMMETRIC TABLE TABLESAMPLE TABLESPACE TEMP TEMPORARY
    TEXT THEN TIME TIMESTAMP TO TRAILING TRANSACTION TRIGGER TRUE TRUNCATE TYPE
    UNBOUNDED UNCOMMITTED UNION UNIQUE UNKNOWN UNLISTEN UNLOGGED UPDATE USER USING
    VACUUM VALID VALIDATE VALUE VALUES VARCHAR VARIADIC VIEW VOLATILE WHEN WHERE
    WINDOW WITH WITHIN WITHOUT WORK WRITE XML YEAR ZONE
`);


export const PG_TYPES = [
    "bigint", "bigserial", "bit", "bit varying", "boolean", "box", "bytea",
    "character", "character varying", "cidr", "circle", "date", "decimal",
    "double precision", "inet", "integer", "interval", "json", "jsonb", "line",
    "lseg", "macaddr", "macaddr8", "money", "numeric", "path", "point", "polygon",
    "real", "serial", "smallint", "smallserial", "text", "time", "time with time zone",
    "timestamp", "timestamp with time zone", "tsquery", "tsvector", "uuid", "xml",
];
  
export const PG_FUNCTIONS = words(`
  abs acos age array_agg array_append array_cat array_length array_position array_remove
  avg bool_and bool_or btrim cardinality cbrt ceil ceiling char_length clock_timestamp
  coalesce concat concat_ws corr count current_database current_schema current_schemas
  current_setting cume_dist date_part date_trunc dense_rank div every exp extract
  first_value floor format gen_random_uuid greatest json_agg json_build_array
  json_build_object json_each json_each_text json_object_agg json_object_keys json_typeof
  jsonb_agg jsonb_array_elements jsonb_build_array jsonb_build_object jsonb_each
  jsonb_each_text jsonb_insert jsonb_object_agg jsonb_object_keys jsonb_path_exists
  jsonb_path_query jsonb_set jsonb_strip_nulls jsonb_typeof lag last_value lead least
  left length ln log lower ltrim max md5 min mod now ntile nullif percent_rank pi
  position power quote_ident quote_literal random rank regexp_match regexp_replace
  replace right round row_number split_part sqrt starts_with stddev string_agg
  string_to_array substring sum to_char to_date to_json to_jsonb to_number to_timestamp
  trim trunc unnest upper variance version width_bucket
`);


export const PG_SNIPPETS = [
    {
      label: "SELECT statement",
      detail: "PostgreSQL SELECT",
      insertText: "SELECT ${1:*}\nFROM ${2:table_name}\nLIMIT ${3:100};",
    },
    {
      label: "WITH CTE",
      detail: "PostgreSQL common table expression",
      insertText:
        "WITH ${1:cte_name} AS (\n  SELECT ${2:*}\n  FROM ${3:table_name}\n)\nSELECT *\nFROM ${1:cte_name};",
    },
    {
      label: "JOIN query",
      detail: "PostgreSQL JOIN",
      insertText:
        "SELECT ${1:*}\nFROM ${2:left_table} l\nJOIN ${3:right_table} r ON r.${4:id} = l.${5:id};",
    },
    {
      label: "GROUP BY query",
      detail: "PostgreSQL aggregation",
      insertText:
        "SELECT ${1:column}, count(*) AS ${2:count}\nFROM ${3:table_name}\nGROUP BY ${1:column}\nORDER BY ${2:count} DESC;",
    },
    {
      label: "CREATE TABLE",
      detail: "PostgreSQL DDL",
      insertText:
        "CREATE TABLE ${1:table_name} (\n  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),\n  ${2:name} text NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT now()\n);",
    },
    {
      label: "INSERT INTO",
      detail: "PostgreSQL INSERT",
      insertText:
        "INSERT INTO ${1:table_name} (${2:column_name})\nVALUES (${3:value})\nRETURNING *;",
    },
    {
      label: "UPDATE RETURNING",
      detail: "PostgreSQL UPDATE",
      insertText:
        "UPDATE ${1:table_name}\nSET ${2:column_name} = ${3:value}\nWHERE ${4:condition}\nRETURNING *;",
    },
    {
      label: "EXPLAIN ANALYZE",
      detail: "PostgreSQL query plan",
      insertText: "EXPLAIN ANALYZE\n${1:SELECT * FROM table_name;}",
    },
];
  