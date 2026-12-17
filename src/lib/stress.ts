/**
 * Ceklis gejala stres untuk orang awam.
 *
 * Bukan alat diagnosis. Item-item di bawah adalah adaptasi bahasa awam dari
 * skala stres DASS-21 (Lovibond & Lovibond, 1995; versi Indonesia divalidasi
 * Arjanto, 2022; Muttaqin, 2021; Nada dkk., 2022), dimensi perceived
 * helplessness PSS-10, dan indikator gejala stres fisik–psikologis–perilaku
 * (Robbins, 2007; Sriwahyuningsih & Barseli, 2024), dikelompokkan ke 4 domain:
 * fisik, emosi, pikiran (kognisi), dan perilaku.
 *
 * Jumlah gejala yang dicentang diubah menjadi tingkat 1–5 agar tetap cocok
 * dengan grafik tren, laporan, dan skor yang sudah ada. Batas tingkat ini
 * adalah panduan aplikasi untuk skrining awal, bukan titik potong DASS-21.
 */

export type StressDomain = "fisik" | "emosi" | "pikiran" | "perilaku";

export type StressItem = { key: string; domain: StressDomain; text: string };

export const STRESS_DOMAINS: { key: StressDomain; label: string; emoji: string; desc: string }[] = [
  { key: "fisik", label: "Fisik", emoji: "💪", desc: "Yang terasa di badan" },
  { key: "emosi", label: "Emosi", emoji: "💗", desc: "Yang terasa di perasaan" },
  { key: "pikiran", label: "Pikiran", emoji: "🧠", desc: "Yang terjadi di kepala" },
  { key: "perilaku", label: "Perilaku", emoji: "🚶", desc: "Yang berubah dari kebiasaan" },
];

export const STRESS_ITEMS: StressItem[] = [
  // Fisik
  { key: "f_kepala", domain: "fisik", text: "Sakit kepala atau tengkuk terasa berat" },
  { key: "f_tegang", domain: "fisik", text: "Bahu/leher kaku, badan sulit rileks" },
  { key: "f_lelah", domain: "fisik", text: "Cepat lelah atau lemas, padahal tidak banyak kegiatan" },
  { key: "f_debar", domain: "fisik", text: "Jantung berdebar atau dada terasa sesak" },
  // Emosi
  { key: "e_marah", domain: "emosi", text: "Mudah marah atau tersinggung karena hal kecil" },
  { key: "e_gelisah", domain: "emosi", text: "Gelisah, tidak tenang, sulit sabar" },
  { key: "e_cemas", domain: "emosi", text: "Khawatir atau takut berlebihan (mis. takut gagal)" },
  { key: "e_sedih", domain: "emosi", text: "Mudah sedih atau ingin menangis" },
  // Pikiran
  { key: "p_fokus", domain: "pikiran", text: "Sulit fokus atau berkonsentrasi" },
  { key: "p_lupa", domain: "pikiran", text: "Jadi mudah lupa" },
  { key: "p_terpikir", domain: "pikiran", text: "Terus memikirkan masalah, sulit berhenti" },
  { key: "p_tak_sanggup", domain: "pikiran", text: "Merasa tidak sanggup mengatasi masalah" },
  // Perilaku
  { key: "b_tidur", domain: "perilaku", text: "Susah tidur atau sering terbangun" },
  { key: "b_makan", domain: "perilaku", text: "Pola makan berubah (jadi banyak ngemil, atau tidak nafsu makan)" },
  { key: "b_tunda", domain: "perilaku", text: "Menunda-nunda pekerjaan" },
  { key: "b_menarik", domain: "perilaku", text: "Menarik diri, malas bertemu orang" },
];

export const STRESS_ITEM_KEYS = STRESS_ITEMS.map((i) => i.key);

export const STRESS_LEVELS = [
  { v: 1, e: "😌", l: "Tenang", range: "0–2 gejala" },
  { v: 2, e: "🙂", l: "Ringan", range: "3–5 gejala" },
  { v: 3, e: "😐", l: "Sedang", range: "6–8 gejala" },
  { v: 4, e: "😟", l: "Tinggi", range: "9–11 gejala" },
  { v: 5, e: "😫", l: "Sangat tinggi", range: "12–16 gejala" },
] as const;

/** jumlah gejala dicentang → tingkat stres 1–5 */
export function stressLevelFromCount(n: number): number {
  if (n <= 2) return 1;
  if (n <= 5) return 2;
  if (n <= 8) return 3;
  if (n <= 11) return 4;
  return 5;
}

export function stressLevel(v: number) {
  return STRESS_LEVELS[Math.min(5, Math.max(1, v)) - 1];
}

/** ringkasan per domain, mis. "Fisik 2 · Emosi 1" */
export function domainSummary(keys: string[] | null | undefined): string {
  if (!keys?.length) return "";
  return STRESS_DOMAINS.map((d) => {
    const n = STRESS_ITEMS.filter((i) => i.domain === d.key && keys.includes(i.key)).length;
    return n ? `${d.label} ${n}` : null;
  })
    .filter(Boolean)
    .join(" · ");
}

export function symptomTexts(keys: string[] | null | undefined): string[] {
  if (!keys?.length) return [];
  return STRESS_ITEMS.filter((i) => keys.includes(i.key)).map((i) => i.text);
}

export const STRESS_DISCLAIMER =
  "Ceklis ini untuk skrining awal pada orang awam, bukan untuk diagnosis. Bila gejala berat atau berlangsung lebih dari 2 minggu, bicarakan dengan Ners Counselor, dokter, atau psikolog.";

export const STRESS_CITATION =
  "Ceklis ini diadaptasi dari DASS-21 (Lovibond & Lovibond, 1995; divalidasi di Indonesia oleh Arjanto, 2022; Muttaqin, 2021) dan indikator gejala stres fisik-psikologis-perilaku (Robbins, 2007; Barseli, 2024) untuk keperluan skrining awal pada orang awam, bukan untuk diagnosis.";

export const STRESS_REFERENCES: string[] = [
  "Arjanto, P. (2022). Uji Reliabilitas dan Validitas Depression Anxiety Stress Scales 21 (DASS-21) pada Mahasiswa. Jurnal Psikologi Perseptual, 7(1), 60–80. doi:10.24176/perseptual.v7i1.6196",
  "Muttaqin, D. (2021). Psychometric properties of the Indonesian version of the DASS. Psikohumaniora: Jurnal Penelitian Psikologi, 6(1). doi:10.21580/pjpp.v6i1.7815",
  "Nada, Q., dkk. (2022). Testing the validity and reliability of DASS-21 for individuals with psychodermatology. Psikohumaniora: Jurnal Penelitian Psikologi, 7(2). doi:10.21580/pjpp.v7i2.11802",
  "Analisis Faktor-Faktor Penyebab Stres Kerja. Jurnal Ilmu Komputer dan Bisnis (2026).",
  "Sriwahyuningsih & Barseli (2024), dikutip dalam CONSILIUM: Education and Counseling Journal (2026).",
  "Pengembangan Awal Alat Ukur Stres. Jurnal Psikologi Terapan, Universitas Malikussaleh (2019).",
  "Psychometric properties of Indonesian PSS-10 (2024), via Garuda.",
];
