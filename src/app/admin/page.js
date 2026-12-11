"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import katex from "katex";
import Link from "next/link";

import { PencilIcon, TrashIcon } from '@/components/AdminIcons';

const EMPTY_FORM = {
  id: null,
  subject_id: "",
  topic_id: "",
  level: 1,
  duration_seconds: 60,
  instruction: "",
  problem: "",
  answer: "",
  remark: "",
};

function renderMathSegment(expr, displayMode, key) {
  try {
    const html = katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
    });

    if (displayMode) {
      return (
        <div
          key={key}
          className="my-2 px-3 py-2 rounded-lg bg-white border border-slate-200 overflow-x-auto text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    return (
      <span
        key={key}
        className="mx-0.5 align-middle"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return (
      <code
        key={key}
        className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-mono text-xs"
      >
        {displayMode ? `$$${expr}$$` : `$${expr}$`}
      </code>
    );
  }
}

export function renderLatexPreview(text) {
  if (!text) {
    return (
      <span className="text-slate-400 italic">
        Pratinjau soal akan muncul di sini...
      </span>
    );
  }

  const blockParts = text.split(/(\$\$[\s\S]+?\$\$)/g);

  return blockParts.map((part, bIdx) => {
    if (part.startsWith("$$") && part.endsWith("$$")) {
      const expr = part.slice(2, -2).trim();
      return renderMathSegment(expr, true, `b-${bIdx}`);
    }

    const inlineParts = part.split(/(\$[^$\n]+?\$)/g);
    return (
      <span key={`p-${bIdx}`}>
        {inlineParts.map((seg, iIdx) => {
          if (seg.startsWith("$") && seg.endsWith("$") && seg.length > 2) {
            const expr = seg.slice(1, -1).trim();
            return renderMathSegment(expr, false, `i-${bIdx}-${iIdx}`);
          }
          return <span key={`t-${bIdx}-${iIdx}`}>{seg}</span>;
        })}
      </span>
    );
  });
}

export default function AdminQuestionsPage() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [problems, setProblems] = useState([]);

  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Filters & search state
  const [filterSubject, setFilterSubject] = useState("");
  const [filterTopic, setFilterTopic] = useState("");
  const [filterLevel, setFilterLevel] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 15,
    total: 0,
    total_pages: 1,
  });

  const formTopics = useMemo(() => {
    if (!form.subject_id) return topics;
    const filtered = topics.filter((t) => String(t.subject_id) === String(form.subject_id));
    return filtered.length > 0 ? filtered : topics;
  }, [topics, form.subject_id]);

  const filterTopics = useMemo(() => {
    if (!filterSubject) return topics;
    const filtered = topics.filter((t) => String(t.subject_id) === String(filterSubject));
    return filtered.length > 0 ? filtered : topics;
  }, [topics, filterSubject]);

  const subjectMap = useMemo(() => {
    const map = {};
    for (const s of subjects) map[s.id] = s.subject;
    return map;
  }, [subjects]);

  const topicMap = useMemo(() => {
    const map = {};
    for (const t of topics) map[t.id] = t.topic;
    return map;
  }, [topics]);

  useEffect(() => {
    fetch("/api/admin/meta")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed meta"))))
      .then((data) => {
        setSubjects(data.subjects || []);
        setTopics(data.topics || []);
      })
      .catch(() => {
        setFeedback({
          type: "error",
          message: "Gagal memuat daftar mata pelajaran dan topik dari database.",
        });
      });
  }, []);

  const fetchProblems = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (filterSubject) params.set("subject_id", filterSubject);
      if (filterTopic) params.set("topic_id", filterTopic);
      if (filterLevel) params.set("level", filterLevel);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      params.set("page", String(page));
      params.set("page_size", String(pageSize));

      const res = await fetch(`/api/admin/problems?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load problems");
      const data = await res.json();
      setProblems(data.items || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal memuat daftar soal dari PostgreSQL.",
      });
    } finally {
      setLoadingList(false);
    }
  }, [filterSubject, filterTopic, filterLevel, searchQuery, page, pageSize]);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  function handleFormChange(field, value) {
    setForm((prev) => {
      if (field === "subject_id") {
        return { ...prev, subject_id: value, topic_id: "" };
      }
      return { ...prev, [field]: value };
    });
  }

  function handleEdit(item) {
    setFeedback(null);
    setForm({
      id: item.id,
      subject_id: String(item.subject_id),
      topic_id: String(item.topic_id),
      level: Number(item.level),
      duration_seconds: Number(item.duration_seconds || 60),
      instruction: item.instruction || "",
      problem: item.problem || "",
      answer: item.answer || "",
      remark: item.remark || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    if (!form.subject_id || !form.topic_id || !form.problem.trim() || !form.answer.trim()) {
      setFeedback({
        type: "error",
        message: "Lengkapi mata pelajaran, topik, teks soal, dan jawaban terlebih dahulu.",
      });
      return;
    }

    setSubmitting(true);
    const payload = {
      subject_id: Number(form.subject_id),
      topic_id: Number(form.topic_id),
      level: Number(form.level),
      duration_seconds: Number(form.duration_seconds),
      instruction: form.instruction,
      problem: form.problem,
      answer: form.answer,
      remark: form.remark,
    };

    try {
      const isEditing = Boolean(form.id);
      const url = isEditing ? `/api/admin/problems/${form.id}` : "/api/admin/problems";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Gagal menyimpan soal");
      }

      setFeedback({
        type: "success",
        message: isEditing
          ? `Soal #${form.id} berhasil diperbarui di database.`
          : "Soal baru berhasil ditambahkan ke database.",
      });
      setForm(EMPTY_FORM);
      await fetchProblems();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Terjadi kesalahan saat menyimpan soal.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/problems/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus soal");
      if (form.id === item.id) {
        setForm(EMPTY_FORM);
      }
      setFeedback({
        type: "success",
        message: `Soal #${item.id} berhasil dihapus.`,
      });
      await fetchProblems();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Gagal menghapus soal.",
      });
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Panel Admin TanggaSoal
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#253659]">
              Kelola Bank Soal
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Link
              href="/admin/subjects"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#253659] hover:bg-slate-50"
            >
              Mata Pelajaran
            </Link>
            <Link
              href="/admin/topics"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#253659] hover:bg-slate-50"
            >
              Topik
            </Link>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`rounded-2xl px-4 py-3 text-sm font-medium border flex items-center justify-between gap-3 ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline opacity-75 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Create / Edit Question Form */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 mb-6">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#253659]">
              {form.id ? `Edit Soal #${form.id}` : "Buat Soal Baru"}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Batal Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Subject Dropdown */}
              <div>
                <label htmlFor="admin-subject" className="block text-xs font-semibold text-[#253659] mb-1.5">
                  Mata Pelajaran
                </label>
                <select
                  id="admin-subject"
                  value={form.subject_id}
                  onChange={(e) => handleFormChange("subject_id", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="">-- Pilih Mata Pelajaran --</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic Dropdown */}
              <div>
                <label htmlFor="admin-topic" className="block text-xs font-semibold text-[#253659] mb-1.5">
                  Topik
                </label>
                <select
                  id="admin-topic"
                  value={form.topic_id}
                  onChange={(e) => handleFormChange("topic_id", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="">-- Pilih Topik --</option>
                  {formTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.topic}
                    </option>
                  ))}
                </select>
              </div>

              {/* Level Dropdown (1, 2, 3) */}
              <div>
                <label htmlFor="admin-level" className="block text-xs font-semibold text-[#253659] mb-1.5">
                  Level Soal
                </label>
                <select
                  id="admin-level"
                  value={form.level}
                  onChange={(e) => handleFormChange("level", Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value={1}>Level 1 • Dasar</option>
                  <option value={2}>Level 2 • Konsep Lanjut &amp; Jebakan</option>
                  <option value={3}>Level 3 • Aplikasi Nyata &amp; Ujian</option>
                </select>
              </div>

              {/* Duration in Seconds */}
              <div>
                <label htmlFor="admin-duration" className="block text-xs font-semibold text-[#253659] mb-1.5">
                  Durasi Jawab (Detik)
                </label>
                <input
                  id="admin-duration"
                  type="number"
                  min={5}
                  max={7200}
                  value={form.duration_seconds}
                  onChange={(e) => handleFormChange("duration_seconds", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            {/* Instruction + Problem + Live LaTeX Preview */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-instruction" className="block text-xs font-semibold text-[#253659]">
                  Instruksi Cara Menjawab
                </label>
                <input
                  id="admin-instruction"
                  type="text"
                  value={form.instruction}
                  onChange={(e) => handleFormChange("instruction", e.target.value)}
                  placeholder="Contoh: Masukkan angka bulat saja, atau answer in less than 2 words"
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />

                <label htmlFor="admin-problem" className="block text-xs font-semibold text-[#253659]">
                  Teks Soal (Mendukung LaTeX: gunakan $...$ atau $$...$$)
                </label>
                <textarea
                  id="admin-problem"
                  rows={5}
                  value={form.problem}
                  onChange={(e) => handleFormChange("problem", e.target.value)}
                  placeholder="Contoh: Jika $2x + 6 = 14$, berapakah nilai $x$?"
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div className="flex flex-col space-y-1.5">
                <span className="block text-xs font-semibold text-[#253659]">
                  Pratinjau Soal (LaTeX Preview)
                </span>
                <div className="flex-1 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-3.5 text-sm leading-relaxed text-[#0F172A]">
                  {form.instruction && (
                    <div className="py-2 text-xs text-[#64748B]">
                      <span className="font-medium italic">{form.instruction}</span>
                    </div>
                  )}
                  {renderLatexPreview(form.problem)}
                </div>
              </div>
            </div>

            {/* Answer & Remark */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-answer" className="block text-xs font-semibold text-[#253659]">
                  Jawaban (Teks Bebas)
                </label>
                <input
                  id="admin-answer"
                  type="text"
                  value={form.answer}
                  onChange={(e) => handleFormChange("answer", e.target.value)}
                  placeholder="Contoh: 4"
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-remark" className="block text-xs font-semibold text-[#253659]">
                  Catatan / Remark (Teks Bebas)
                </label>
                <input
                  id="admin-remark"
                  type="text"
                  value={form.remark}
                  onChange={(e) => handleFormChange("remark", e.target.value)}
                  placeholder="Contoh: Siswa sering lupa membagi 6 dengan 2"
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0B7C72] disabled:opacity-50 text-white font-heading font-bold text-sm shadow-sm transition-all"
              >
                {submitting
                  ? "Menyimpan..."
                  : form.id
                  ? "Simpan Perubahan"
                  : "Tambah Soal"}
              </button>
            </div>
          </form>
        </section>

        {/* Filter, Search & Existing Questions List */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#253659]">
              Daftar Soal Tersimpan
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                aria-label="Filter Mata Pelajaran"
                value={filterSubject}
                onChange={(e) => {
                  setFilterSubject(e.target.value);
                  setFilterTopic("");
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="">Semua Mata Pelajaran</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subject}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Topik"
                value={filterTopic}
                onChange={(e) => {
                  setFilterTopic(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="">Semua Topik</option>
                {filterTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.topic}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Level"
                value={filterLevel}
                onChange={(e) => {
                  setFilterLevel(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="">Semua Level</option>
                <option value="1">Level 1</option>
                <option value="2">Level 2</option>
                <option value="3">Level 3</option>
              </select>

              <input
                type="search"
                aria-label="Cari soal, jawaban, atau catatan"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari teks soal / jawaban..."
                className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          {loadingList ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Memuat soal dari database...
            </div>
          ) : problems.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              Belum ada soal yang cocok dengan filter atau pencarian saat ini.
            </div>
          ) : (
            <div className="space-y-4">
              {problems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-heading font-bold px-2.5 py-1 rounded-lg bg-[#253659] text-white tabular-nums">
                        #{item.id}
                      </span>
                      <span className="font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#253659]">
                        {item.subject_name || subjectMap[item.subject_id]}
                      </span>
                      <span className="font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#0D9488]">
                        {item.topic_name || topicMap[item.topic_id]}
                      </span>
                      <span className="font-bold px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-[#92400E] tabular-nums">
                        Level {item.level}
                      </span>
                      <span className="font-medium px-2.5 py-1 rounded-lg bg-slate-200/70 text-slate-700 tabular-nums">
                        {item.duration_seconds}s
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Edit soal #${item.id}`}
                        title="Edit"
                        onClick={() => handleEdit(item)}
                        className="p-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#253659] transition-colors"
                      >
                        <PencilIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus soal #${item.id}`}
                        title="Hapus"
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-sm sm:text-base text-[#0F172A] leading-relaxed">
                    {item.instruction && (
                      <div className="py-2 text-xs text-[#64748B]">
                        <span className="font-medium italic">{item.instruction}</span>
                      </div>
                    )}
                    {renderLatexPreview(item.problem)}
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 grid sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>
                      <span className="font-semibold text-[#253659]">Jawaban: </span>
                      <span>{item.answer}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#253659]">Catatan: </span>
                      <span>{item.remark || "—"}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 text-slate-600 tabular-nums">
              <span>
                Halaman <strong>{pagination.page}</strong> dari <strong>{pagination.total_pages}</strong>
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span>Per halaman:</span>
                <select
                  aria-label="Jumlah soal per halaman"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-[#F8FAFC] px-2 py-1 font-medium text-[#253659]"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loadingList || pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-[#253659]"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={loadingList || pagination.page >= pagination.total_pages}
                onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-[#253659]"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}