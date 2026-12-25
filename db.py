"""Database layer: the only file that talks to MySQL."""
from contextlib import contextmanager
from pathlib import Path

import pymysql

import config


@contextmanager
def connect(database=config.DB_NAME):
    """Open a connection, commit on success, always close."""
    conn = pymysql.connect(
        host=config.DB_HOST, port=config.DB_PORT,
        user=config.DB_USER, password=config.DB_PASSWORD,
        database=database, charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )
    try:
        with conn.cursor() as cur:
            yield cur
        conn.commit()
    finally:
        conn.close()


def init_db():
    """Run schema.sql so there is no manual setup step."""
    sql = Path(__file__).with_name("schema.sql").read_text(encoding="utf-8")
    sql = "\n".join(line.split("--")[0] for line in sql.splitlines())
    sql = sql.replace("gratitude_jar", config.DB_NAME)
    with connect(database=None) as cur:
        for statement in filter(str.strip, sql.split(";")):
            cur.execute(statement)


def all_notes():
    with connect() as cur:
        cur.execute("SELECT id, note_date, content, color FROM notes ORDER BY id")
        return cur.fetchall()


def add_note(note_date, content, color):
    """%s placeholders keep user text out of the SQL (no SQL injection)."""
    with connect() as cur:
        cur.execute(
            "INSERT INTO notes (note_date, content, color) VALUES (%s, %s, %s)",
            (note_date, content, color),
        )
        return cur.lastrowid


def delete_note(note_id):
    with connect() as cur:
        return cur.execute("DELETE FROM notes WHERE id = %s", (note_id,))
