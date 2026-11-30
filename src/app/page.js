"use client";

import { useState, useEffect } from "react";

function TanggaLogo({ className = "w-10 h-10" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      className={className}
      fill="none"
      aria-label="TanggaSoal Logo"
    >
      <rect width="128" height="128" rx="28" fill="#F8FAFC" />
      <rect x="2" y="2" width="124" height="124" rx="26" stroke="#E2E8F0" strokeWidth="4" />
      <path
        d="M 25 89 Q 25 84 30 84 L 51 84 L 51 69 Q 51 64 56 64 L 77 64 L 77 104 L 30 104 Q 25 104 25 99 Z"
        fill="#253659"
      />
      <path
        d="M 77 47 Q 77 42 82 42 L 98 42 Q 103 42 103 47 L 103 99 Q 103 104 98 104 L 77 104 Z"
        fill="#0D9488"
      />
      <path
        d="M 92 14.5 Q 94.4 21.6 101.5 24 Q 94.4 26.4 92 33.5 Q 89.6 26.4 82.5 24 Q 89.6 21.6 92 14.5 Z"
        fill="#F59E0B"
      />
      <path
        d="M 35 77 Q 42 50 59 57"
        stroke="#0D9488"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="1 5.5"
        opacity="0.65"
      />
      <path
        d="M 65 57 Q 71 29 85 37"
        stroke="#0D9488"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <circle cx="85" cy="37" r="2.8" fill="#0D9488" />
    </svg>
  );
}

const FALLBACK_QUESTION = {
  id: "soal-001",
  step: 1,
  topic: "Penalaran Kuantitatif • SNBT",
  prompt:
    "Raka menapaki papan Ular Tangga sebanyak 3 langkah setiap hari, lalu mendapat bonus lompatan +4 langkah setiap kelipatan hari ke-3. Pada hari ke-6, berada di tangga ke berapakah Raka?",
  options: ["A. Tangga ke-18", "B. Tangga ke-26", "C. Tangga ke-22", "D. Tangga ke-24"],
  explanation:
    "6 hari × 3 langkah = 18 langkah dasar. Karena hari ke-3 dan hari ke-6 adalah kelipatan 3, Raka mendapat 2× bonus (+4 + 4 = +8). Total: 18 + 8 = Tangga ke-26.",
};

export default function HomePage() {
  const [question, setQuestion] = useState(FALLBACK_QUESTION);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    fetch("/api/questions/sample")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setQuestion((prev) => ({ ...prev, ...data }));
        setApiConnected(true);
      })
      .catch(() => {
        setApiConnected(false);
      });
  }, []);

  async function handleSubmit() {
    if (!selected) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/questions/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: question.id,
          selected_option: selected,
        }),
      });
      if (!res.ok) throw new Error("API unavailable");
      const data = await res.json();
      setResult(data);
      setApiConnected(true);
    } catch {
      const isCorrect = selected.startsWith("B");
      setResult({
        question_id: question.id,
        correct: isCorrect,
        next_step_unlocked: isCorrect,
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setSelected(null);
    setResult(null);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#F8FAFC]/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3 group">
            <TanggaLogo className="w-10 h-10 transition-transform duration-200 group-hover:-translate-y-0.5" />
            <span className="font-heading text-xl font-extrabold tracking-tight">
              <span className="text-[#253659]">Tangga</span>
              <span className="text-[#0D9488]">Soal</span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#cara-kerja" className="hover:text-[#253659] transition-colors">
              Cara Kerja
            </a>
            <a href="#coba-soal" className="hover:text-[#253659] transition-colors">
              Coba Soal
            </a>
            <a href="#untuk-orang-tua" className="hover:text-[#253659] transition-colors">
              Untuk Orang Tua
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#coba-soal"
              className="hidden sm:inline-flex px-4 py-2 text-sm font-semibold text-[#253659] hover:bg-slate-200/60 rounded-xl transition-colors"
            >
              Masuk
            </a>
            <a
              href="#coba-soal"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0B7C72] rounded-xl shadow-sm transition-all"
            >
              Mulai Gratis
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#253659]/8 border border-[#253659]/15 text-xs font-semibold text-[#253659]">
                <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                Persiapan UTBK-SNBT &amp; Ujian Sekolah • Kurikulum Merdeka
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-[#253659] leading-[1.15] tracking-tight">
                Setiap Soal Adalah{" "}
                <span className="text-[#0D9488]">Satu Anak Tangga</span> Menuju
                Kampus Impian.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Latihan soal terstruktur dengan mekanik lompatan ala{" "}
                <span className="font-semibold text-[#253659]">Ular Tangga</span>
                —bikin belajar konsisten tanpa terasa berat, lengkap dengan laporan
                penguasaan materi yang jelas bagi orang tua.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#coba-soal"
                  className="px-6 py-3.5 rounded-xl bg-[#0D9488] hover:bg-[#0B7C72] text-white font-semibold text-sm sm:text-base shadow-md shadow-[#0D9488]/20 transition-all"
                >
                  Coba Tantangan Tangga #1
                </a>
                <a
                  href="#untuk-orang-tua"
                  className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#253659] border border-slate-200 font-semibold text-sm sm:text-base transition-all"
                >
                  Lihat Laporan Orang Tua
                </a>
              </div>

              {/* Trust Strip */}
              <div className="pt-4 flex flex-wrap items-center gap-6 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="text-[#F59E0B] font-bold">★</span>
                  <span>Level bertahap dari dasar ke HOTS</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#0D9488] font-bold">✓</span>
                  <span>Pembahasan langkah demi langkah</span>
                </div>
              </div>
            </div>

            {/* Right Interactive Staircase Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-[#253659]/5 p-6 sm:p-7 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Peta Progres Hari Ini
                    </p>
                    <h2 className="font-heading text-lg font-bold text-[#253659]">
                      Jalur Penalaran Kuantitatif
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#B45309] font-heading font-bold text-xs tabular-nums">
                    🔥 5 Hari Streak
                  </span>
                </div>

                {/* Visual Staircase Progress */}
                <div className="space-y-3">
                  {/* Step 3 - Summit */}
                  <div className="ml-10 p-3.5 rounded-2xl bg-[#0D9488]/10 border border-[#0D9488]/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#F59E0B] text-white font-heading font-bold text-sm flex items-center justify-center shadow-sm">
                        ★
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#0D9488]">
                          Tangga 3 • Target Puncak
                        </p>
                        <p className="text-sm font-bold text-[#253659]">
                          Simulasi HOTS &amp; Bonus Skor
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#0D9488]">
                      +50 XP
                    </span>
                  </div>

                  {/* Step 2 - Jump Boost */}
                  <div className="ml-5 p-3.5 rounded-2xl bg-[#253659] text-white flex items-center justify-between shadow-md">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#0D9488] text-white font-heading font-bold text-sm flex items-center justify-center tabular-nums">
                        2
                      </span>
                      <div>
                        <p className="text-xs text-teal-200 font-medium">
                          Tangga 2 • Posisi Aktif
                        </p>
                        <p className="text-sm font-bold">
                          Pola Bilangan &amp; Logika
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-semibold">
                      Lompat ↑
                    </span>
                  </div>

                  {/* Step 1 - Completed */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#253659]/10 text-[#253659] font-heading font-bold text-sm flex items-center justify-center tabular-nums">
                        ✓
                      </span>
                      <div>
                        <p className="text-xs text-slate-400 font-medium">
                          Tangga 1 • Tuntas
                        </p>
                        <p className="text-sm font-semibold text-slate-700">
                          Konsep Dasar Aritmatika
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#0D9488]">
                      100%
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Akurasi Minggu Ini</span>
                  <span className="font-heading font-bold text-[#253659] text-sm tabular-nums">
                    86% (18/21 Soal)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works (3 Pillars) */}
        <section id="cara-kerja" className="py-16 bg-white border-y border-slate-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                Metode TanggaSoal
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#253659] mt-1">
                Belajar Terarah Tanpa Bikin Kewalahan
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#253659] text-white font-heading font-bold flex items-center justify-center tabular-nums">
                  01
                </div>
                <h3 className="font-heading text-lg font-bold text-[#253659]">
                  Naik Bertahap Sesuai Kemampuan
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Mulai dari fondasi konsep sebelum masuk ke soal penalaran tingkat
                  tinggi, sehingga rasa percaya diri terbangun di setiap anak tangga.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#0D9488] text-white font-heading font-bold flex items-center justify-center tabular-nums">
                  02
                </div>
                <h3 className="font-heading text-lg font-bold text-[#253659]">
                  Bonus Lompatan Saat Konsisten
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Jawab beruntun dengan tepat untuk membuka jalur pintas tangga—terinspirasi
                  dari keseruan permainan Ular Tangga klasik.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-white font-heading font-bold flex items-center justify-center tabular-nums">
                  03
                </div>
                <h3 className="font-heading text-lg font-bold text-[#253659]">
                  Evaluasi Jujur &amp; Transparan
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Setiap kesalahan langsung disertai pembahasan ringkas dan rekomendasi
                  materi ulang agar tidak mengulang jebakan yang sama.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Interactive Mini-Quiz (Connected to FastAPI) */}
        <section id="coba-soal" className="py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                  Simulasi Langsung
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#253659]">
                  Uji Coba Satu Anak Tangga
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                  apiConnected
                    ? "bg-emerald-50 text-[#0D9488] border border-emerald-200"
                    : "bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    apiConnected ? "bg-[#0D9488]" : "bg-amber-500"
                  }`}
                />
                {apiConnected ? "Terhubung ke FastAPI" : "Mode Pratinjau Lokal"}
              </span>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-lg shadow-[#253659]/5 p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="px-3 py-1 rounded-lg bg-[#253659]/8 text-[#253659]">
                  {question.topic || "Penalaran Umum"}
                </span>
                <span className="text-slate-400 tabular-nums">
                  Tangga #{question.step || 1}
                </span>
              </div>

              <p className="text-base sm:text-lg font-medium text-[#0F172A] leading-relaxed">
                {question.prompt}
              </p>

              <div className="space-y-3">
                {question.options.map((opt) => {
                  const isChosen = selected === opt;
                  let stateStyle =
                    "border-slate-200 hover:border-[#253659]/40 bg-white text-slate-800";

                  if (result) {
                    if (opt.startsWith("B")) {
                      stateStyle =
                        "border-[#0D9488] bg-[#0D9488]/10 text-[#0F172A] font-semibold";
                    } else if (isChosen && !result.correct) {
                      stateStyle =
                        "border-rose-400 bg-rose-50 text-rose-900";
                    } else {
                      stateStyle = "border-slate-200 opacity-60";
                    }
                  } else if (isChosen) {
                    stateStyle =
                      "border-[#253659] bg-[#253659]/5 text-[#253659] font-semibold ring-2 ring-[#253659]/15";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setSelected(opt)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-base transition-all flex items-center justify-between ${stateStyle}`}
                    >
                      <span>{opt}</span>
                      {result && opt.startsWith("B") && (
                        <span className="text-xs font-bold text-[#0D9488]">
                          ✓ Jawaban Tepat
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {result && (
                <div
                  className={`p-4 rounded-2xl border text-sm space-y-1.5 ${
                    result.correct
                      ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                      : "bg-amber-50/80 border-amber-200 text-amber-950"
                  }`}
                >
                  <p className="font-heading font-bold">
                    {result.correct
                      ? "★ Hebat! Kamu naik ke anak tangga berikutnya."
                      : "Hampir tepat! Yuk cek langkah penyelesaiannya:"}
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {FALLBACK_QUESTION.explanation}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                {result ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-[#253659] transition-colors"
                  >
                    Ulangi Soal
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">
                    Pilih salah satu jawaban di atas
                  </span>
                )}

                {!result && (
                  <button
                    type="button"
                    disabled={!selected || submitting}
                    onClick={handleSubmit}
                    className="px-6 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0B7C72] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all"
                  >
                    {submitting ? "Memeriksa..." : "Kirim Jawaban"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Parent & Educator Assurance Section */}
        <section id="untuk-orang-tua" className="py-16 bg-[#253659] text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#F59E0B] text-xs font-bold uppercase tracking-wider">
                Untuk Orang Tua &amp; Pendidik
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
                Pantau Perkembangan Belajar Anak Tanpa Perlu Menebak-nebak
              </h2>
              <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                Ringkasan mingguan menampilkan konsistensi latihan, topik yang sudah
                dikuasai, serta area yang masih membutuhkan pendampingan—disajikan
                dalam bahasa yang ringkas dan mudah dipahami.
              </p>
            </div>

            <div className="md:col-span-5 bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-200">Konsistensi Latihan</span>
                <span className="font-heading font-bold text-[#F59E0B] tabular-nums">
                  5 / 7 Hari
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div className="h-full w-[72%] rounded-full bg-[#0D9488]" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-white/10">
                  <p className="text-slate-300">Topik Terkuat</p>
                  <p className="font-heading font-bold text-white mt-0.5">
                    Penalaran Umum
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/10">
                  <p className="text-slate-300">Fokus Berikutnya</p>
                  <p className="font-heading font-bold text-white mt-0.5">
                    Literasi Inggris
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#F8FAFC] border-t border-slate-200 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2.5">
            <TanggaLogo className="w-7 h-7" />
            <span className="font-heading font-bold text-[#253659]">
              TanggaSoal
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Dibangun untuk pelajar Indonesia • Langkah demi langkah menuju target.
          </p>
        </div>
      </footer>
    </div>
  );
}