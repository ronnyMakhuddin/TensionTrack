# 🩺 TensionTrack 2.0 — Teman Kelola Hipertensi

Aplikasi web mobile-first untuk pasien hipertensi: catat tekanan darah & gaya hidup, lihat tren, dapatkan saran dari **Coach AI gratis (OpenRouter)**, dan kirim laporan ke Ners Counselor. Data tersimpan di **Neon Postgres**.

Spesifikasi desain lengkap: [`docs/design-system.md`](docs/design-system.md) (gaya *Calm Health Bento*).

## ✨ Fitur

| Menu | Isi |
|---|---|
| **Beranda** | Tensi terakhir + kategori & gauge, rata-rata 7 hari, skor kesehatan 0–100, langkah/menit aktif/tidur/stres hari ini, grafik 14 hari, rencana hari ini (obat & ukur), insight AI harian, peringatan krisis |
| **Catat** | Tensi (stepper besar, preview kategori, lengan/posisi), makan (kadar garam + analisis gizi AI), aktivitas, tidur, stres (emoji), obat — lengkap dengan riwayat & hapus |
| **Tren** | 7/30/90 hari: grafik tensi vs target, % dalam target, sebaran kategori, aktivitas, tidur, stres, makanan asin |
| **Coach AI** | Chat streaming yang membaca ringkasan data Anda, riwayat tersimpan, saran pertanyaan |
| **Pengingat** | Jadwal obat/ukur/aktivitas per hari, notifikasi browser saat aplikasi terbuka |
| **Info Sehat** | Edukasi + tabel kategori + tanda bahaya, kuis, resep rendah garam, latihan aman, latihan napas terpandu, suara alam, skrip relaksasi AI yang bisa dibacakan |
| **Laporan** | Laporan 30 hari siap cetak/PDF, salin, kirim via WhatsApp ke perawat |
| **Panel Perawat** (admin) | Daftar semua pasien diurutkan dari yang paling perlu perhatian (krisis, tensi tinggi, di atas target, jarang ukur), pencarian & filter, detail pasien: grafik 30 hari, skor, catatan gaya hidup, laporan lengkap, hubungi via WhatsApp, kelola peran admin |
| **Profil** | Data diri, riwayat & obat, target tensi/langkah, nomor WA perawat, ganti sandi, mode gelap |

## 🛠️ Teknologi

Next.js 15 (App Router, Server Actions) · React 19 · Tailwind CSS · Radix UI · Recharts · Neon serverless driver · jose (sesi JWT httpOnly) · bcryptjs · OpenRouter.

## 🚀 Menjalankan

```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL, AUTH_SECRET, OPENROUTER_API_KEY
npm run db:migrate           # membuat schema `tension_track` + tabel
npm run dev
```

Semua tabel berada di schema Postgres **`tension_track`** sehingga aman bila database Neon dipakai bersama aplikasi lain. Untuk development, `DATABASE_URL` boleh menunjuk Postgres lokal (`postgres://...@localhost`).

## ☁️ Deploy ke Vercel

1. Hubungkan database Neon (Storage → Neon) atau isi `DATABASE_URL` manual.
2. Tambahkan env `AUTH_SECRET`, `OPENROUTER_API_KEY` (key gratis di https://openrouter.ai/keys), dan `ADMIN_EMAILS` (email akun admin/perawat).
3. Jalankan `npm run db:migrate` sekali terhadap database produksi (atau eksekusi `db/schema.sql` di SQL Editor Neon).

## ⚠️ Disclaimer

TensionTrack adalah alat bantu pemantauan mandiri dan bukan pengganti diagnosis/pengobatan dari tenaga kesehatan. Klasifikasi tensi mengacu pedoman ACC/AHA 2017.
