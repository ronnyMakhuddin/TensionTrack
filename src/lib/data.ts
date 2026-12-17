import { symptomTexts } from "./stress";
import { getSql } from "./db";
import { APP_TZ, dayKey, weekdayIndex } from "./format";
import { avg, classifyBp } from "./bp";
import { classifyLab, fmtLabValue, labTest } from "./lab";
import type { ActivityLog, BpReading, FoodLog, LabResult, MedLog, MoodLog, Reminder, SleepLog, User } from "./types";

const iso = (d: unknown) => new Date(d as string).toISOString();

export async function getBpReadings(userId: string, days = 90, limit = 500): Promise<BpReading[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, systolic, diastolic, pulse, arm, position, note, measured_at
    FROM tension_track.bp_readings
    WHERE user_id = ${userId} AND measured_at > now() - (${days} || ' days')::interval
    ORDER BY measured_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as BpReading), measured_at: iso(r.measured_at) }));
}

export async function getFoodLogs(userId: string, limit = 40): Promise<FoodLog[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, meal, description, salt_level, logged_at FROM tension_track.food_logs
    WHERE user_id = ${userId} ORDER BY logged_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as FoodLog), logged_at: iso(r.logged_at) }));
}

export async function getActivityLogs(userId: string, limit = 40): Promise<ActivityLog[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, kind, minutes, steps, intensity, logged_at FROM tension_track.activity_logs
    WHERE user_id = ${userId} ORDER BY logged_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as ActivityLog), logged_at: iso(r.logged_at) }));
}

export async function getSleepLogs(userId: string, limit = 40): Promise<SleepLog[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, hours::float8 AS hours, quality, logged_at FROM tension_track.sleep_logs
    WHERE user_id = ${userId} ORDER BY logged_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as SleepLog), logged_at: iso(r.logged_at) }));
}

export async function getMoodLogs(userId: string, limit = 40): Promise<MoodLog[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, stress, symptoms, note, logged_at FROM tension_track.mood_logs
    WHERE user_id = ${userId} ORDER BY logged_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as MoodLog), logged_at: iso(r.logged_at) }));
}

export async function getMedLogs(userId: string, limit = 60): Promise<MedLog[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, reminder_id, title, taken_at FROM tension_track.med_logs
    WHERE user_id = ${userId} ORDER BY taken_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as MedLog), taken_at: iso(r.taken_at) }));
}

export async function getLabResults(userId: string, limit = 60): Promise<LabResult[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, test, value::float8 AS value, note, measured_at FROM tension_track.lab_results
    WHERE user_id = ${userId} ORDER BY measured_at DESC LIMIT ${limit}`;
  return rows.map((r) => ({ ...(r as LabResult), measured_at: iso(r.measured_at) }));
}

/** Hasil terbaru per jenis pemeriksaan. */
export function latestLabs(rows: LabResult[]): LabResult[] {
  const seen = new Set<string>();
  return rows.filter((r) => (seen.has(r.test) ? false : (seen.add(r.test), true)));
}

export async function getReminders(userId: string): Promise<Reminder[]> {
  const sql = getSql();
  const rows = await sql`SELECT id, title, type, time, days, enabled, created_at FROM tension_track.reminders
    WHERE user_id = ${userId} ORDER BY time ASC`;
  return rows.map((r) => ({ ...(r as Reminder), created_at: iso(r.created_at) }));
}

export type DailyPoint = {
  day: string; // YYYY-MM-DD
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  minutes: number;
  steps: number;
  sleep: number | null;
  stress: number | null;
  salty: number; // jumlah makanan tinggi garam
};

/** Seri harian untuk grafik tren (zona waktu Asia/Jakarta). */
export async function getDailySeries(userId: string, days = 30): Promise<DailyPoint[]> {
  const sql = getSql();
  const [bp, act, slp, mood, food] = await Promise.all([
    sql`SELECT (measured_at AT TIME ZONE ${APP_TZ})::date::text AS day, avg(systolic)::int AS s, avg(diastolic)::int AS d, avg(pulse)::int AS p
        FROM tension_track.bp_readings WHERE user_id = ${userId} AND measured_at > now() - (${days} || ' days')::interval GROUP BY 1`,
    sql`SELECT (logged_at AT TIME ZONE ${APP_TZ})::date::text AS day, sum(minutes)::int AS m, sum(steps)::int AS st
        FROM tension_track.activity_logs WHERE user_id = ${userId} AND logged_at > now() - (${days} || ' days')::interval GROUP BY 1`,
    sql`SELECT (logged_at AT TIME ZONE ${APP_TZ})::date::text AS day, max(hours)::float8 AS h
        FROM tension_track.sleep_logs WHERE user_id = ${userId} AND logged_at > now() - (${days} || ' days')::interval GROUP BY 1`,
    sql`SELECT (logged_at AT TIME ZONE ${APP_TZ})::date::text AS day, avg(stress)::float8 AS s
        FROM tension_track.mood_logs WHERE user_id = ${userId} AND logged_at > now() - (${days} || ' days')::interval GROUP BY 1`,
    sql`SELECT (logged_at AT TIME ZONE ${APP_TZ})::date::text AS day, count(*) FILTER (WHERE salt_level = 'tinggi')::int AS c
        FROM tension_track.food_logs WHERE user_id = ${userId} AND logged_at > now() - (${days} || ' days')::interval GROUP BY 1`,
  ]);
  const map = <T,>(rows: Record<string, unknown>[]) => new Map(rows.map((r) => [r.day as string, r as T]));
  const bpM = map<{ s: number; d: number; p: number | null }>(bp);
  const actM = map<{ m: number; st: number }>(act);
  const slpM = map<{ h: number }>(slp);
  const moodM = map<{ s: number }>(mood);
  const foodM = map<{ c: number }>(food);

  const out: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = dayKey(Date.now() - i * 86400000);
    const b = bpM.get(day);
    out.push({
      day,
      systolic: b?.s ?? null,
      diastolic: b?.d ?? null,
      pulse: b?.p ?? null,
      minutes: actM.get(day)?.m ?? 0,
      steps: actM.get(day)?.st ?? 0,
      sleep: slpM.get(day)?.h ?? null,
      stress: moodM.get(day)?.s != null ? Math.round(moodM.get(day)!.s * 10) / 10 : null,
      salty: foodM.get(day)?.c ?? 0,
    });
  }
  return out;
}

export type HealthScore = { total: number; parts: { label: string; score: number; max: number }[] };

/** Skor kesehatan 0-100 dari 7 hari terakhir. */
export function computeHealthScore(series: DailyPoint[], user: User, medAdherence: number | null): HealthScore {
  const last7 = series.slice(-7);
  const s = avg(last7.map((p) => p.systolic).filter((x): x is number => x != null));
  const d = avg(last7.map((p) => p.diastolic).filter((x): x is number => x != null));
  let bpScore = 0;
  if (s != null && d != null) {
    const level = classifyBp(s, d).level;
    bpScore = [30, 35, 28, 20, 10, 0][level];
  }
  const activeMin = last7.reduce((a, p) => a + p.minutes, 0);
  const actScore = Math.min(20, Math.round((activeMin / (user.active_minutes_goal * 7)) * 20));
  const sleeps = last7.map((p) => p.sleep).filter((x): x is number => x != null);
  const sleepAvg = sleeps.length ? sleeps.reduce((a, b) => a + b, 0) / sleeps.length : null;
  const sleepScore = sleepAvg == null ? 0 : sleepAvg >= 7 && sleepAvg <= 9 ? 15 : sleepAvg >= 6 ? 10 : 5;
  const stresses = last7.map((p) => p.stress).filter((x): x is number => x != null);
  const stressAvg = stresses.length ? stresses.reduce((a, b) => a + b, 0) / stresses.length : null;
  const stressScore = stressAvg == null ? 0 : Math.round(((5 - stressAvg) / 4) * 10);
  const medScore = medAdherence == null ? 10 : Math.min(20, Math.round(medAdherence * 20));
  const parts = [
    { label: "Tekanan darah", score: bpScore, max: 35 },
    { label: "Aktivitas", score: actScore, max: 20 },
    { label: "Tidur", score: sleepScore, max: 15 },
    { label: "Stres", score: stressScore, max: 10 },
    { label: "Kepatuhan obat", score: medScore, max: 20 },
  ];
  return { total: Math.min(100, parts.reduce((a, p) => a + p.score, 0)), parts };
}

/** Kepatuhan minum obat 7 hari: dosis tercatat / dosis terjadwal. null jika tidak ada jadwal obat. */
export function medAdherence(reminders: Reminder[], medLogs: MedLog[]): number | null {
  const meds = reminders.filter((r) => r.enabled && r.type === "obat");
  if (!meds.length) return null;
  let scheduled = 0;
  for (let i = 0; i < 7; i++) {
    const date = new Date(Date.now() - i * 86400000);
    const wd = weekdayIndex(date);
    // hanya hitung hari sejak pengingat dibuat
    scheduled += meds.filter((m) => m.days.includes(wd) && (!m.created_at || dayKey(m.created_at) <= dayKey(date))).length;
  }
  if (!scheduled) return null;
  const since = Date.now() - 7 * 86400000;
  const taken = medLogs.filter((l) => new Date(l.taken_at).getTime() > since).length;
  return Math.min(1, taken / scheduled);
}

/** Ringkasan data kesehatan dalam teks untuk konteks AI. */
export async function buildHealthContext(user: User): Promise<string> {
  const [bp, series, food, reminders, labs, moods] = await Promise.all([
    getBpReadings(user.id, 30, 15),
    getDailySeries(user.id, 14),
    getFoodLogs(user.id, 15),
    getReminders(user.id),
    getLabResults(user.id, 40),
    getMoodLogs(user.id, 3),
  ]);
  const age = user.birth_year ? new Date().getFullYear() - user.birth_year : null;
  const lines: string[] = [];
  lines.push(`Nama: ${user.name}${age ? `, usia ${age} th` : ""}${user.gender ? `, ${user.gender}` : ""}`);
  lines.push(`Target tensi: < ${user.target_systolic}/${user.target_diastolic} mmHg. Target langkah: ${user.step_goal}/hari, aktif ${user.active_minutes_goal} menit/hari.`);
  if (user.health_history) lines.push(`Riwayat kesehatan: ${user.health_history}`);
  if (user.medications) lines.push(`Obat rutin: ${user.medications}`);
  lines.push("Tensi terbaru:");
  lines.push(bp.length ? bp.map((r) => `- ${dayKey(r.measured_at)}: ${r.systolic}/${r.diastolic}${r.pulse ? `, nadi ${r.pulse}` : ""} (${classifyBp(r.systolic, r.diastolic).label})`).join("\n") : "- belum ada data");
  lines.push("Ringkasan harian 14 hari (menit aktif, langkah, jam tidur, stres 1-5, makanan tinggi garam):");
  lines.push(series.filter((p) => p.minutes || p.sleep || p.stress || p.salty || p.systolic).map((p) => `- ${p.day}: aktif ${p.minutes}m, ${p.steps} langkah, tidur ${p.sleep ?? "-"}j, stres ${p.stress ?? "-"}, asin ${p.salty}`).join("\n") || "- belum ada data");
  lines.push("Makanan terakhir:");
  lines.push(food.length ? food.map((f) => `- ${dayKey(f.logged_at)} ${f.meal}: ${f.description} (garam ${f.salt_level})`).join("\n") : "- belum ada data");
  const moodWithSymptoms = moods.filter((m) => m.symptoms?.length);
  if (moodWithSymptoms.length) {
    lines.push("Ceklis gejala stres terakhir (skrining awal, bukan diagnosis):");
    lines.push(moodWithSymptoms.map((m) => `- ${dayKey(m.logged_at)}: stres ${m.stress}/5, ${m.symptoms!.length} gejala: ${symptomTexts(m.symptoms).join("; ")}`).join("\n"));
  }
  const lab = latestLabs(labs);
  if (lab.length) {
    lines.push("Hasil lab terbaru (kolesterol, gula darah, asam urat):");
    lines.push(lab.map((r) => `- ${labTest(r.test)?.label ?? r.test}: ${fmtLabValue(r.test, r.value)} ${labTest(r.test)?.unit ?? ""} (${classifyLab(r.test, r.value, user.gender).label}, ${dayKey(r.measured_at)})`).join("\n"));
  }
  const meds = reminders.filter((r) => r.type === "obat");
  if (meds.length) lines.push(`Jadwal obat: ${meds.map((m) => `${m.title} ${m.time}`).join(", ")}`);
  return lines.join("\n");
}
