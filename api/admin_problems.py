import os
from typing import Optional
import psycopg
from psycopg.rows import dict_row
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from api.config import DATABASE_URL

router = APIRouter(prefix="/api/admin", tags=["admin-problems"])


def _conn():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not configured")
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def init_admin_tables():
    if not DATABASE_URL:
        return
    with _conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS subjects (
                    id SERIAL PRIMARY KEY,
                    subject VARCHAR(120) NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    deleted_at TIMESTAMPTZ NULL
                );
                CREATE UNIQUE INDEX IF NOT EXISTS subjects_active_subject_upper_idx
                ON subjects (UPPER(subject))
                WHERE deleted_at IS NULL;

                CREATE TABLE IF NOT EXISTS topics (
                    id SERIAL PRIMARY KEY,
                    subject_id INTEGER NULL REFERENCES subjects(id) ON DELETE SET NULL,
                    topic VARCHAR(160) NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    deleted_at TIMESTAMPTZ NULL
                );
                CREATE UNIQUE INDEX IF NOT EXISTS topics_active_topic_upper_idx
                ON topics (subject_id, UPPER(topic))
                WHERE deleted_at IS NULL;

                CREATE TABLE IF NOT EXISTS problems (
                    id SERIAL PRIMARY KEY,
                    subject_id INTEGER NOT NULL REFERENCES subjects(id),
                    topic_id INTEGER NOT NULL REFERENCES topics(id),
                    level SMALLINT NOT NULL CHECK (level IN (1, 2, 3)),
                    duration_seconds INTEGER NOT NULL DEFAULT 60 CHECK (duration_seconds > 0),
                    instruction TEXT NOT NULL DEFAULT '',
                    problem TEXT NOT NULL,
                    answer TEXT NOT NULL,
                    remark TEXT NOT NULL DEFAULT '',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    deleted_at TIMESTAMPTZ NULL
                );
                CREATE INDEX IF NOT EXISTS idx_problems_active_filters
                ON problems (subject_id, topic_id, level)
                WHERE deleted_at IS NULL;
                """
            )
        conn.commit()


class ProblemCreate(BaseModel):
    subject_id: int = Field(..., gt=0)
    topic_id: int = Field(..., gt=0)
    level: int = Field(..., ge=1, le=3)
    duration_seconds: int = Field(..., gt=0, le=120)
    instruction: str = Field(default="")
    problem: str = Field(..., min_length=1)
    answer: str = Field(..., min_length=1)
    remark: str = Field(default="")


class ProblemUpdate(ProblemCreate):
    pass


@router.get("/meta")
def get_admin_meta():
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id, subject
                    FROM subjects
                    WHERE deleted_at IS NULL
                    ORDER BY id ASC;
                """)
                subjects = cur.fetchall()
                cur.execute("""
                    SELECT id, subject_id, topic
                    FROM topics
                    WHERE deleted_at IS NULL
                    ORDER BY id ASC;
                """)
                topics = cur.fetchall()
        return {"subjects": subjects, "topics": topics}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.get("/problems")
def list_problems(
    subject_id: Optional[int] = Query(default=None),
    topic_id: Optional[int] = Query(default=None),
    level: Optional[int] = Query(default=None, ge=1, le=3),
    q: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
):
    try:
        init_admin_tables()
        clauses = [
            "p.deleted_at IS NULL",
            "s.deleted_at IS NULL",
            "t.deleted_at IS NULL",
        ]
        params: list = []

        if subject_id is not None:
            clauses.append("p.subject_id = %s")
            params.append(subject_id)
        if topic_id is not None:
            clauses.append("p.topic_id = %s")
            params.append(topic_id)
        if level is not None:
            clauses.append("p.level = %s")
            params.append(level)
        if q and q.strip():
            pattern = f"%{q.strip()}%"
            clauses.append("(p.problem ILIKE %s OR p.remark ILIKE %s)")
            params.extend([pattern, pattern])

        where_sql = " AND ".join(clauses)
        offset = (page - 1) * page_size

        sql = f"""
            SELECT
                p.id,
                p.subject_id,
                s.subject AS subject_name,
                p.topic_id,
                t.topic AS topic_name,
                p.level,
                p.duration_seconds,
                p.instruction,
                p.problem,
                p.answer,
                p.remark,
                p.created_at,
                p.updated_at,
                COUNT(*) OVER() AS total_count
            FROM problems p
            JOIN subjects s ON s.id = p.subject_id
            JOIN topics t ON t.id = p.topic_id
            WHERE {where_sql}
            ORDER BY p.id DESC
            LIMIT {page_size} OFFSET {offset};
        """

        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                rows = cur.fetchall()

        total = int(rows[0]["total_count"]) if rows else 0
        items = [
            {k: v for k, v in row.items() if k != "total_count"}
            for row in rows
        ]
        total_pages = max(1, (total + page_size - 1) // page_size)

        return {
            "items": items,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total": total,
                "total_pages": total_pages,
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/problems", status_code=201)
def create_problem(payload: ProblemCreate):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO problems (
                        subject_id, topic_id, level, duration_seconds,
                        instruction, problem, answer, remark,
                        created_at, updated_at
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW())
                    RETURNING id, subject_id, topic_id, level, duration_seconds,
                              instruction, problem, answer, remark,
                              created_at, updated_at;
                    """,
                    (
                        payload.subject_id,
                        payload.topic_id,
                        payload.level,
                        payload.duration_seconds,
                        payload.instruction.strip(),
                        payload.problem.strip(),
                        payload.answer.strip(),
                        payload.remark.strip(),
                    ),
                )
                created = cur.fetchone()
            conn.commit()
        return created
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.put("/problems/{problem_id}")
def update_problem(problem_id: int, payload: ProblemUpdate):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE problems
                    SET subject_id = %s,
                        topic_id = %s,
                        level = %s,
                        duration_seconds = %s,
                        instruction = %s,
                        problem = %s,
                        answer = %s,
                        remark = %s,
                        updated_at = NOW()
                    WHERE id = %s AND deleted_at IS NULL
                    RETURNING id, subject_id, topic_id, level, duration_seconds,
                              instruction, problem, answer, remark,
                              created_at, updated_at;
                    """,
                    (
                        payload.subject_id,
                        payload.topic_id,
                        payload.level,
                        payload.duration_seconds,
                        payload.instruction.strip(),
                        payload.problem.strip(),
                        payload.answer.strip(),
                        payload.remark.strip(),
                        problem_id,
                    ),
                )
                updated = cur.fetchone()
            conn.commit()
        if not updated:
            raise HTTPException(status_code=404, detail="Problem not found")
        return updated
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.delete("/problems/{problem_id}")
def delete_problem(problem_id: int):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE problems
                    SET deleted_at = NOW(), updated_at = NOW()
                    WHERE id = %s AND deleted_at IS NULL
                    RETURNING id;
                    """,
                    (problem_id,),
                )
                deleted = cur.fetchone()
            conn.commit()
        if not deleted:
            raise HTTPException(status_code=404, detail="Problem not found")
        return {"deleted": True, "id": deleted["id"]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e