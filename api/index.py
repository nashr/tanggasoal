from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="TanggaSoal API")


class AnswerSubmission(BaseModel):
    question_id: str
    selected_option: str


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "TanggaSoal API"}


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