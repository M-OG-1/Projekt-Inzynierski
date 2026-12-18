"""
Copyright (C) 2026 Makary Olejarczyk
"""

import sqlite3
import time
from contextlib import closing
from pathlib import Path


_COLUMNS = {
    "users": {"id", "login", "alias", "perms", "creation_time"},
    "moduledata": {"id", "user_id", "complete_modules", "module_progress"},
}
_FUNCTIONS = {
    "abs", "avg", "coalesce", "count", "date", "datetime", "ifnull",
    "glob", "json_extract", "json_valid", "length", "like", "lower", "max", "min",
    "nullif", "round", "strftime", "substr", "sum", "upper",
}
_ROW_LIMIT = 100


def _authorize(action, table, column, database, _source):
    if action == sqlite3.SQLITE_SELECT:
        return sqlite3.SQLITE_OK
    if action == sqlite3.SQLITE_READ:
        columns = _COLUMNS.get((table or "").lower())
        # A table-only read such as COUNT(*) can omit the schema as well as the column.
        if columns is not None and (
            (database == "main" and (column or "").lower() in columns)
            or (database in ("main", None) and not column)
        ):
            return sqlite3.SQLITE_OK
    if action == sqlite3.SQLITE_FUNCTION and (column or "").lower() in _FUNCTIONS:
        return sqlite3.SQLITE_OK
    return sqlite3.SQLITE_DENY


def read_admin_query(db_path, query):
    uri = Path(db_path).resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True, timeout=1)) as connection:
        connection.execute("PRAGMA query_only = ON")
        connection.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 64_000)
        connection.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 24)
        connection.set_authorizer(_authorize)
        deadline = time.monotonic() + 1
        connection.set_progress_handler(lambda: int(time.monotonic() >= deadline), 1000)
        cursor = connection.execute(query)
        if cursor.description is None:
            raise ValueError("Zapytanie musi zwracać tabelę wyników.")
        rows = cursor.fetchmany(_ROW_LIMIT + 1)

    return {
        "columns": [column[0] for column in cursor.description],
        "rows": [list(row) for row in rows[:_ROW_LIMIT]],
        "truncated": len(rows) > _ROW_LIMIT,
    }
