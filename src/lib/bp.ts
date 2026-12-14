export type BpCategoryKey = "rendah" | "normal" | "meningkat" | "tahap1" | "tahap2" | "krisis";

export type BpCategory = {
  key: BpCategoryKey;
  label: string;
  short: string;
  /** kelas warna teks */
  text: string;
  /** kelas latar lembut */
  soft: string;
  /** warna hex untuk grafik */
  hex: string;
  advice: string;
  level: number; // 0..5 untuk gauge
};

export const BP_CATEGORIES: Record<BpCategoryKey, BpCategory> = {
  rendah: { key: "rendah", label: "Tekanan Rendah", short: "Rendah", text: "text-blue-600 dark:text-blue-400", soft: "bg-blue-50 dark:bg-blue-500/10", hex: "#3B82F6", level: 0, advice: "Tekanan darah di bawah normal. Jika pusing atau lemas, duduk/berbaring dan minum air. Konsultasikan bila sering terjadi." },
  normal: { key: "normal", label: "Normal", short: "Normal", text: "text-emerald-600 dark:text-emerald-400", soft: "bg-emerald-50 dark:bg-emerald-500/10", hex: "#10B981", level: 1, advice: "Bagus! Pertahankan pola makan rendah garam, aktif bergerak, dan tidur cukup." },
  meningkat: { key: "meningkat", label: "Meningkat", short: "Meningkat", text: "text-amber-600 dark:text-amber-400", soft: "bg-amber-50 dark:bg-amber-500/10", hex: "#F59E0B", level: 2, advice: "Sedikit di atas normal. Kurangi garam, perbanyak sayur-buah, dan jalan kaki 30 menit sehari." },
  tahap1: { key: "tahap1", label: "Hipertensi Tahap 1", short: "Tahap 1", text: "text-orange-600 dark:text-orange-400", soft: "bg-orange-50 dark:bg-orange-500/10", hex: "#F97316", level: 3, advice: "Masuk hipertensi tahap 1. Ukur rutin, perbaiki gaya hidup, dan diskusikan dengan tenaga kesehatan." },
  tahap2: { key: "tahap2", label: "Hipertensi Tahap 2", short: "Tahap 2", text: "text-red-600 dark:text-red-400", soft: "bg-red-50 dark:bg-red-500/10", hex: "#EF4444", level: 4, advice: "Hipertensi tahap 2. Minum obat sesuai resep dan segera konsultasikan dengan dokter/perawat." },
  krisis: { key: "krisis", label: "Krisis Hipertensi", short: "Krisis", text: "text-red-700 dark:text-red-300", soft: "bg-red-100 dark:bg-red-500/20", hex: "#B91C1C", level: 5, advice: "Tekanan sangat tinggi! Istirahat 5 menit lalu ukur ulang. Jika tetap tinggi atau ada nyeri dada, sesak, lemah sebelah badan, atau sulit bicara: segera ke IGD / hubungi 119." },
};

/** Klasifikasi tekanan darah (mengacu pedoman ACC/AHA 2017). */
export function classifyBp(systolic: number, diastolic: number): BpCategory {
  if (systolic > 180 || diastolic > 120) return BP_CATEGORIES.krisis;
  if (systolic >= 140 || diastolic >= 90) return BP_CATEGORIES.tahap2;
  if (systolic >= 130 || diastolic >= 80) return BP_CATEGORIES.tahap1;
  if (systolic < 90 || diastolic < 60) return BP_CATEGORIES.rendah;
  if (systolic >= 120) return BP_CATEGORIES.meningkat;
  return BP_CATEGORIES.normal;
}

export function avg(nums: number[]) {
  if (!nums.length) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}
