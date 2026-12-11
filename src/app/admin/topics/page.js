"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { PencilIcon, TrashIcon } from '@/components/AdminIcons';

export default function AdminTopicsPage() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [topicName, setTopicName] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetch("/api/admin/subjects")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setSubjects(data.items || []))
      .catch(() => setMessage({ type: "error", text: "Gagal memuat mata pelajaran." }));
  }, []);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterSubjectId) params.set("subject_id", filterSubjectId);
      if (search.trim()) params.set("q", search.trim());
      const qs = params.toString();
      const res = await fetch(`/api/admin/topics${qs ? `?${qs}` : ""}`);
      if (!res.ok) throw new Error("Gagal memuat topik");
      const data = await res.json();
      setTopics(data.items || []);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [filterSubjectId, search]);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!topicName.trim()) return;
    setSaving(true);
    setMessage(null);

    try {
      const isEdit = Boolean(editingId);
      const res = await fetch(
        isEdit ? `/api/admin/topics/${editingId}` : "/api/admin/topics",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: topicName.trim(),
            subject_id: selectedSubjectId ? Number(selectedSubjectId) : null,
          }),
        }
      );
      if (!res.ok) {
        let detail = "";

        try {
          const data = await res.json();
          if (typeof data?.detail === "string" && data.detail.trim()) {
            detail = data.detail;
          } else if (Array.isArray(data?.detail)) {
            detail =
              data.detail
                .map((item) => item.msg)
                .filter(Boolean)
                .join(", ") || detail;
          }
        } catch {
          // Non-JSON or empty response body
        }

        const err = new Error(detail);
        err.status = res.status;
        err.detail = detail;
        throw err;
      }

      setMessage({
        type: "success",
        text: isEdit ? "Topik diperbarui." : "Topik ditambahkan.",
      });
      setTopicName("");
      setEditingId(null);
      await loadTopics();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/topics/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus topik");
      if (editingId === id) {
        setEditingId(null);
        setTopicName("");
      }
      setMessage({ type: "success", text: "Topik dihapus." });
      await loadTopics();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
              Panel Admin TanggaSoal
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#253659]">
              Kelola Topik
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#253659] hover:bg-slate-50"
            >
              Soal
            </Link>
            <Link
              href="/admin/subjects"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#253659] hover:bg-slate-50"
            >
              Mata Pelajaran
            </Link>
          </div>
        </div>

        {message && (
          <div
            className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            {message.text}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200 p-6 grid sm:grid-cols-12 gap-3"
        >
          <select
            aria-label="Mata pelajaran topik"
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="sm:col-span-4 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          >
            <option value="">Tanpa Mapel Khusus</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.subject}
              </option>
            ))}
          </select>

          <input
            type="text"
            aria-label="Nama topik"
            value={topicName}
            onChange={(e) => setTopicName(e.target.value)}
            placeholder="Contoh: Pembagian & Sisa Bagi"
            className="sm:col-span-5 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />

          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0B7C72] disabled:opacity-50 text-white font-heading font-bold text-sm"
            >
              {saving ? "..." : editingId ? "Simpan" : "Tambah"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTopicName("");
                }}
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <select
              aria-label="Filter berdasarkan mata pelajaran"
              value={filterSubjectId}
              onChange={(e) => setFilterSubjectId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              <option value="">Semua Mata Pelajaran</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject}
                </option>
              ))}
            </select>

            <input
              type="search"
              aria-label="Cari topik"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama topik..."
              className="rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Memuat...</p>
          ) : topics.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Belum ada topik.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {topics.map((row) => (
                <div key={row.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-baseline min-w-0">
                    <span className="w-12 shrink-0 text-xs font-mono tabular-nums text-slate-400">
                      #{row.id}
                    </span>
                    <span className="font-semibold text-sm text-[#253659]">
                      {row.topic}
                    </span>
                    {row.subject_name && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-md bg-[#0D9488]/10 text-[#0D9488] font-medium">
                        {row.subject_name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Edit topik ${row.topic}`}
                      title="Edit"
                      onClick={() => {
                        setEditingId(row.id);
                        setTopicName(row.topic);
                        setSelectedSubjectId(row.subject_id ? String(row.subject_id) : "");
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-[#253659] hover:bg-slate-50 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus topik ${row.topic}`}
                      title="Hapus"
                      onClick={() => handleDelete(row.id)}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}