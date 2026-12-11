import "katex/dist/katex.min.css";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export const metadata = {
  title: "TanggaSoal — Naikkan Levelmu Langkah Demi Langkah",
  description:
    "Platform latihan soal adaptif berbasis gamifikasi untuk siswa dan laporan progres transparan untuk orang tua.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${inter.variable}`}>
      <body className="bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#0D9488]/20 selection:text-[#253659]">
        {children}
      </body>
    </html>
  );
}