"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { PencilIcon, TrashIcon } from '@/components/AdminIcons';

export default function AdminSubjectsPage() {
  const [items, setItems] = useState([]);
  const [subjectName, setSubjectName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/admin/subjects${qs}`);
      if (!res.ok) throw new Error("Gagal memuat mata pelajaran");
      const data = await res.json();
      setItems(data.items || []);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!subjectName.trim()) return;
    setSaving(true);
    setMessage(null);

    try {
      const isEdit = Boolean(editingId);
      const res = await fetch(
        isEdit ? `/api/admin/subjects/${editingId}` : "/api/admin/subjects",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: subjectName.trim() }),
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
        text: isEdit ? "Mata pelajaran diperbarui." : "Mata pelajaran ditambahkan.",
      });
      setSubjectName("");
      setEditingId(null);
      await loadSubjects();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/subjects/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus mata pelajaran");
      if (editingId === id) {
        setEditingId(null);
        setSubjectName("");
      }
      setMessage({ type: "success", text: "Mata pelajaran dihapus." });
      await loadSubjects();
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
              Kelola Mata Pelajaran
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
              href="/admin/topics"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#253659] hover:bg-slate-50"
            >
              Topik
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
          className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            aria-label="Nama mata pelajaran"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Contoh: Matematika, Bahasa Inggris, Fisika..."
            className="flex-1 rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0B7C72] disabled:opacity-50 text-white font-heading font-bold text-sm"
          >
            {saving ? "Menyimpan..." : editingId ? "Simpan Edit" : "Tambah"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setSubjectName("");
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
            >
              Batal
            </button>
          )}
        </form>

        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <input
            type="search"
            aria-label="Cari mata pelajaran"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari mata pelajaran..."
            className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Memuat...</p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Belum ada mata pelajaran.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((row) => (
                <div key={row.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-baseline min-w-0">
                    <span className="w-12 shrink-0 text-xs font-mono tabular-nums text-slate-400">
                      #{row.id}
                    </span>
                    <span className="font-semibold text-sm text-[#253659] truncate">
                      {row.subject}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Edit mata pelajaran ${row.subject}`}
                      title="Edit"
                      onClick={() => {
                        setEditingId(row.id);
                        setSubjectName(row.subject);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-[#253659] hover:bg-slate-50 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus mata pelajaran ${row.subject}`}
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