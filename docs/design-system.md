# TensionTrack 2.0 — Spesifikasi Desain UI/UX

Dokumen ini disusun dengan format skill **webappbuilder-ui-designer**. Karena tidak ada gambar referensi, gaya visual dirancang dari nol untuk konteks aplikasi kesehatan (hipertensi) yang dipakai harian, terutama di ponsel.

## 1. Karakter & Gaya Desain (UI Style)

- **Gaya**: *Calm Health Bento* — Modern Minimalist + Bento Grid, kartu putih lembut di atas latar abu kebiruan, aksen teal yang menenangkan, dan aksen rose untuk elemen "jantung/tensi".
- **Kesan**: tenang, tepercaya, tidak menakutkan, mudah dibaca lansia (angka besar, kontras tinggi, target sentuh ≥ 44px).
- **Target pengguna**: pasien hipertensi dewasa–lansia dan pendampingnya (Ners Counselor).
- **Mode**: Light (utama) + Dark mode otomatis via kelas `.dark`.

## 2. Palet Warna & Token (HEX & Tailwind)

| Token | HEX | Tailwind terdekat | Pemakaian |
|---|---|---|---|
| Primary BG | `#F4F7FB` | `bg-slate-50` | Latar halaman |
| Surface | `#FFFFFF` | `bg-white` | Kartu, modal, nav |
| Surface Muted | `#EEF2F7` | `bg-slate-100` | Chip, input, track progress |
| Primary | `#0D9488` | `bg-teal-600` | Tombol utama, nav aktif, link |
| Primary Soft | `#CCFBF1` | `bg-teal-100` | Latar ikon, badge aktif |
| Secondary | `#6366F1` | `bg-indigo-500` | AI Coach, grafik diastolik |
| Heart Accent | `#F43F5E` | `bg-rose-500` | Tensi/sistolik, FAB "Catat" |
| Heading | `#0F172A` | `text-slate-900` | Judul |
| Body | `#334155` | `text-slate-700` | Teks isi |
| Muted | `#64748B` | `text-slate-500` | Keterangan, placeholder |
| Border | `#E2E8F0` | `border-slate-200` | Garis kartu, divider |
| Normal | `#10B981` | `emerald-500` | Kategori tensi normal |
| Meningkat | `#F59E0B` | `amber-500` | Kategori meningkat |
| Tahap 1 | `#F97316` | `orange-500` | Hipertensi tahap 1 |
| Tahap 2 | `#EF4444` | `red-500` | Hipertensi tahap 2 |
| Krisis | `#B91C1C` | `red-700` | Krisis hipertensi |
| Rendah | `#3B82F6` | `blue-500` | Hipotensi |

Dark mode: BG `#0B1220`, surface `#111A2E`, border `#1E293B`, primary `#2DD4BF` (`teal-400`).

## 3. Tipografi & Hierarki

- **Font**: *Plus Jakarta Sans* (400/500/600/700/800), fallback `system-ui`.
- **Display angka tensi**: 48px / 800 / `tracking-tight` (`text-5xl font-extrabold`).
- **H1 halaman**: 24px / 700 (`text-2xl font-bold`), H2 kartu: 16px / 600 (`text-base font-semibold`).
- **Body**: 15px / 400, `leading-relaxed`. **Caption/Label**: 12–13px / 500, `text-slate-500`, label seksi uppercase `tracking-wider text-[11px]`.
- Rata kiri; angka memakai `tabular-nums`.

## 4. Struktur Layout & Navigasi

- **Mobile (< 1024px)**: header ringkas (logo + sapaan + avatar), konten 1 kolom `px-4 pb-28`, **Bottom Navigation** 5 slot mengambang (`rounded-3xl`, blur) — Beranda, Tren, **FAB Catat** (tengah, rose, menonjol), Coach AI, Menu.
- **Desktop (≥ 1024px)**: **Sidebar** kiri 264px (logo, menu utama, profil di bawah), konten `max-w-6xl` dengan Bento Grid 12 kolom, `gap-4`/`gap-5`, padding `p-8`.
- **Grid Beranda**: kartu Tensi Terakhir (span 2), Skor Kesehatan, Langkah, Tidur, Stres, grafik 7 hari (span penuh), Tugas hari ini, Insight AI.

## 5. Bedah Komponen Detail

- **Header/Hero**: sapaan berbasis waktu ("Selamat pagi, Budi"), tanggal, tombol notifikasi pengingat.
- **Kartu Tensi Hero**: angka sistolik/diastolik besar, badge kategori berwarna, gauge horizontal 5 segmen, waktu ukur, tombol "Ukur lagi".
- **Kartu metrik**: `rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,.04)] p-5`, ikon dalam kotak `rounded-2xl` warna soft.
- **Tombol**: utama `rounded-full h-11 px-5 bg-teal-600 text-white`, sekunder `rounded-full bg-slate-100`, ghost. Tombol ikon `size-10 rounded-full`.
- **Input**: `h-12 rounded-2xl bg-slate-50 border-slate-200 focus:ring-2 ring-teal-500/30`. Input angka tensi memakai stepper besar.
- **Chip/segmented**: pilihan (jenis makan, intensitas, kualitas tidur, mood emoji) memakai chip `rounded-full`.
- **Grafik**: Recharts — garis sistolik rose, diastolik indigo, area target hijau tipis, tooltip kartu putih `rounded-xl`.
- **List riwayat**: baris `rounded-2xl` dengan ikon, nilai, waktu relatif, dan tombol hapus.
- **Chat AI Coach**: gelembung pengguna teal kanan, AI putih kiri dengan markdown, chip saran prompt, input pill menempel di bawah.

## 6. Detail Visual & Interaksi (Shadows, Radius, Icons)

- **Radius**: kartu `rounded-3xl` (24px), input/list `rounded-2xl` (16px), tombol/chip `rounded-full`.
- **Shadow**: hampir flat (`shadow-sm` lembut) + border tipis; FAB `shadow-lg shadow-rose-500/30`.
- **Ikon**: Lucide Icons, stroke 2, ukuran 20px (nav 22px).
- **Interaksi**: `transition-all duration-200`, tombol `active:scale-[.97]`, kartu hover `hover:-translate-y-0.5` (desktop), skeleton `animate-pulse` saat memuat, toast untuk konfirmasi, animasi napas (lingkaran membesar/mengecil) di Relaksasi.

## 7. Design System Blueprint (Untuk Webapp Builder)

```
STYLE: Calm Health Bento — minimalis, kartu putih rounded-3xl di atas bg #F4F7FB, border slate-200/70, shadow sangat lembut.
FONT: Plus Jakarta Sans; angka tensi text-5xl font-extrabold tabular-nums; H1 text-2xl font-bold; body 15px leading-relaxed.
COLORS: primary teal-600 #0D9488 (soft teal-100), secondary indigo-500 #6366F1 (AI), heart rose-500 #F43F5E (tensi & FAB).
STATUS TENSI: rendah blue-500, normal emerald-500, meningkat amber-500, tahap1 orange-500, tahap2 red-500, krisis red-700.
LAYOUT: mobile-first; bottom nav mengambang 5 slot dengan FAB "Catat" di tengah; desktop sidebar 264px + bento grid 12 kolom max-w-6xl.
COMPONENTS: tombol rounded-full h-11; input h-12 rounded-2xl bg-slate-50; chip rounded-full; list rounded-2xl; ikon Lucide 20px dalam kotak rounded-2xl berwarna soft.
MOTION: transition 200ms, active:scale-.97, skeleton animate-pulse, toast konfirmasi.
BAHASA: seluruh UI Bahasa Indonesia, nada ramah dan menenangkan.
```
