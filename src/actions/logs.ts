"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";
import { LAB_TESTS } from "@/lib/lab";
import { STRESS_ITEM_KEYS, stressLevel, stressLevelFromCount } from "@/lib/stress";

const num = (min: number, max: number, label: string) =>
  z.coerce.number({ invalid_type_error: `${label} harus angka.` }).int(`${label} harus bilangan bulat.`).min(min, `${label} minimal ${min}.`).max(max, `${label} maksimal ${max}.`);

/** waktu opsional dari input datetime-local (diasumsikan WIB) */
const when = z
  .string()
  .optional()
  .transform((v) => (v ? new Date(`${v}:00+07:00`) : new Date()))
  .refine((d) => !Number.isNaN(d.getTime()) && d.getTime() <= Date.now() + 5 * 60000, "Waktu tidak valid.");

function errors(err: z.ZodError): ActionResult {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return { ok: false, errors: out, message: Object.values(out)[0] };
}

function refresh() {
  revalidatePath("/", "layout");
}

const bpSchema = z
  .object({
    systolic: num(60, 260, "Sistolik"),
    diastolic: num(30, 160, "Diastolik"),
    pulse: z.union([z.literal(""), num(30, 220, "Nadi")]).optional(),
    arm: z.string().optional(),
    position: z.string().optional(),
    note: z.string().max(300).optional(),
    when,
  })
  .refine((v) => v.systolic > v.diastolic, { message: "Sistolik harus lebih besar dari diastolik.", path: ["systolic"] });

export async function addBpAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = bpSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return errors(p.error);
  const v = p.data;
  await getSql()`INSERT INTO tension_track.bp_readings (user_id, systolic, diastolic, pulse, arm, position, note, measured_at)
    VALUES (${user.id}, ${v.systolic}, ${v.diastolic}, ${v.pulse === "" || v.pulse == null ? null : v.pulse}, ${v.arm || null}, ${v.position || null}, ${v.note || null}, ${v.when.toISOString()})`;
  refresh();
  return { ok: true, message: "Tekanan darah tersimpan." };
}

const foodSchema = z.object({
  meal: z.enum(["sarapan", "makan siang", "makan malam", "camilan"]),
  description: z.string().trim().min(2, "Tuliskan makanan yang dimakan.").max(500),
  salt_level: z.enum(["rendah", "sedang", "tinggi"]),
  when,
});

export async function addFoodAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = foodSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return errors(p.error);
  const v = p.data;
  await getSql()`INSERT INTO tension_track.food_logs (user_id, meal, description, salt_level, logged_at)
    VALUES (${user.id}, ${v.meal}, ${v.description}, ${v.salt_level}, ${v.when.toISOString()})`;
  refresh();
  return { ok: true, message: "Catatan makan tersimpan." };
}

const activitySchema = z
  .object({
    kind: z.string().trim().min(2, "Sebutkan nama aktivitasnya.").max(60).refine((v) => v.toLowerCase() !== "lainnya", "Sebutkan nama aktivitasnya."),
    minutes: z.union([z.literal(""), num(0, 600, "Durasi")]).transform((v) => (v === "" ? 0 : v)),
    steps: z.union([z.literal(""), num(0, 100000, "Langkah")]).transform((v) => (v === "" ? 0 : v)),
    intensity: z.enum(["ringan", "sedang", "berat"]),
    when,
  })
  .refine((v) => v.minutes > 0 || v.steps > 0, { message: "Isi durasi atau jumlah langkah.", path: ["minutes"] });

export async function addActivityAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = activitySchema.safeParse(Object.fromEntries(form));
  if (!p.success) return errors(p.error);
  const v = p.data;
  await getSql()`INSERT INTO tension_track.activity_logs (user_id, kind, minutes, steps, intensity, logged_at)
    VALUES (${user.id}, ${v.kind}, ${v.minutes}, ${v.steps}, ${v.intensity}, ${v.when.toISOString()})`;
  refresh();
  return { ok: true, message: "Aktivitas tersimpan." };
}

const sleepSchema = z.object({
  hours: z.coerce.number({ invalid_type_error: "Durasi tidur harus angka." }).min(0.5, "Durasi minimal 0,5 jam.").max(16, "Durasi maksimal 16 jam."),
  quality: num(1, 5, "Kualitas"),
  when,
});

export async function addSleepAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = sleepSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return errors(p.error);
  const v = p.data;
  await getSql()`INSERT INTO tension_track.sleep_logs (user_id, hours, quality, logged_at)
    VALUES (${user.id}, ${Math.round(v.hours * 10) / 10}, ${v.quality}, ${v.when.toISOString()})`;
  refresh();
  return { ok: true, message: "Catatan tidur tersimpan." };
}

const moodSchema = z.object({ note: z.string().max(300).optional(), when });

export async function addMoodAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = moodSchema.safeParse({ note: form.get("note") ?? undefined, when: form.get("when") || undefined });
  if (!p.success) return errors(p.error);
  const v = p.data;
  const symptoms = [...new Set(form.getAll("symptoms").map(String))].filter((k) => STRESS_ITEM_KEYS.includes(k));
  const stress = stressLevelFromCount(symptoms.length);
  await getSql()`INSERT INTO tension_track.mood_logs (user_id, stress, symptoms, note, logged_at)
    VALUES (${user.id}, ${stress}, ${symptoms}, ${v.note || null}, ${v.when.toISOString()})`;
  refresh();
  return { ok: true, message: `Tersimpan: ${symptoms.length} gejala, stres ${stressLevel(stress).l.toLowerCase()}.` };
}

export async function addMedAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const title = String(form.get("title") ?? "").trim();
  if (title.length < 2) return { ok: false, message: "Tulis nama obat.", errors: { title: "Tulis nama obat." } };
  const reminderId = String(form.get("reminder_id") ?? "") || null;
  await getSql()`INSERT INTO tension_track.med_logs (user_id, reminder_id, title) VALUES (${user.id}, ${reminderId}, ${title.slice(0, 120)})`;
  refresh();
  return { ok: true, message: `${title} ditandai sudah diminum.` };
}

/** Tandai obat dari pengingat sebagai diminum (dari beranda). */
export async function takeMedAction(reminderId: string, title: string) {
  const user = await requireUser();
  await getSql()`INSERT INTO tension_track.med_logs (user_id, reminder_id, title) VALUES (${user.id}, ${reminderId}, ${title})`;
  refresh();
}

export async function addLabAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const whenP = when.safeParse(form.get("when") || undefined);
  if (!whenP.success) return errors(whenP.error);
  const note = String(form.get("note") ?? "").trim().slice(0, 300) || null;
  const out: Record<string, string> = {};
  const values: { test: string; value: number }[] = [];
  for (const t of LAB_TESTS) {
    const raw = String(form.get(t.key) ?? "").trim().replace(",", ".");
    if (!raw) continue;
    const v = Number(raw);
    if (!Number.isFinite(v)) out[t.key] = `${t.label} harus angka.`;
    else if (v < t.min || v > t.max) out[t.key] = `${t.label} antara ${t.min}–${t.max} ${t.unit}.`;
    else values.push({ test: t.key, value: Math.round(v * 10) / 10 });
  }
  if (Object.keys(out).length) return { ok: false, errors: out, message: Object.values(out)[0] };
  if (!values.length) return { ok: false, message: "Isi minimal satu hasil lab.", errors: { _: "Isi minimal satu hasil lab." } };
  const sql = getSql();
  for (const v of values) {
    await sql`INSERT INTO tension_track.lab_results (user_id, test, value, note, measured_at)
      VALUES (${user.id}, ${v.test}, ${v.value}, ${note}, ${whenP.data.toISOString()})`;
  }
  refresh();
  return { ok: true, message: values.length > 1 ? `${values.length} hasil lab tersimpan.` : "Hasil lab tersimpan." };
}

const TABLES = {
  bp: "bp_readings",
  food: "food_logs",
  activity: "activity_logs",
  sleep: "sleep_logs",
  mood: "mood_logs",
  med: "med_logs",
  lab: "lab_results",
} as const;

export async function deleteLogAction(kind: keyof typeof TABLES, id: string) {
  const user = await requireUser();
  const sql = getSql();
  switch (kind) {
    case "bp": await sql`DELETE FROM tension_track.bp_readings WHERE id = ${id} AND user_id = ${user.id}`; break;
    case "food": await sql`DELETE FROM tension_track.food_logs WHERE id = ${id} AND user_id = ${user.id}`; break;
    case "activity": await sql`DELETE FROM tension_track.activity_logs WHERE id = ${id} AND user_id = ${user.id}`; break;
    case "sleep": await sql`DELETE FROM tension_track.sleep_logs WHERE id = ${id} AND user_id = ${user.id}`; break;
    case "mood": await sql`DELETE FROM tension_track.mood_logs WHERE id = ${id} AND user_id = ${user.id}`; break;
    case "med": await sql`DELETE FROM tension_track.med_logs WHERE id = ${id} AND user_id = ${user.id}`; break;
    case "lab": await sql`DELETE FROM tension_track.lab_results WHERE id = ${id} AND user_id = ${user.id}`; break;
  }
  refresh();
}
