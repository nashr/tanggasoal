"use client";

import { useEffect, useMemo, useState } from "react";

const CURRICULUM = {
  math: {
    label: "Matematika",
    topics: [
      { id: "division", label: "Pembagian & Sisa Bagi" },
      { id: "fractions", label: "Pecahan & Rasio" },
      { id: "linear-eq", label: "Persamaan Linear" },
    ],
  },
  english: {
    label: "Bahasa Inggris",
    topics: [
      { id: "expressing-pain", label: "Expressing Pain & Symptoms" },
      { id: "past-tenses", label: "Past Tenses in Stories" },
      { id: "modal-advice", label: "Modals for Advice & Obligation" },
    ],
  },
};

const LEVEL_META = {
  1: {
    title: "Level 1 • Konsep Dasar",
    subtitle: "Fondasi inti dan latihan pengantar",
  },
  2: {
    title: "Level 2 • Konsep Lanjutan",
    subtitle: "Trik soal dan kesalahan yang sering terjadi",
  },
  3: {
    title: "Level 3 • Pengaplikasian",
    subtitle: "Konteks dunia nyata dan tantangan setara ujian",
  },
};

const DEFAULT_STATUSES = {
  "1-1": "unanswered", "1-2": "unanswered", "1-3": "unanswered", "1-4": "unanswered", "1-5": "unanswered",
  "2-1": "unanswered", "2-2": "unanswered", "2-3": "unanswered", "2-4": "unanswered", "2-5": "unanswered",
  "3-1": "unanswered", "3-2": "unanswered", "3-3": "unanswered", "3-4": "unanswered", "3-5": "unanswered",
};

function FourPointStar({ mastered = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={`w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-500 ${
        mastered ? "scale-110 drop-shadow" : "opacity-90"
      }`}
      aria-label="Bintang Penguasaan Materi"
    >
      <path
        d="M 24 3 Q 28.5 19.5 45 24 Q 28.5 28.5 24 45 Q 19.5 28.5 3 24 Q 19.5 19.5 24 3 Z"
        fill={mastered ? "#F59E0B" : "#FBBF24"}
        stroke="#253659"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function LadderIcon({ toMastery = false }) {
  return (
    <div
      className="flex flex-col items-center select-none pointer-events-none leading-none"
      aria-hidden="true"
    >
      {toMastery && (
        <div className="mb-0.5 animate-bounce">
          <FourPointStar mastered={true} />
        </div>
      )}
      <svg viewBox="0 0 36 40" className="w-5 h-6 sm:w-7 sm:h-8 text-[#0D9488]">
        <line x1="9" y1="2" x2="9" y2="38" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="27" y1="2" x2="27" y2="38" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="9" y1="10" x2="27" y2="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <line x1="9" y1="20" x2="27" y2="20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <line x1="9" y1="30" x2="27" y2="30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function StudentAvatar() {
  return (
    <div
      className="z-20 flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#253659] text-white border-2 border-[#F59E0B] shadow-md animate-bounce"
      aria-label="Posisi Siswa Saat Ini"
    >
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="8" r="3.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M5.5 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function StatusMark({ status }) {
  if (status === "correct") {
    return (
      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-emerald-200/80 text-[#0D9488]">
        ✓
      </span>
    );
  }
  if (status === "incorrect") {
    return (
      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-rose-200/80 text-rose-700">
        ✕
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-semibold bg-slate-200/70 text-slate-500">
      •
    </span>
  );
}

export default function JourneyPage() {
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dbStatus, setDbStatus] = useState("idle");
  const [sessionReadyBanner, setSessionReadyBanner] = useState(false);

  const availableTopics = useMemo(
    () => (subject ? CURRICULUM[subject]?.topics ?? [] : []),
    [subject]
  );

  function handleSubjectChange(nextSubject) {
    setSubject(nextSubject);
    setTopic("");
    setJourney(null);
    setSessionReadyBanner(false);
  }

  function handleTopicChange(nextTopic) {
    setTopic(nextTopic);
    setSessionReadyBanner(false);
  }

  useEffect(() => {
    if (!subject || !topic) return;

    let active = true;
    setLoading(true);
    setDbStatus("syncing");

    const storageKey = `tanggasoal:journey:${subject}:${topic}`;
    const localFallback = () => {
      try {
        const cached = window.localStorage.getItem(storageKey);
        if (cached) return JSON.parse(cached);
      } catch {
        // Ignore storage read errors
      }
      return {
        student_id: "student-demo",
        subject,
        topic,
        current_level: 1,
        current_question: 1,
        question_statuses: { ...DEFAULT_STATUSES },
        mastered: false,
      };
    };

    fetch(
      `/api/journey?student_id=student-demo&subject=${encodeURIComponent(
        subject
      )}&topic=${encodeURIComponent(topic)}`
    )
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("API error"))))
      .then((data) => {
        if (!active) return;
        const normalized = {
          ...data,
          question_statuses: { ...DEFAULT_STATUSES, ...(data.question_statuses || {}) },
        };
        setJourney(normalized);
        setDbStatus("saved");
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(normalized));
        } catch {
          // Ignore storage write errors
        }
      })
      .catch(() => {
        if (!active) return;
        setJourney(localFallback());
        setDbStatus("local-fallback");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [subject, topic]);

  async function persistJourney(nextState) {
    setJourney(nextState);
    setSaving(true);
    setDbStatus("syncing");

    const storageKey = `tanggasoal:journey:${nextState.subject}:${nextState.topic}`;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextState));
    } catch {
      // Ignore storage write errors
    }

    try {
      const res = await fetch("/api/journey/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: nextState.student_id || "student-demo",
          subject: nextState.subject,
          topic: nextState.topic,
          current_level: nextState.current_level,
          current_question: nextState.current_question,
          question_statuses: nextState.question_statuses,
          mastered: Boolean(nextState.mastered),
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      const saved = await res.json();
      setJourney({
        ...saved,
        question_statuses: { ...DEFAULT_STATUSES, ...(saved.question_statuses || {}) },
      });
      setDbStatus("saved");
    } catch {
      setDbStatus("local-fallback");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetToStart() {
    if (!journey) return;
    setSessionReadyBanner(false);
    await persistJourney({
      ...journey,
      current_level: 1,
      current_question: 1,
      question_statuses: { ...DEFAULT_STATUSES },
      mastered: false,
    });
  }

  function handleStartSession() {
    if (!journey) return;
    setSessionReadyBanner(true);
  }

  const displayLevels = [3, 2, 1];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <main className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-5">
        {/* Selection Header */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D9488]">
                Peta Ular Tangga
              </p>
              <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#253659]">
                Pilih Mata Pelajaran &amp; Topik
              </h1>
            </div>

            {journey && (
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                  dbStatus === "saved"
                    ? "bg-emerald-50 border-emerald-200 text-[#0D9488]"
                    : dbStatus === "syncing"
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : "bg-slate-100 border-slate-200 text-slate-600"
                }`}
              >
                {dbStatus === "saved"
                  ? "PostgreSQL Synced"
                  : dbStatus === "syncing"
                  ? "Menyimpan..."
                  : "Mode Lokal"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="subject-select" className="block text-xs font-semibold text-[#253659] mb-1">
                Mata Pelajaran
              </label>
              <select
                id="subject-select"
                value={subject}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="">-- Pilih Mata Pelajaran --</option>
                {Object.entries(CURRICULUM).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="topic-select" className="block text-xs font-semibold text-[#253659] mb-1">
                Topik
              </label>
              <select
                id="topic-select"
                value={topic}
                disabled={!subject}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="">
                  {subject ? "-- Pilih Topik --" : "-- Pilih Mata Pelajaran Dulu --"}
                </option>
                {availableTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Flush Snake & Ladder Board */}
        {subject && topic && (
          <section className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm">
                <span className="font-heading font-bold text-[#253659]">
                  {CURRICULUM[subject]?.label} — {availableTopics.find((t) => t.id === topic)?.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading || saving || !journey}
                  onClick={handleResetToStart}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700"
                >
                  Reset
                </button>
                <button
                  type="button"
                  disabled={loading || saving || !journey}
                  onClick={handleStartSession}
                  className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0B7C72] disabled:opacity-50 text-white font-heading font-bold text-xs sm:text-sm"
                >
                  Mulai Sesi
                </button>
              </div>
            </div>

            {sessionReadyBanner && journey && (
              <div className="rounded-xl bg-[#253659] text-white px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm">
                <span>
                  Sesi siap di <strong>Level {journey.current_level}, Soal {journey.current_question}</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setSessionReadyBanner(false)}
                  className="text-teal-200 hover:text-white underline text-xs"
                >
                  Tutup
                </button>
              </div>
            )}

            {loading || !journey ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Memuat papan...
              </div>
            ) : (
              <div className="border-2 border-[#253659] rounded-xl overflow-hidden bg-[#F8FAFC]">
                {displayLevels.map((lvl, levelIdx) => {
                  const meta = LEVEL_META[lvl];
                  const questions = [1, 2, 3, 4, 5];

                  return (
                    <div
                      key={lvl}
                      className={levelIdx > 0 ? "border-t-2 border-[#253659]" : ""}
                    >
                      <div className="bg-[#253659]/5 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between gap-2">
                        <span className="font-heading text-[11px] sm:text-xs font-bold text-[#253659] truncate">
                          {meta.title}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 hidden sm:inline">
                          {meta.subtitle}
                        </span>
                      </div>

                      {/* Gapless 5-square row; stays 5 columns on mobile so order & ladder never break */}
                      <div className="grid grid-cols-5 gap-0 items-stretch">
                        {questions.map((qNum) => {
                          const key = `${lvl}-${qNum}`;
                          const status = journey.question_statuses?.[key] || "unanswered";
                          const isCurrent =
                            journey.current_level === lvl &&
                            journey.current_question === qNum;
                          const isLadderTile = qNum === 5;

                          let tileBg = "bg-white text-slate-800";
                          if (status === "correct") {
                            tileBg = "bg-emerald-50 text-[#0F172A]";
                          } else if (status === "incorrect") {
                            tileBg = "bg-rose-50 text-[#0F172A]";
                          }

                          return (
                            <div
                              key={key}
                              aria-disabled="true"
                              className={`relative min-w-0 min-h-[96px] sm:min-h-[116px] p-1.5 sm:p-2.5 flex flex-col justify-between select-none cursor-default ${tileBg} ${
                                qNum > 1 ? "border-l border-slate-300" : ""
                              } ${
                                isCurrent
                                  ? "ring-2 ring-inset ring-[#F59E0B]"
                                  : ""
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span className="font-heading text-[11px] sm:text-sm font-extrabold text-[#253659] leading-none">
                                  {qNum}
                                </span>
                                {isCurrent && <StudentAvatar />}
                              </div>

                              {/* Ladder on Question 5 of every level; 4-point star above Level 3 ladder */}
                              {isLadderTile && (
                                <div className="my-auto flex flex-col items-center justify-center py-0.5">
                                  <LadderIcon toMastery={lvl === 3} />
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-1 pt-1">
                                <StatusMark status={status} />
                                {lvl === 1 && qNum === 1 && (
                                  <span className="text-[9px] sm:text-[10px] font-bold uppercase text-[#253659]">
                                    Start
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}