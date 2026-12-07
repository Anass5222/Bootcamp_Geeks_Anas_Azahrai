
import json
import sqlite3
import re

from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4


DB_PATH = Path(__file__).with_name("conversations.db")


class ConversationNotFound(Exception):
    pass


class ConversationConflict(Exception):
    pass


@contextmanager
def connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    db = sqlite3.connect(DB_PATH, timeout=10)
    db.row_factory = sqlite3.Row

    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def init_db():
    with connect() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                revision INTEGER NOT NULL DEFAULT 0,
                turns_json TEXT NOT NULL DEFAULT '[]',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Support des anciennes bases
        columns = {
            row["name"]
            for row in db.execute(
                "PRAGMA table_info(conversations)"
            ).fetchall()
        }

        if "created_at" not in columns:
            db.execute("""
                ALTER TABLE conversations
                ADD COLUMN created_at TEXT
            """)

        if "updated_at" not in columns:
            db.execute("""
                ALTER TABLE conversations
                ADD COLUMN updated_at TEXT
            """)

        db.execute("""
            UPDATE conversations
            SET created_at = COALESCE(created_at, CURRENT_TIMESTAMP),
                updated_at = COALESCE(updated_at, CURRENT_TIMESTAMP)
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_conversations_owner
            ON conversations(owner_id)
        """)


def create_conversation(owner_id):
    conversation_id = str(uuid4())

    with connect() as db:
        db.execute(
            """
            INSERT INTO conversations (id, owner_id)
            VALUES (?, ?)
            """,
            (conversation_id, owner_id),
        )

    return conversation_id


def load_conversation(conversation_id, owner_id):
    with connect() as db:
        row = db.execute(
            """
            SELECT revision, turns_json
            FROM conversations
            WHERE id = ? AND owner_id = ?
            """,
            (conversation_id, owner_id),
        ).fetchone()

    if row is None:
        raise ConversationNotFound()

    return {
        "revision": row["revision"],
        "turns": json.loads(row["turns_json"]),
    }


def append_turn(
    conversation_id,
    owner_id,
    expected_revision,
    turn,
):
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")

        row = db.execute(
            """
            SELECT turns_json
            FROM conversations
            WHERE id = ? AND owner_id = ? AND revision = ?
            """,
            (conversation_id, owner_id, expected_revision),
        ).fetchone()

        if row is None:
            raise ConversationConflict()

        turns = json.loads(row["turns_json"])
        turns.append(turn)

        cursor = db.execute(
            """
            UPDATE conversations
            SET turns_json = ?,
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND owner_id = ? AND revision = ?
            """,
            (
                json.dumps(turns, ensure_ascii=False),
                conversation_id,
                owner_id,
                expected_revision,
            ),
        )

        if cursor.rowcount != 1:
            raise ConversationConflict()


def conversation_title(text):
    match = re.search(
        r"\bA\d{3}\b",
        text or "",
        re.IGNORECASE,
    )

    if match:
        return (
            f"Order {match.group().upper()} "
            "– Status & Policy"
        )

    lowered = (text or "").lower()

    if "refund" in lowered:
        return "Refund request"

    if "deliver" in lowered:
        return "Delivery time"

    return text[:40] if text else "New conversation"


def list_conversations(owner_id):
    with connect() as db:
        rows = db.execute(
            """
            SELECT id, turns_json, created_at, updated_at
            FROM conversations
            WHERE owner_id = ?
            ORDER BY updated_at DESC, rowid DESC
            """,
            (owner_id,),
        ).fetchall()

    conversations = []

    for row in rows:
        turns = json.loads(row["turns_json"])

        first_message = (
            turns[0]["user_text"] if turns else ""
        )

        conversations.append({
            "id": row["id"],
            "title": conversation_title(first_message),
            "turn_count": len(turns),
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        })

    return conversations


