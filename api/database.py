import json
from datetime import datetime, timezone
import psycopg
from psycopg.rows import dict_row

from api.config import DATABASE_URL

DEFAULT_STATUSES = {
    "1-1": "unanswered",
    "1-2": "unanswered",
    "1-3": "unanswered",
    "1-4": "unanswered",
    "1-5": "unanswered",

    "2-1": "unanswered",
    "2-2": "unanswered",
    "2-3": "unanswered",
    "2-4": "unanswered",
    "2-5": "unanswered",

    "3-1": "unanswered",
    "3-2": "unanswered",
    "3-3": "unanswered",
    "3-4": "unanswered",
    "3-5": "unanswered",
}


def get_connection():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not configured")
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def init_db():
    if not DATABASE_URL:
        return
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS journey_states (
                    id SERIAL PRIMARY KEY,
                    user_id VARCHAR(120) NOT NULL,
                    subject VARCHAR(100) NOT NULL,
                    topic VARCHAR(150) NOT NULL,
                    current_level SMALLINT NOT NULL DEFAULT 1,
                    current_question SMALLINT NOT NULL DEFAULT 1,
                    question_statuses JSONB NOT NULL,
                    is_mastered BOOLEAN NOT NULL DEFAULT FALSE,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    UNIQUE (user_id, subject, topic)
                );
                """
            )
        conn.commit()


def _serialize_row(row: dict) -> dict:
    statuses = row["question_statuses"]
    if isinstance(statuses, str):
        statuses = json.loads(statuses)
    merged = {**DEFAULT_STATUSES, **statuses}
    updated_at = row["updated_at"]
    if hasattr(updated_at, "isoformat"):
        updated_at = updated_at.isoformat()
    return {
        "user_id": row["user_id"],
        "subject": row["subject"],
        "topic": row["topic"],
        "current_level": int(row["current_level"]),
        "current_question": int(row["current_question"]),
        "question_statuses": merged,
        "is_mastered": bool(row["is_mastered"]),
        "updated_at": updated_at,
    }


def get_or_create_journey(user_id: str, subject: str, topic: str) -> dict:
    init_db()
    if not DATABASE_URL:
        return {
            "user_id": "user_id",
            "subject": subject,
            "topic": topic,
            "current_level": 1,
            "current_question": 1,
            "question_statuses": dict(DEFAULT_STATUSES),
            "is_mastered": False,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    user_id,
                    subject,
                    topic,
                    current_level,
                    current_question,
                    question_statuses,
                    is_mastered,
                    updated_at
                FROM
                    journey_states
                WHERE
                    user_id = %s AND subject = %s AND topic = %s;
                """,
                (user_id, subject, topic),
            )
            existing = cur.fetchone()
            if existing:
                return _serialize_row(existing)

            cur.execute(
                """
                INSERT INTO journey_states (
                    user_id,
                    subject,
                    topic,
                    current_level,
                    current_question,
                    question_statuses,
                    is_mastered,
                    created_at,
                    updated_at
                )
                VALUES (%s, %s, %s, 1, 1, %s::jsonb, FALSE, NOW(), NOW())
                RETURNING
                    user_id,
                    subject,
                    topic,
                    current_level,
                    current_question,
                    question_statuses,
                    is_mastered,
                    updated_at;
                """,
                (user_id, subject, topic, json.dumps(DEFAULT_STATUSES)),
            )
            created = cur.fetchone()
        conn.commit()
        return _serialize_row(created)


def upsert_journey_progress(
    user_id: str,
    subject: str,
    topic: str,
    current_level: int,
    current_question: int,
    question_statuses: dict,
    is_mastered: bool,
) -> dict:
    init_db()
    cleaned = {
        key: val
        for key, val in question_statuses.items()
        if key in DEFAULT_STATUSES and val in {"unanswered", "correct", "incorrect"}
    }
    merged = {**DEFAULT_STATUSES, **cleaned}

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO journey_states (
                    user_id,
                    subject,
                    topic,
                    current_level,
                    current_question,
                    question_statuses,
                    is_mastered,
                    updated_at
                )
                VALUES (%s, %s, %s, %s, %s, %s::jsonb, %s, NOW())
                ON CONFLICT (user_id, subject, topic)
                DO UPDATE SET
                    current_level = EXCLUDED.current_level,
                    current_question = EXCLUDED.current_question,
                    question_statuses = EXCLUDED.question_statuses,
                    is_mastered = EXCLUDED.is_mastered,
                    updated_at = NOW()
                RETURNING
                    user_id,
                    subject,
                    topic,
                    current_level,
                    current_question,
                    question_statuses,
                    is_mastered,
                    updated_at;
                """,
                (
                    user_id,
                    subject,
                    topic,
                    current_level,
                    current_question,
                    json.dumps(merged),
                    is_mastered,
                ),
            )
            saved = cur.fetchone()
        conn.commit()
        return _serialize_row(saved)