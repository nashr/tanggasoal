from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from psycopg import errors
from pydantic import BaseModel, Field

from api.admin_problems import _conn, init_admin_tables

router = APIRouter(prefix="/api/admin", tags=["admin-taxonomy"])


class SubjectCreate(BaseModel):
    subject: str = Field(..., min_length=1, max_length=120)


class SubjectUpdate(SubjectCreate):
    pass


class TopicCreate(BaseModel):
    topic: str = Field(..., min_length=1, max_length=160)
    subject_id: Optional[int] = Field(default=None, gt=0)


class TopicUpdate(TopicCreate):
    pass


@router.get("/subjects")
def list_subjects(q: Optional[str] = Query(default=None)):
    try:
        init_admin_tables()
        sql = """
            SELECT id, subject, created_at, updated_at
            FROM subjects
            WHERE deleted_at IS NULL
        """
        params: list = []
        if q and q.strip():
            sql += " AND subject ILIKE %s"
            params.append(f"%{q.strip()}%")
        sql += " ORDER BY subject ASC;"

        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                rows = cur.fetchall()
        return {"items": rows}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/subjects", status_code=201)
def create_subject(payload: SubjectCreate):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO subjects (subject, created_at, updated_at)
                    VALUES (%s, NOW(), NOW())
                    RETURNING id, subject, created_at, updated_at;
                    """,
                    (payload.subject.strip(),),
                )
                row = cur.fetchone()
            conn.commit()
        return row
    except errors.UniqueViolation:
        raise HTTPException(status_code=409, detail="Subject already exists.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.put("/subjects/{subject_id}")
def update_subject(subject_id: int, payload: SubjectUpdate):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE subjects
                    SET subject = %s, updated_at = NOW()
                    WHERE id = %s AND deleted_at IS NULL
                    RETURNING id, subject, created_at, updated_at;
                    """,
                    (payload.subject.strip(), subject_id),
                )
                row = cur.fetchone()
            conn.commit()
        if not row:
            raise HTTPException(status_code=404, detail="Subject not found")
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.delete("/subjects/{subject_id}")
def delete_subject(subject_id: int):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE subjects
                    SET deleted_at = NOW(), updated_at = NOW()
                    WHERE id = %s AND deleted_at IS NULL
                    RETURNING id;
                    """,
                    (subject_id,),
                )
                row = cur.fetchone()
            conn.commit()
        if not row:
            raise HTTPException(status_code=404, detail="Subject not found")
        return {"deleted": True, "id": row["id"]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.get("/topics")
def list_topics(
    subject_id: Optional[int] = Query(default=None),
    q: Optional[str] = Query(default=None),
):
    try:
        init_admin_tables()
        clauses = ["t.deleted_at IS NULL"]
        params: list = []
        if subject_id is not None:
            clauses.append("t.subject_id = %s")
            params.append(subject_id)
        if q and q.strip():
            clauses.append("t.topic ILIKE %s")
            params.append(f"%{q.strip()}%")

        sql = f"""
            SELECT
                t.id,
                t.subject_id,
                s.subject AS subject_name,
                t.topic,
                t.created_at,
                t.updated_at
            FROM topics t
            LEFT JOIN subjects s ON s.id = t.subject_id AND s.deleted_at IS NULL
            WHERE {" AND ".join(clauses)}
            ORDER BY t.topic ASC;
        """

        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                rows = cur.fetchall()
        return {"items": rows}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/topics", status_code=201)
def create_topic(payload: TopicCreate):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO topics (
                        subject_id,
                        topic,
                        created_at,
                        updated_at
                    )
                    VALUES (%s, %s, NOW(), NOW())
                    RETURNING id, subject_id, topic, created_at, updated_at;
                    """,
                    (payload.subject_id, payload.topic.strip()),
                )
                row = cur.fetchone()
            conn.commit()
        return row
    except errors.UniqueViolation:
        msg = "Topic already exists for selected subject."
        raise HTTPException(status_code=409, detail=msg)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.put("/topics/{topic_id}")
def update_topic(topic_id: int, payload: TopicUpdate):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE topics
                    SET subject_id = %s, topic = %s, updated_at = NOW()
                    WHERE id = %s AND deleted_at IS NULL
                    RETURNING id, subject_id, topic, created_at, updated_at;
                    """,
                    (payload.subject_id, payload.topic.strip(), topic_id),
                )
                row = cur.fetchone()
            conn.commit()
        if not row:
            raise HTTPException(status_code=404, detail="Topic not found")
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.delete("/topics/{topic_id}")
def delete_topic(topic_id: int):
    try:
        init_admin_tables()
        with _conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE topics
                    SET deleted_at = NOW(), updated_at = NOW()
                    WHERE id = %s AND deleted_at IS NULL
                    RETURNING id;
                    """,
                    (topic_id,),
                )
                row = cur.fetchone()
            conn.commit()
        if not row:
            raise HTTPException(status_code=404, detail="Topic not found")
        return {"deleted": True, "id": row["id"]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e