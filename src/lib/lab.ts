/**
 * Hasil lab yang berkaitan erat dengan hipertensi: profil lemak (kolesterol),
 * gula darah, dan asam urat. Rentang rujukan dewasa umum (mg/dL, HbA1c dalam %),
 * mengacu pada NCEP ATP III, ADA/PERKENI, dan rujukan laboratorium klinik umum.
 * Hasil dari laboratorium tetap mengikuti nilai rujukan lab masing-masing.
 */

export type LabGroup = "kolesterol" | "gula" | "asam_urat";
export type LabLevel = "rendah" | "normal" | "batas" | "tinggi";

export type LabTest = {
  key: string;
  group: LabGroup;
  label: string;
  short: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  placeholder: string;
  hint: string;
};

export const LAB_GROUPS: { key: LabGroup; label: string; desc: string }[] = [
  { key: "kolesterol", label: "Kolesterol", desc: "Kolesterol tinggi mempercepat pengerasan pembuluh darah dan menaikkan risiko jantung & stroke bersama hipertensi." },
  { key: "gula", label: "Gula darah", desc: "Diabetes dan hipertensi sering datang bersamaan dan saling memperberat kerusakan ginjal, mata, dan jantung." },
  { key: "asam_urat", label: "Asam urat", desc: "Asam urat tinggi berkaitan dengan tekanan darah tinggi dan gangguan ginjal. Beberapa obat tensi (diuretik) bisa menaikkannya." },
];

export const LAB_TESTS: LabTest[] = [
  { key: "kolesterol_total", group: "kolesterol", label: "Kolesterol total", short: "Kol. total", unit: "mg/dL", min: 50, max: 600, step: 1, placeholder: "190", hint: "Normal < 200" },
  { key: "ldl", group: "kolesterol", label: "LDL (kolesterol jahat)", short: "LDL", unit: "mg/dL", min: 10, max: 400, step: 1, placeholder: "110", hint: "Normal < 130" },
  { key: "hdl", group: "kolesterol", label: "HDL (kolesterol baik)", short: "HDL", unit: "mg/dL", min: 5, max: 150, step: 1, placeholder: "50", hint: "Baik ≥ 40 (pria), ≥ 50 (wanita)" },
  { key: "trigliserida", group: "kolesterol", label: "Trigliserida", short: "Trigliserida", unit: "mg/dL", min: 20, max: 2000, step: 1, placeholder: "140", hint: "Normal < 150" },
  { key: "gula_puasa", group: "gula", label: "Gula darah puasa", short: "GDP", unit: "mg/dL", min: 20, max: 700, step: 1, placeholder: "95", hint: "Normal 70–99" },
  { key: "gula_sewaktu", group: "gula", label: "Gula darah sewaktu", short: "GDS", unit: "mg/dL", min: 20, max: 700, step: 1, placeholder: "120", hint: "Normal < 140" },
  { key: "gula_2jpp", group: "gula", label: "Gula 2 jam setelah makan", short: "GD2PP", unit: "mg/dL", min: 20, max: 700, step: 1, placeholder: "130", hint: "Normal < 140" },
  { key: "hba1c", group: "gula", label: "HbA1c", short: "HbA1c", unit: "%", min: 3, max: 20, step: 0.1, placeholder: "5,6", hint: "Normal < 5,7%" },
  { key: "asam_urat", group: "asam_urat", label: "Asam urat", short: "Asam urat", unit: "mg/dL", min: 0.5, max: 20, step: 0.1, placeholder: "5,5", hint: "Normal ≤ 7 (pria), ≤ 6 (wanita)" },
];

export const LAB_TEST_KEYS = LAB_TESTS.map((t) => t.key);
export const labTest = (key: string) => LAB_TESTS.find((t) => t.key === key);

export type LabStatus = { level: LabLevel; label: string; text: string; soft: string };

const STATUS: Record<LabLevel, Omit<LabStatus, "label">> = {
  rendah: { level: "rendah", text: "text-sky-600", soft: "bg-sky-100 dark:bg-sky-500/15" },
  normal: { level: "normal", text: "text-emerald-600", soft: "bg-emerald-100 dark:bg-emerald-500/15" },
  batas: { level: "batas", text: "text-amber-600", soft: "bg-amber-100 dark:bg-amber-500/15" },
  tinggi: { level: "tinggi", text: "text-red-500", soft: "bg-red-100 dark:bg-red-500/15" },
};
const st = (level: LabLevel, label: string): LabStatus => ({ ...STATUS[level], label });

/** Klasifikasi satu nilai lab. `gender` dipakai untuk HDL & asam urat. */
export function classifyLab(test: string, v: number, gender?: string | null): LabStatus {
  const female = gender === "Perempuan";
  switch (test) {
    case "kolesterol_total":
      return v < 200 ? st("normal", "Normal") : v < 240 ? st("batas", "Batas tinggi") : st("tinggi", "Tinggi");
    case "ldl":
      return v < 100 ? st("normal", "Optimal") : v < 130 ? st("normal", "Mendekati optimal") : v < 160 ? st("batas", "Batas tinggi") : st("tinggi", v < 190 ? "Tinggi" : "Sangat tinggi");
    case "hdl": {
      const low = female ? 50 : 40;
      return v < low ? st("tinggi", "Rendah (berisiko)") : v >= 60 ? st("normal", "Baik (melindungi)") : st("normal", "Normal");
    }
    case "trigliserida":
      return v < 150 ? st("normal", "Normal") : v < 200 ? st("batas", "Batas tinggi") : st("tinggi", v < 500 ? "Tinggi" : "Sangat tinggi");
    case "gula_puasa":
      return v < 70 ? st("rendah", "Rendah") : v < 100 ? st("normal", "Normal") : v < 126 ? st("batas", "Prediabetes") : st("tinggi", "Tinggi (diabetes)");
    case "gula_sewaktu":
      return v < 70 ? st("rendah", "Rendah") : v < 140 ? st("normal", "Normal") : v < 200 ? st("batas", "Agak tinggi") : st("tinggi", "Tinggi (curiga diabetes)");
    case "gula_2jpp":
      return v < 70 ? st("rendah", "Rendah") : v < 140 ? st("normal", "Normal") : v < 200 ? st("batas", "Prediabetes") : st("tinggi", "Tinggi (diabetes)");
    case "hba1c":
      return v < 5.7 ? st("normal", "Normal") : v < 6.5 ? st("batas", "Prediabetes") : st("tinggi", "Tinggi (diabetes)");
    case "asam_urat": {
      const hi = female ? 6 : 7;
      return v < (female ? 2.4 : 3.4) ? st("rendah", "Rendah") : v <= hi ? st("normal", "Normal") : st("tinggi", "Tinggi");
    }
    default:
      return st("normal", "—");
  }
}

export const LAB_ADVICE: Record<LabGroup, string> = {
  kolesterol: "Kurangi gorengan, santan, jeroan, dan lemak hewani; perbanyak sayur, buah, ikan, dan kacang. Aktif bergerak 30 menit sehari membantu menaikkan HDL.",
  gula: "Batasi nasi putih berlebih, minuman manis, dan kue. Pilih nasi merah atau porsi lebih kecil, makan teratur, dan rutin berjalan setelah makan.",
  asam_urat: "Batasi jeroan, seafood, daging merah, dan minuman manis/berfruktosa. Minum air putih cukup (8 gelas). Tanyakan ke dokter bila memakai obat diuretik.",
};

export function fmtLabValue(test: string, v: number) {
  const t = labTest(test);
  const digits = t && t.step < 1 ? 1 : 0;
  return v.toLocaleString("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
