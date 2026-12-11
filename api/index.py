from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field

from api.admin_problems import router as admin_router
from api.admin_taxonomy import router as taxonomy_router
from api.database import get_or_create_journey, upsert_journey_progress

app = FastAPI(title="TanggaSoal API")
app.include_router(admin_router)
app.include_router(taxonomy_router)


class AnswerSubmission(BaseModel):
    question_id: str
    selected_option: str


class JourneyProgressUpdate(BaseModel):
    user_id: str = Field(default="demo-0", min_length=1, max_length=120)
    subject: str = Field(..., min_length=1, max_length=100)
    topic: str = Field(..., min_length=1, max_length=150)
    current_level: int = Field(..., ge=1, le=3)
    current_question: int = Field(..., ge=1, le=5)
    question_statuses: dict[str, str]
    is_mastered: bool = False


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "TanggaSoal API"}


@app.get("/api/journey")
def fetch_journey(
    subject: str = Query(..., min_length=1),
    topic: str = Query(..., min_length=1),
    user_id: str = Query(default="demo-0", min_length=1),
):
    try:
        return get_or_create_journey(
            user_id=user_id,
            subject=subject,
            topic=topic,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@app.put("/api/journey/progress")
def save_journey_progress(payload: JourneyProgressUpdate):
    try:
        return upsert_journey_progress(
            user_id=payload.user_id,
            subject=payload.subject,
            topic=payload.topic,
            current_level=payload.current_level,
            current_question=payload.current_question,
            question_statuses=payload.question_statuses,
            is_mastered=payload.is_mastered,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@app.get("/api/questions/sample")
def get_sample_question():
    return {
        "id": "soal-001",
        "step": 1,
        "topic": "Penalaran Umum",
        "prompt": "Jika setiap langkah naik tangga menambah 10 poin...",
        "options": ["A. 20", "B. 30", "C. 40", "D. 50"],
    }


@app.post("/api/questions/submit")
def submit_answer(payload: AnswerSubmission):
    is_correct = payload.selected_option.startswith("B")
    return {
        "question_id": payload.question_id,
        "correct": is_correct,
        "next_step_unlocked": is_correct,
    }